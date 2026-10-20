import { lazy, Suspense, useCallback, useMemo, useState, type ReactNode } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import "katex/dist/katex.min.css";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { MarkdownCodeBlock } from "@/library/preview/viewers/MarkdownCodeBlock.js";
import { MarkdownImage, PASSTHROUGH_IMAGE_SRC_PATTERN } from "@/library/preview/viewers/MarkdownImage.js";
import { normalizeMarkdownInput } from "@/library/preview/viewers/markdownPreprocess.js";
import { useMarkdownAutosave } from "@/library/preview/useMarkdownAutosave.js";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";

// Lexical 编辑器只在进入编辑态时加载，避免只读预览为编辑器付出首屏成本。
const MarkdownEditor = lazy(() =>
  import("@/library/preview/viewers/MarkdownEditor.js").then((module) => ({
    default: module.MarkdownEditor,
  })),
);

/**
 * 消毒白名单。
 *
 * `rehype-sanitize` 必须排在管线的第一位，先移除 `<script>`、事件属性等危险 HTML，
 * 之后才允许 KaTeX / highlight 生成受信任的节点。Math 相关标签与必要的 class
 * 属性保留给公式渲染使用。
 */
const schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "math", "semantics", "mrow", "msup", "msub", "msubsup", "mi", "mn", "mo",
    "mfrac", "msqrt", "mroot", "munder", "mover", "munderover", "mtable", "mtr",
    "mtd", "mspace", "mtext", "mstyle", "mpadded", "mphantom", "annotation",
  ],
  attributes: {
    ...defaultSchema.attributes,
    span: [...(defaultSchema.attributes?.span ?? []), "className", "style", "aria-hidden"],
    code: [...(defaultSchema.attributes?.code ?? []), "className"],
  },
  // 资料库图片可能是 data URL / blob URL；相对 assets 路径不受协议白名单影响。
  protocols: {
    ...defaultSchema.protocols,
    src: [...(defaultSchema.protocols?.src ?? []), "data", "blob"],
  },
};

/** 允许交给系统浏览器打开的外链协议；其他协议一律不触发任何导航。 */
const EXTERNAL_HREF_PATTERN = /^(?:https?:|mailto:)/iu;

/**
 * 图片地址放行 data/blob（资料库附件常以 data URL 呈现），
 * 其余协议仍交给 react-markdown 默认白名单，链接（href）不放宽。
 */
function markdownUrlTransform(url: string, key: string): string {
  if (key === "src" && PASSTHROUGH_IMAGE_SRC_PATTERN.test(url)) return url;
  return defaultUrlTransform(url);
}

/** 自动保存的兜底实现：只读预览不提供保存回调。 */
const noopSave = async (): Promise<void> => undefined;

/**
 * 编辑态外壳：只有进入编辑态时才读取 i18n，避免只读渲染（例如纯查看器测试、
 * 无 IntlProvider 的嵌入场景）因为悬浮工具栏文案而强制依赖上下文。
 */
const IMAGE_ASSET_PATTERN = /\.(?:png|jpe?g|gif|webp|svg|bmp|avif|heic|heif)$/iu;
const VIDEO_ASSET_PATTERN = /\.(?:mp4|webm|mov|mkv|avi|m4v|wmv|flv)$/iu;

