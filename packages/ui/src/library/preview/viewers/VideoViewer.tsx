import { useEffect, useState } from "react";
import { AlertTriangleIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { LibraryViewerUnsupported } from "@/library/preview/states/LibraryViewerStates.js";

/** 视频查看器：使用原生 video 控件，播放失败时展示可读兜底文案。 */
export function VideoViewer({ url, fileName }: { url: string; fileName: string }) {
  const { intl } = useQuinIntl();
  const [failed, setFailed] = useState(false);

  // 切换文件时清除上一个视频的失败状态。
  useEffect(() => setFailed(false), [url]);

  if (!url) return <LibraryViewerUnsupported />;
  if (failed) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-ui-sm text-foreground-subtle">
        <AlertTriangleIcon className="size-5 text-warning" />
        <span>{intl.formatMessage({ id: "library.preview.videoUnsupported" })}</span>
      </div>
    );
  }

  return (
    <div className="flex h-full items-center justify-center bg-black/90 p-4">
      <video
        src={url}
        controls
        className="max-h-full max-w-full"
        aria-label={fileName}
        onError={() => setFailed(true)}
      >
        {intl.formatMessage({ id: "library.preview.videoUnsupported" })}
      </video>
    </div>
  );
}
