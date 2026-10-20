import {
  Children,
  isValidElement,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  CheckIcon,
  CopyIcon,
  ListOrderedIcon,
  MessageSquareIcon,
  SparklesIcon,
  WrapTextIcon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";

/**
 * 渲染态代码块工具栏（WorkBuddy 对齐）：语言 / 行号 / 自动换行 /
 * AI 编辑 / 评论 / 复制代码。
 *
 * `children` 来自 react-markdown + rehype-highlight：
 * `<pre>` 里是 `<code class="hljs language-java">` 及其高亮 span 树。
 * 组件保留原始子节点以维持语法高亮 DOM，只额外追加工具栏与行号列。
 */
export interface MarkdownCodeBlockProps {
  children: ReactNode;
  /** AI 编辑降级：由查看器复制代码并提示；未提供时按钮仍显示但无动作。 */
  onAiEdit?(code: string): void;
  /** 评论暂未接后端，由查看器统一提示不可用。 */
  onComment?(code: string): void;
}

interface CodeMeta {
  language: string;
  code: string;
}

/** 递归提取 React 节点中的纯文本（高亮后 code 的子节点是 span 树）。 */
function extractText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((child) => extractText(child)).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return extractText(node.props.children);
  return "";
}

/** 从 `<pre>` 的第一个元素子节点（`<code>`）读取语言与代码文本。 */
function readCodeMeta(children: ReactNode): CodeMeta {
  const child = Children.toArray(children).find((candidate) => isValidElement(candidate));
  if (!isValidElement<{ className?: string; children?: ReactNode }>(child)) {
    return { language: "text", code: "" };
  }
  // 语言名可能包含 `+` / `.`（如 `c++`），因此不能用 `\w` 截断。
  const match = /language-([^\s]+)/u.exec(child.props.className ?? "");
  const code = extractText(child.props.children).replace(/\n$/u, "");
  return { language: match?.[1] ?? "text", code };
}

// 全局 .library-markdown pre 样式会命中工具栏内部的 pre；用内联样式重置，
// 避免出现双层边框 / 背景，同时保留外层滚动容器。
const lineNumberStyle: CSSProperties = {
  margin: 0,
  border: "none",
  borderInlineEnd: "1px solid var(--color-border)",
  borderRadius: 0,
  background: "var(--color-surface)",
  padding: "12px 8px",
  overflow: "visible",
  textAlign: "end",
  userSelect: "none",
  color: "var(--color-foreground-subtlest)",
};

const codePreStyle: CSSProperties = {
  margin: 0,
  border: "none",
  borderRadius: 0,
  background: "transparent",
  padding: "12px",
  overflow: "visible",
};

export function MarkdownCodeBlock({ children, onAiEdit, onComment }: MarkdownCodeBlockProps) {
  const { intl } = useQuinIntl();
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [wrap, setWrap] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const { language, code } = readCodeMeta(children);
  const lines = code.length > 0 ? code.split("\n") : [];
  const copied = copyState === "copied";

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = setTimeout(() => setCopyState("idle"), 1200);
    return () => clearTimeout(timer);
  }, [copyState]);

  const label = (id: string) => intl.formatMessage({ id });
  const copyTitle =
    copyState === "copied"
      ? label("library.code.copied")
      : copyState === "failed"
        ? label("library.code.copyFailed")
        : label("library.code.copy");

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-border">
      <div className="flex items-center gap-1 border-b border-border bg-surface px-2 py-1">
        <span className="text-ui-xs font-medium text-foreground-subtle">{language}</span>
        <div className="ms-auto flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={label("library.code.lineNumbers")}
            title={label("library.code.lineNumbers")}
            aria-pressed={showLineNumbers}
            onClick={() => setShowLineNumbers((value) => !value)}
          >
            <ListOrderedIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={label("library.code.wrap")}
            title={label("library.code.wrap")}
            aria-pressed={wrap}
            onClick={() => setWrap((value) => !value)}
          >
            <WrapTextIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={label("library.editor.aiEdit")}
            title={label("library.editor.aiEdit")}
            onClick={() => onAiEdit?.(code)}
          >
            <SparklesIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={label("library.editor.comment")}
            title={label("library.editor.comment")}
            onClick={() => onComment?.(code)}
          >
            <MessageSquareIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={label("library.code.copy")}
            title={copyTitle}
            onClick={() => {
              void writeLibraryClipboardText(code).then((ok) => {
                setCopyState(ok ? "copied" : "failed");
              });
            }}
          >
            {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
          </Button>
        </div>
      </div>
      <div className="flex w-full max-h-[70vh] overflow-auto font-mono text-ui-sm leading-6">
        {showLineNumbers && lines.length > 0 ? (
          // 行号列固定宽度、横向滚动时吸附在起始边，不再把代码块整体撑宽。
          <pre aria-hidden="true" className="sticky start-0 z-[1] shrink-0" style={lineNumberStyle}>
            {lines.map((_, index) => `${index + 1}\n`).join("")}
          </pre>
        ) : null}
        <pre
          className={cn(
            "min-w-0 flex-1 ps-3 py-3 pe-3",
            wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre",
          )}
          style={codePreStyle}
        >
          {children}
        </pre>
      </div>
    </div>
  );
}
