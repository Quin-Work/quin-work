import { PreviewPaneOfficeXlsxContent } from "@/previewPaneOfficeXlsxContent.js";

/** 表格查看器：复用现有 react-xlsx 渲染管线。 */
export function SheetViewer({
  bytes,
  fileName,
  isDark,
  onOpenExternal,
}: {
  bytes: ArrayBuffer;
  fileName: string;
  isDark: boolean;
  onOpenExternal?: (url: string) => void;
}) {
  return (
    <PreviewPaneOfficeXlsxContent
      buffer={bytes}
      errorMessage="表格解析失败"
      isDark={isDark}
      onOpenBrowserUrl={onOpenExternal}
      sourcePath={fileName}
    />
  );
}
