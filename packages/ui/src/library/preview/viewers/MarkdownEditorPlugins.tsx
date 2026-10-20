import { useEffect, useRef, type RefObject } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $convertToMarkdownString,
  type Transformer,
} from "@lexical/markdown";
import { $isCodeNode, registerCodeHighlighting } from "@lexical/code";
import {
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_HIGH,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type RangeSelection,
} from "lexical";
import {
  resolveSelectionAnchor,
  type MarkdownSelectionAnchor,
  type MarkdownToolbarSize,
} from "@/library/preview/viewers/markdownSelectionAnchor.js";
import { $createMarkdownImageNode } from "@/library/preview/viewers/MarkdownImageNode.js";
import {
  imageFileBase64,
  resolvePastedImageName,
} from "@/library/preview/viewers/markdownImagePaste.js";

/** 从剪贴板数据中挑出第一张图片；没有图片时返回 null。 */
function findClipboardImage(data: DataTransfer | null): File | null {
  if (!data) return null;
  return Array.from(data.files ?? []).find((file) => file.type.startsWith("image/")) ?? null;
}

/**
 * 捕获 Lexical editor 实例，并持续把 DOM 选区换算成工具栏坐标。
 *
 * Lexical 没有现成的「选区浮动菜单」插件；这里同时监听浏览器 selectionchange、
 * 编辑器 update、滚动与窗口尺寸变化，保证工具栏只在有非空 DOM Range 时出现。
 */
export function SelectionToolbarBridge({
  hostRef,
  toolbarSize,
  onEditorChange,
  onAnchorChange,
}: {
  hostRef: RefObject<HTMLDivElement | null>;
  toolbarSize: MarkdownToolbarSize | null;
  onEditorChange(editor: LexicalEditor | null): void;
  onAnchorChange(anchor: MarkdownSelectionAnchor | null): void;
}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    onEditorChange(editor);
    return () => onEditorChange(null);
  }, [editor, onEditorChange]);

  useEffect(() => {
    let frameId: number | null = null;
    let lastKey = "";

    const updateAnchor = () => {
      const root = editor.getRootElement();
      const host = hostRef.current;
      const anchor =
        root && host ? resolveSelectionAnchor(root, host, toolbarSize) : null;
      const key = anchor ? `${anchor.top}:${anchor.left}` : "";
      if (key === lastKey) return;
      lastKey = key;
      onAnchorChange(anchor);
    };

    const scheduleUpdate = () => {
      if (frameId !== null) return;
      // 选区 DOM 通常在 Lexical update 之后一拍才稳定；推迟到下一帧再测量。
      frameId = requestAnimationFrame(() => {
        frameId = null;
        updateAnchor();
      });
    };

    // 侧栏拖拽等容器尺寸变化不会触发 window.resize，需要观察编辑器外壳。
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleUpdate);
    if (resizeObserver && hostRef.current) resizeObserver.observe(hostRef.current);

    document.addEventListener("selectionchange", updateAnchor);
    document.addEventListener("scroll", updateAnchor, true);
    window.addEventListener("resize", updateAnchor);
    const unregisterUpdate = editor.registerUpdateListener(scheduleUpdate);
    updateAnchor();

    return () => {
      document.removeEventListener("selectionchange", updateAnchor);
      document.removeEventListener("scroll", updateAnchor, true);
      window.removeEventListener("resize", updateAnchor);
      resizeObserver?.disconnect();
      unregisterUpdate();
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [editor, hostRef, toolbarSize, onAnchorChange]);

  return null;
}

/** 每次内容变化把 Lexical 状态转回 Markdown 并上抛；初始挂载不触发 onChange。 */
export function MarkdownSyncPlugin({
  onChange,
  transformers,
}: {
  onChange(value: string): void;
  transformers: Array<Transformer>;
}) {
  const [editor] = useLexicalComposerContext();
  const onChangeRef = useRef(onChange);
  const lastMarkdownRef = useRef<string | null>(null);
  onChangeRef.current = onChange;

  useEffect(() => {
    // 初始化导入可能在挂载阶段触发一次 update；以当前状态为基线，
    // 避免把「导入后的规范化 Markdown」当成用户修改上抛。
    if (lastMarkdownRef.current === null) {
      lastMarkdownRef.current = editor
        .getEditorState()
        .read(() => $convertToMarkdownString(transformers));
    }
    return editor.registerUpdateListener(({ dirtyElements, dirtyLeaves, editorState }) => {
      if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
      const markdown = editorState.read(() => $convertToMarkdownString(transformers));
      if (markdown === lastMarkdownRef.current) return;
      lastMarkdownRef.current = markdown;
      onChangeRef.current(markdown);
    });
  }, [editor, transformers]);

  return null;
}