function MarkdownEditorSurface({
  initialValue,
  onChange,
  onSave,
  writeAsset,
  resolveImageSrc,
  onAiEdit,
  updatedAt,
  onToast,
}: {
  initialValue: string;
  onChange(value: string): void;
  onSave(): void;
  /** 写入条目附件并返回 `assets/<name>`；未提供时禁用图片粘贴。 */
  writeAsset?: (base64: string, name: string) => Promise<string>;
  /** 把编辑态内的 `assets/<name>` 解析为可展示地址。 */
  resolveImageSrc?: (src: string) => Promise<string>;
  /** 把 AI 编辑选区与指令交给宿主创建任务。 */
  onAiEdit?: (text: string, instruction: string) => void;
  /** 条目最近更新时间，用于块菜单底部信息。 */
  updatedAt?: number;
  onToast?: (message: string) => void;
}) {
  const { intl } = useQuinIntl();
  const platform = useOptionalPlatform();
  const services = useOptionalServices();

  /** 写附件失败（抛错或返回空）时统一返回 null，由编辑器负责不插入半成品。 */
  const writePastedImage = writeAsset
    ? async (base64: string, name: string): Promise<string | null> => {
        try {
          return await writeAsset(base64, name);
        } catch {
          return null;
        }
      }
    : undefined;

  /** 选择宿主文件并读成 base64；类型与大小校验交给文件读取边界。 */
  const pickAsset = useCallback(
    async (kind: "image" | "video" | "file") => {
      if (!platform?.selectFiles || !services?.fileService) {
        onToast?.(intl.formatMessage({ id: "library.editor.assetUnavailable" }));
        return null;
      }
      const paths = await platform.selectFiles();
      const path = paths[0];
      if (!path) return null;
      const name = path.split(/[\\/]/u).pop()?.trim();
      if (!name) return null;
      if (kind === "image" && !IMAGE_ASSET_PATTERN.test(name)) {
        onToast?.(intl.formatMessage({ id: "library.editor.assetKindMismatch" }));
        return null;
      }
      if (kind === "video" && !VIDEO_ASSET_PATTERN.test(name)) {
        onToast?.(intl.formatMessage({ id: "library.editor.assetKindMismatch" }));
        return null;
      }
      try {
        const preview = await services.fileService.readBinaryPreview({ path });
        return { base64: preview.dataBase64, name };
      } catch {
        onToast?.(intl.formatMessage({ id: "library.editor.assetReadFailed" }));
        return null;
      }
    },
    [intl, onToast, platform, services],
  );

  return (
    <MarkdownEditor
      initialValue={initialValue}
      onChange={onChange}
      onSave={onSave}
      onAiEdit={(text, instruction) =>
        onAiEdit?.(text, instruction)
      }
      {...(updatedAt !== undefined ? { updatedAt } : {})}
      {...(writePastedImage ? { writeAsset: writePastedImage } : {})}
      {...(resolveImageSrc ? { resolveImageSrc } : {})}
      {...(onToast ? { onToast } : {})}
      onPickAsset={pickAsset}
      onPasteImageFailed={() =>
        onToast?.(intl.formatMessage({ id: "library.editor.imagePasteFailed" }))
      }
    />
  );
}

/**
 * 渲染态代码块：工具栏的 AI 编辑降级为「复制代码 + 提示」，评论提示暂不可用。
 * 独立成组件是为了只在真正出现代码块时才依赖 i18n 上下文。
 */
function MarkdownCodeBlockSurface({
  children,
  onToast,
}: {
  children: ReactNode;
  onToast?: (message: string) => void;
}) {
  const { intl } = useQuinIntl();
  return (
    <MarkdownCodeBlock
      onAiEdit={(code) => {
        void writeLibraryClipboardText(code).then((ok) => {
          onToast?.(
            intl.formatMessage({ id: ok ? "library.editor.aiCopied" : "library.code.copyFailed" }),
          );
        });
      }}
      onComment={() =>
        onToast?.(intl.formatMessage({ id: "library.editor.commentUnavailable" }))
      }
    >
      {children}
    </MarkdownCodeBlock>
  );
}

/** 保存失败提示；独立成组件，避免只读预览强制依赖 i18n 上下文。 */
function MarkdownSaveError({ saveError }: { saveError: string }) {
  const { intl } = useQuinIntl();
  return (
    <div
      role="alert"
      title={saveError}
      className="shrink-0 border-b border-destructive/40 bg-destructive/10 px-3 py-1.5 text-ui-xs text-destructive"
    >
      {intl.formatMessage({ id: "library.saveFailed" })}
    </div>
  );
}

