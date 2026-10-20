import { useEffect, useRef } from "react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

const EMOJIS = [
  "😀", "😄", "😁", "😂", "🤣", "😊", "🙂", "😉",
  "😍", "🤩", "😘", "😎", "🤔", "🤨", "😮", "😢",
  "😭", "😤", "😡", "👍", "👎", "👏", "🙏", "💪",
  "🎉", "🔥", "✨", "💡", "✅", "❌", "⚠️", "📌",
  "📄", "📊", "📈", "🚀", "⭐", "❤️", "💯", "🎯",
];

/** 斜杠菜单「表情」对应的轻量选择器。 */
export function MarkdownEmojiPicker({
  position,
  onSelect,
  onClose,
}: {
  position: { top: number; left: number };
  onSelect(emoji: string): void;
  onClose(): void;
}) {
  const { intl } = useQuinIntl();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const closeOutside = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      onClose();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", closeOutside, true);
    window.addEventListener("keydown", closeOnEscape, true);
    return () => {
      document.removeEventListener("mousedown", closeOutside, true);
      window.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [onClose]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label={intl.formatMessage({ id: "library.editor.emoji" })}
      className="library-markdown-emoji-picker"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(event) => event.preventDefault()}
    >
      <p className="library-markdown-emoji-title">
        {intl.formatMessage({ id: "library.editor.emoji" })}
      </p>
      <div className="library-markdown-emoji-grid">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            className="library-markdown-emoji-item"
            aria-label={emoji}
            onClick={() => onSelect(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