/** Mod-s / Ctrl-s 立即保存，不等待 800ms 防抖。 */
export function SaveShortcutPlugin({ onSave }: { onSave(): void }) {
  const [editor] = useLexicalComposerContext();
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    return editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event: KeyboardEvent) => {
        if (
          event.key.toLowerCase() === "s" &&
          (event.metaKey || event.ctrlKey) &&
          !event.altKey &&
          !event.shiftKey
        ) {
          event.preventDefault();
          onSaveRef.current();
          return true;
        }
        return false;
      },
      COMMAND_PRIORITY_HIGH,
    );
  }, [editor]);

  return null;
}

/**
 * CodeNode 的语法高亮；不影响 Markdown 双向转换。
 *
 * Lexical 0.42 起 `@lexical/code` 不再提供 React 包装组件
 * （`CodeHighlightPlugin` 只存在于历史版本），等价的接入方式就是
 * `registerCodeHighlighting(editor)`。token 的 class 由
 * `MARKDOWN_EDITOR_THEME.codeHighlight` 提供，缺映射时高亮会「注册了但空转」。
 */
export function CodeHighlightPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    const unregister = registerCodeHighlighting(editor);
    // 初始 Markdown 导入发生在插件注册之前，节点变换不会自动回放；
    // 把现有代码块文本标脏，补一次分词，避免「打开后必须先输入才高亮」。
    editor.update(
      () => {
        for (const textNode of $getRoot().getAllTextNodes()) {
          if ($isCodeNode(textNode.getParent())) textNode.markDirty();
        }
      },
      { discrete: true },
    );
    return unregister;
  }, [editor]);

  return null;
}

/**
 * 剪贴板图片 → 附件 → 图片节点。
 *
 * 异步写附件期间保存选区克隆，完成后恢复；写盘失败时不插入任何内容，
 * 由调用方展示提示，避免留下半成品。
 */
async function insertPastedImage(input: {
  editor: LexicalEditor;
  selection: RangeSelection | null;
  file: File;
  writeAsset(base64: string, name: string): Promise<string | null>;
}): Promise<boolean> {
  try {
    const name = resolvePastedImageName(input.file);
    const base64 = await imageFileBase64(input.file);
    const relativePath = await input.writeAsset(base64, name);
    if (!relativePath) return false;

    input.editor.update(
      () => {
        const saved = input.selection;
        if (saved) {
          // 等待写盘期间用户可能删除节点；旧 key 失效时退回文末，避免 Lexical 抛错。
          if ($getNodeByKey(saved.anchor.key) && $getNodeByKey(saved.focus.key)) {
            $setSelection(saved);
          } else {
            $getRoot().selectEnd();
          }
        }
        let selection = $getSelection();
        if (!$isRangeSelection(selection)) {
          selection = $getRoot().selectEnd();
        }
        selection.insertNodes([$createMarkdownImageNode(relativePath, name)]);
      },
      { discrete: true },
    );
    input.editor.focus();
    return true;
  } catch {
    return false;
  }
}

/** 拦截图片粘贴；没有 writeAsset 或剪贴板不是图片时交回浏览器默认行为。 */
export function ImagePastePlugin({
  writeAsset,
  onPasteImageFailed,
}: {
  writeAsset?: (base64: string, name: string) => Promise<string | null>;
  onPasteImageFailed?: () => void;
}) {
  const [editor] = useLexicalComposerContext();
  const writeAssetRef = useRef(writeAsset);
  const onPasteImageFailedRef = useRef(onPasteImageFailed);
  writeAssetRef.current = writeAsset;
  onPasteImageFailedRef.current = onPasteImageFailed;

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const handler = writeAssetRef.current;
      const image = findClipboardImage(event.clipboardData);
      if (!handler || !image) return;

      event.preventDefault();
      // 阻止 Lexical 自己的 paste 命令再把图片 HTML 插一遍。
      event.stopImmediatePropagation();

      const selection = editor.getEditorState().read(() => {
        const current = $getSelection();
        return $isRangeSelection(current) ? current.clone() : null;
      });

      void insertPastedImage({ editor, selection, file: image, writeAsset: handler }).then(
        (inserted) => {
          if (!inserted) onPasteImageFailedRef.current?.();
        },
      );
    };

    return editor.registerRootListener((rootElement, previousRootElement) => {
      previousRootElement?.removeEventListener("paste", handlePaste, { capture: true });
      rootElement?.addEventListener("paste", handlePaste, { capture: true });
    });
  }, [editor]);

  return null;
}
