import { FileQuestionIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/** 未知格式兜底：既没有可渲染文本，也不是已接入的二进制类型。 */
export function UnsupportedViewer({ fileName }: { fileName: string }) {
  const { intl } = useQuinIntl();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-ui-sm text-foreground-subtle">
      <FileQuestionIcon className="size-6" />
      <span className="max-w-full truncate px-6">{fileName}</span>
      <span>{intl.formatMessage({ id: "library.preview.unsupported" })}</span>
    </div>
  );
}
