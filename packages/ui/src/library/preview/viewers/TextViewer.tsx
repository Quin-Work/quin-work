/**
 * 最小文本查看器（Task 10 会扩展为带行号/高亮的代码与 Markdown 管线）。
 * 只负责把已读取的纯文本按等宽字体展示。
 */
export function TextViewer({ text, fileName }: { text: string; fileName: string }) {
  return (
    <pre
      aria-label={fileName}
      className="h-full w-full overflow-auto whitespace-pre-wrap break-words bg-background p-4 font-mono text-ui-sm text-foreground"
    >
      {text}
    </pre>
  );
}