export interface MarkdownViewerProps {
  readonly text: string;
  readonly fileName: string;
  /** 提供后启用 Lexical 块级富文本编辑与自动保存（仅 Markdown 条目）。 */
  readonly onSave?: (text: string) => Promise<void>;
  /** 把 Markdown 内的相对图片路径解析为可展示的地址。 */
  readonly resolveImageSrc?: (src: string) => Promise<string>;
  /**
   * 保留给预览容器的复制链接入口。
   *
   * 编辑工具栏已移除「复制链接」按钮，这里仅为调用方兼容而保留，不再消费。
   */
  readonly onCopyLink?: () => void;
  /** Markdown 外链（http/https/mailto）统一交给平台打开。 */
  readonly openExternalUrl?: (url: string) => void;
  /** 粘贴图片时写入条目附件，返回 `assets/<name>` 相对路径。 */
  readonly writeAsset?: (base64: string, name: string) => Promise<string>;
  /** AI 编辑：选区文本 + 用户指令交给宿主创建任务。 */
  readonly onAiEdit?: (text: string, instruction: string) => void;
  /** 条目最近更新时间，用于块菜单底部信息。 */
  readonly updatedAt?: number;
  /** 轻量提示通道；未提供时静默降级。 */
  readonly onToast?: (message: string) => void;
}

/**
 * 资料库 Markdown 查看器：GFM、软换行、数学公式、语法高亮与 HTML 消毒；
 * 传入 `onSave` 时直接进入 Lexical WYSIWYG 并自动保存（800ms 防抖、卸载 flush），
 * 不再提供编辑/预览切换；只读场景（无 `onSave`）继续使用 ReactMarkdown 预览。
 */
export function MarkdownViewer({
  text,
  fileName,
  onSave,
  resolveImageSrc,
  openExternalUrl,
  writeAsset,
  onAiEdit,
  updatedAt,
  onToast,
}: MarkdownViewerProps) {
  const [draft, setDraft] = useState(text);
  const { saveError, saveNow } = useMarkdownAutosave({
    value: draft,
    delayMs: 800,
    onSave: onSave ?? noopSave,
  });
  // 只读预览才需要预处理；可编辑态由 Lexical 直接消费原始 Markdown。
  const content = useMemo(() => normalizeMarkdownInput(text), [text]);

  if (onSave) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {saveError ? <MarkdownSaveError saveError={saveError} /> : null}
        <Suspense fallback={<div className="min-h-0 flex-1 bg-background" />}>
          <MarkdownEditorSurface
            initialValue={text}
            onChange={setDraft}
            onSave={() => void saveNow(draft)}
            writeAsset={writeAsset}
            resolveImageSrc={resolveImageSrc}
            {...(onAiEdit ? { onAiEdit } : {})}
            {...(updatedAt !== undefined ? { updatedAt } : {})}
            onToast={onToast}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="library-markdown min-h-0 flex-1 overflow-auto bg-background px-6 py-5"
        data-file-name={fileName}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]}
          rehypePlugins={[
            [rehypeSanitize, schema],
            rehypeKatex,
            rehypeHighlight,
          ]}
          urlTransform={markdownUrlTransform}
          components={{
            a: ({ href, children }) => (
              <a
                href={href}
                onClick={(event) => {
                  // 文内锚点保持浏览器默认行为；其余链接绝不在渲染器内导航或开新窗口。
                  if (href?.startsWith("#")) return;
                  event.preventDefault();
                  if (href && EXTERNAL_HREF_PATTERN.test(href)) {
                    openExternalUrl?.(href);
                  }
                }}
              >
                {children}
              </a>
            ),
            img: ({ src, alt, title }) => (
              <MarkdownImage
                src={src}
                alt={alt}
                title={title}
                resolveImageSrc={resolveImageSrc}
              />
            ),
            pre: ({ children }) => (
              <MarkdownCodeBlockSurface onToast={onToast}>{children}</MarkdownCodeBlockSurface>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}
