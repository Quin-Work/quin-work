import { useCallback, useMemo, useRef } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { Color } from "@tiptap/extension-color";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TextStyle } from "@tiptap/extension-text-style";
import { createLowlight, common } from "lowlight";
import { LibraryEditorBlockHandle } from "@/library/LibraryEditorBlockHandle.js";
import { LibraryCodeBlockToolbar } from "@/library/LibraryCodeBlockToolbar.js";
import { LibrarySlashMenuPlugin } from "@/library/LibrarySlashMenuPlugin.js";
import {
  LibraryImage,
  LibraryImagePaste,
  LibraryTiptapImageResolver,
  type LibraryAssetBridge,
} from "@/library/LibraryTiptapImage.js";
import { LibraryEditorOutline } from "@/library/LibraryEditorOutline.js";
import { LibraryEditorFloatingToolbar } from "@/library/LibraryEditorToolbar.js";

/**
 * 资料库 Notion-like 编辑器（Tiptap 3）：
 * 无工具栏、Markdown 快捷输入、所见即所得。内容以 Markdown 字符串进出
 * （与条目稳定文本同构），图片以 `assets/<name>` 相对路径入正文。
 *
 * 迁移自 Lexical 版（原实现见 .library-lexical-backup/），交互与视觉保持一致：
 * 选区浮条、块 hover handle、斜杠菜单、代码块工具条、右侧目录指示器。
 */

export type { LibraryAssetBridge };

export interface LibraryMarkdownEditorProps {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  /** 图片资产桥（粘贴写盘 / 打开时解析显示）；缺省时禁用粘贴图片。 */
  assetBridge?: LibraryAssetBridge;
}

/** 代码高亮：highlight.js 常用语言集合（覆盖正文里最常见的语言，体积可控）。 */
const lowlight = createLowlight(common);

export function LibraryMarkdownEditor({
  initialMarkdown,
  onChange,
  assetBridge,
}: LibraryMarkdownEditorProps) {
  // 最近一次对外发出的 Markdown：图片解析（setNodeMarkup 换显示地址）也会触发
  // onUpdate，但序列化只看 relativePath，正文没变就不该触发自动保存。
  const lastEmittedRef = useRef<string | null>(null);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        // 代码块交给 lowlight 版本（StarterKit 自带的没有高亮）。
        codeBlock: false,
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: "noopener noreferrer nofollow" },
        },
      }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: "plaintext" }),
      Markdown,
      TextStyle,
      Color,
      TaskList,
      TaskItem.configure({ nested: true }),
      LibraryImage.configure({ allowBase64: true }),
      ...(assetBridge ? [LibraryImagePaste.configure({ bridge: assetBridge })] : []),
    ],
    [assetBridge],
  );

  const handleUpdate = useCallback(
    ({ editor }: { editor: Editor }) => {
      const markdown = editor.getMarkdown();
      if (markdown === lastEmittedRef.current) return;
      lastEmittedRef.current = markdown;
      onChange(markdown);
    },
    [onChange],
  );

  const editor = useEditor({
    extensions,
    content: initialMarkdown,
    contentType: "markdown",
    editorProps: {
      attributes: {
        // 内层排版样式统一由 styles.css 的 .luan-library-editor .ProseMirror 承载。
        class: "outline-none",
      },
    },
    onUpdate: handleUpdate,
  });

  return (
    <div className="relative h-full">
      {/* 滚动交给编辑器自身：右侧目录指示器需要固定在滚容器外缘。
          px-7 对称留边：右侧 28px 避开 26px 指示线区，左侧对称保证内容列严格居中。 */}
      <div className="library-editor-scroll h-full overflow-y-auto px-7">
        {/* 内容列限宽居中（Notion/tiptap 同款）：宽屏居中显示、左右留出明显间距，
            窄屏自动占满；flex-col + flex-1 保证内容不足一屏时下方空白仍可点击聚焦编辑器。 */}
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-8 py-10">
          <EditorContent editor={editor} className="luan-library-editor flex-1" />
        </div>
      </div>
      {editor && assetBridge ? (
        <LibraryTiptapImageResolver editor={editor} bridge={assetBridge} />
      ) : null}
      {editor ? (
        <>
          {/* Notion-like 装饰：选中浮条 + 块 hover handle + 右侧目录 + 斜杠菜单 + 代码块工具条。 */}
          <LibraryEditorFloatingToolbar editor={editor} />
          <LibraryEditorBlockHandle editor={editor} />
          <LibraryCodeBlockToolbar editor={editor} />
          <LibraryEditorOutline editor={editor} />
          <LibrarySlashMenuPlugin editor={editor} />
        </>
      ) : null}
    </div>
  );
}
