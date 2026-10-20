import { PptxPreviewContent } from "@/previewPanePptxContent.js";
import { usePptxViewerLabels } from "@/hooks/usePreviewViewerLabels.js";

/** PPTX 查看器：复用现有幻灯片渲染管线。 */
export function PptxViewer({
  bytes,
  fileName,
  onOpenExternal,
}: {
  bytes: ArrayBuffer;
  fileName: string;
  onOpenExternal?: (url: string) => void;
}) {
  const labels = usePptxViewerLabels();
  return (
    <PptxPreviewContent
      data={bytes}
      fileName={fileName}
      labels={labels}
      onOpenBrowserUrl={onOpenExternal}
    />
  );
}
