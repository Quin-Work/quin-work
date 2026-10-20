import { useEffect, useRef, useState } from "react";
import { SendIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * AI 编辑弹层（WorkBuddy AiEditPopup 对齐）。
 *
 * 选中文本或块后打开，指令通过 Cmd/Ctrl+Enter 提交；具体发送到哪个通道由
 * 上层 `onSubmit` 决定（资料库接入新任务）。
 */
export function MarkdownAiEditPopover({
  text,
  position,
  onSubmit,
  onClose,
}: {
  text: string;
  position: { top: number; left: number };
  onSubmit(instruction: string): void;
  onClose(): void;
}) {
  const { intl } = useQuinIntl();
  const [instruction, setInstruction] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  const submit = () => {
    onSubmit(
      instruction.trim() || intl.formatMessage({ id: "library.editor.aiDefaultInstruction" }),
    );
  };

  return (
    <div
      role="dialog"
      aria-label={intl.formatMessage({ id: "library.editor.aiEdit" })}
      className="library-markdown-ai-popover"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-ui-xs font-medium text-foreground-subtle">
          {intl.formatMessage({ id: "library.editor.aiSelection" })}
        </span>
        <button
          type="button"
          aria-label={intl.formatMessage({ id: "library.editor.aiClose" })}
          className="grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
          onClick={onClose}
        >
          <XIcon className="size-3" />
        </button>
      </div>
      <p className="library-markdown-ai-selection" title={text}>
        {text.length > 160 ? `${text.slice(0, 160)}…` : text}
      </p>
      <textarea
        ref={textareaRef}
        value={instruction}
        rows={3}
        placeholder={intl.formatMessage({ id: "library.editor.aiInstructionPlaceholder" })}
        aria-label={intl.formatMessage({ id: "library.editor.aiInstruction" })}
        className="library-markdown-ai-input"
        onChange={(event) => setInstruction(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            submit();
          }
        }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-ui-2xs text-foreground-subtlest">
          {intl.formatMessage({ id: "library.editor.aiShortcutHint" })}
        </span>
        <Button type="button" size="sm" className="gap-1.5" onClick={submit}>
          <SendIcon className="size-3.5" />
          {intl.formatMessage({ id: "library.editor.aiSend" })}
        </Button>
      </div>
    </div>
  );
}
