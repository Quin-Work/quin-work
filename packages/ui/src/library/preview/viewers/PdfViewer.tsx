import { PdfViewer as QuinPdfViewer } from "@/components/ui/pdf-viewer.js";
import { usePdfViewerLabels } from "@/hooks/usePreviewViewerLabels.js";

/** PDF 查看器：直接把本地 URL / data URL 交给 pdf.js，由协议层按 Range 拉取。 */
export function PdfViewer({ url }: { url: string }) {
  const labels = usePdfViewerLabels();
  return <QuinPdfViewer source={url} labels={labels} className="h-full" />;
}
