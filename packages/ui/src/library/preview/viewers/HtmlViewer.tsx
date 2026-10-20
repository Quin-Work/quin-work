export interface HtmlViewerProps {
  readonly text: string;
  readonly fileName: string;
}

/**
 * HTML 预览占位实现（完整能力留给 Task 11）。
 *
 * 使用 `sandbox=""` 的空沙箱 iframe：脚本、表单、同源访问全部禁用，
 * 只允许静态 HTML/CSS 渲染。
 */
export function HtmlViewer({ text, fileName }: HtmlViewerProps) {
  return (
    <iframe
      title={fileName}
      sandbox=""
      // @html-sink-reviewed: sandbox="" 不授予脚本/同源，内容隔离在帧内。
      srcDoc={text}
      referrerPolicy="no-referrer"
      className="h-full w-full border-0 bg-white"
    />
  );
}
