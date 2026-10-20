import { PreviewPaneOfficeDocxContent } from "@/previewPaneOfficeDocxContent.js";

/** Word 查看器：复用现有 docx 渲染管线。 */
export function DocxViewer({
  bytes,
  fileName,
  onOpenExternal,
}: {
  bytes: ArrayBuffer;
  fileName: string;
  onOpenExternal?: (url: string) => void;
}) {
  return (
    <PreviewPaneOfficeDocxContent
      buffer={bytes}
      errorMessage="Word 文档解析失败"
      onOpenBrowserUrl={onOpenExternal}
      sourcePath={fileName}
    />
  );
}
