import type { ReactNode } from "react";
import { ImagePreviewDialog } from "@/components/ai-elements/image-preview-dialog.js";
import { cn } from "@/components/lib/utils.js";
import { useImageFilePreview, type ImageFilePreviewContext } from "@/hooks/useImageFilePreview.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 用户消息里的图片文件引用：点击即按当前 workspace 的 Host 读原图预览。
 *
 * 只对「能确认是图片且服务可用」的目标渲染成按钮；其余情况原样返回文本，
 * 与普通文件引用视觉一致（不新增第二套样式）。
 */
export function ConversationImageFileMention({
  href,
  label,
  context,
  className,
  children,
}: {
  href: string;
  label: string;
  context?: ImageFilePreviewContext;
  className: string;
  children: ReactNode;
}) {
  const preview = useImageFilePreview(href, context);
  const { intl } = useQuinIntl();
  if (!preview.available) return <span className={className}>{children}</span>;
  return (
    <>
      <button
        type="button"
        data-image-file-mention=""
        aria-haspopup="dialog"
        aria-label={`${intl.formatMessage({ id: "chat.attachments.preview.open" })}: ${label}`}
        className={cn(
          className,
          "cursor-pointer rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
        onClick={() => void preview.open()}
      >
        {children}
      </button>
      <ImagePreviewDialog
        initialIndex={0}
        open={preview.state !== null}
        onOpenChange={(open) => {
          if (!open) preview.close();
        }}
        items={[
          {
            alt: label,
            filename: label,
            src: preview.state?.src,
            loading: preview.state?.loading,
            error: preview.state?.error,
          },
        ]}
      />
    </>
  );
}
