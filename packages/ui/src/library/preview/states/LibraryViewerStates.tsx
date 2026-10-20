import { AlertTriangleIcon, FileQuestionIcon, LoaderCircleIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/** 统一预览态：加载中。 */
export function LibraryViewerLoading() {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <LoaderCircleIcon className="size-4 animate-spin" />
      {intl.formatMessage({ id: "library.preview.loading" })}
    </div>
  );
}

/** 统一预览态：读取 / 解析失败。 */
export function LibraryViewerError({ message }: { message?: string | null }) {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-destructive">
      <AlertTriangleIcon className="size-5" />
      <span>{message ?? intl.formatMessage({ id: "library.preview.loadFailed" })}</span>
    </div>
  );
}

/** 统一预览态：空文件（不发起读取）。 */
export function LibraryViewerEmpty() {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full items-center justify-center text-ui-sm text-foreground-subtle">
      {intl.formatMessage({ id: "library.preview.empty" })}
    </div>
  );
}

/** 统一预览态：超出内置预览上限（不发起读取）。 */
export function LibraryViewerOversized({ limit }: { limit: number | null }) {
  const { intl } = useQuinIntl();
  const size = limit
    ? intl.formatMessage(
        { id: "library.preview.oversizedSize" },
        { megabytes: Math.round(limit / 1024 / 1024) },
      )
    : "";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-ui-sm text-foreground-subtle">
      <AlertTriangleIcon className="size-5 text-warning" />
      <span>{intl.formatMessage({ id: "library.preview.oversized" }, { size })}</span>
    </div>
  );
}

/** 统一预览态：格式不支持（不发起读取）。 */
export function LibraryViewerUnsupported() {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <FileQuestionIcon className="size-5" />
      <span>{intl.formatMessage({ id: "library.preview.unsupported" })}</span>
    </div>
  );
}

/** 统一预览态：二进制文件（如 wasm）没有可渲染的文本预览。 */
export function LibraryViewerBinaryUnsupported() {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <FileQuestionIcon className="size-5" />
      <span>{intl.formatMessage({ id: "library.preview.binaryUnsupported" })}</span>
    </div>
  );
}
