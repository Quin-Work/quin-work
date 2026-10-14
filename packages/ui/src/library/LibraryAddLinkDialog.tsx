import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";

/**
 * 添加链接弹窗（对齐 WorkBuddy）：链接地址（必填 https:// 前缀）+ 可选标题。
 * 确认后主视图会把链接固化为一条 Markdown 条目（标题即文件名，正文含 URL）。
 */

export interface LibraryAddLinkDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (input: { url: string; title: string | null }) => void;
}

export function LibraryAddLinkDialog({ open, onClose, onConfirm }: LibraryAddLinkDialogProps) {
  const { intl } = useLuanIntl();
  const [url, setUrl] = useState("https://");
  const [title, setTitle] = useState("");
  const urlRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setUrl("https://");
      setTitle("");
      setTimeout(() => urlRef.current?.select(), 50);
    }
  }, [open]);

  const trimmedUrl = url.trim();
  const valid = /^https?:\/\/\S+$/iu.test(trimmedUrl);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="w-[min(28rem,90vw)] max-w-none">
        <DialogHeader>
          <DialogTitle>{intl.formatMessage({ id: "library.addLink" })}</DialogTitle>
          <DialogDescription className="sr-only">
            {intl.formatMessage({ id: "library.addLink" })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "library.addLink.url" })}
            </span>
            <Input
              ref={urlRef}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://"
              className="h-9 text-ui-base"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "library.addLink.title" })}
            </span>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={intl.formatMessage({ id: "library.addLink.titlePlaceholder" })}
              className="h-9 text-ui-base"
            />
          </label>
        </div>
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {intl.formatMessage({ id: "library.addLink.cancel" })}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!valid}
            onClick={() => onConfirm({ url: trimmedUrl, title: title.trim() || null })}
          >
            {intl.formatMessage({ id: "library.addLink.confirm" })}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
