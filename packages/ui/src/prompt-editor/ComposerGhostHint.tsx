// 手机远控输入框尾部的灰字预测（ghost hint）：只做展示，点按或 Tab 采纳。
// 它渲染在编辑器之上的绝对定位层，**不进入** Lexical 草稿，因此永远不会参与提交。
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useEffect, useLayoutEffect, useState } from "react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { cn } from "@/components/lib/utils.js";

interface ComposerGhostHintPosition {
  left: number;
  top: number;
}

/**
 * 量出编辑区内容末尾（caret 折叠位）相对编辑区元素的偏移。
 *
 * 空内容时 range 的 rect 可能全为 0，此时退回内容框左上角，让 ghost 落在
 * placeholder 的位置；量不出来（无布局能力的环境）同样走这条兜底。
 */
export function resolveComposerGhostHintPosition(root: HTMLElement): ComposerGhostHintPosition {
  const rootRect = root.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(root);
  range.collapse(false);
  // 无布局能力的环境（jsdom、部分 WebView）没有 Range 布局 API：直接走兜底。
  let caret: { left: number; top: number; width: number; height: number } | null = null;
  try {
    if (typeof range.getBoundingClientRect === "function") {
      caret = range.getBoundingClientRect();
    }
  } catch {
    caret = null;
  }
  // 量到全 0 说明这个环境没有真实布局（jsdom 等），退回内容框左上角。
  if (
    caret !== null &&
    (caret.width !== 0 || caret.height !== 0 || caret.left !== 0 || caret.top !== 0)
  ) {
    return {
      left: root.offsetLeft + (caret.left - rootRect.left),
      top: root.offsetTop + (caret.top - rootRect.top),
    };
  }
  return { left: root.offsetLeft, top: root.offsetTop };
}

export interface ComposerGhostHintProps {
  /** 接在草稿后面的续写文本；不做 trim（英文续写可能以空格开头）。 */
  text: string;
  onAccept: () => void;
  className?: string;
}

/**
 * 必须渲染在 `LexicalComposer` 内：位置由编辑器根元素的末尾 caret 决定，
 * 这样多行草稿时灰字会跟着最后一行走，而不是钉在输入框顶部。
 */
export function ComposerGhostHint({ text, onAccept, className }: ComposerGhostHintProps) {
  const [editor] = useLexicalComposerContext();
  const { intl } = useQuinIntl();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [position, setPosition] = useState<ComposerGhostHintPosition>({ left: 0, top: 0 });
  const acceptLabel = intl.formatMessage({ id: "composer.inputPrediction.acceptHint" });

  useLayoutEffect(() => {
    setAnchor(editor.getRootElement());
    // 编辑器根元素可能在协作/回放重建时换掉，位置必须跟着换。
    return editor.registerRootListener(() => {
      setAnchor(editor.getRootElement());
    });
  }, [editor]);

  useLayoutEffect(() => {
    if (!anchor) return;
    const measure = () => setPosition(resolveComposerGhostHintPosition(anchor));
    measure();
    // 输入区自身滚动（max-h-40）与键盘弹起都会改变 caret 的视口位置。
    anchor.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(anchor);
    return () => {
      anchor.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [anchor, text]);

  useEffect(() => {
    if (!anchor) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      // 只认「编辑器内」的 Tab：否则会抢走正常的焦点导航。
      if (event.key !== "Tab" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const active = document.activeElement;
      if (!active || !anchor.contains(active)) return;
      event.preventDefault();
      event.stopPropagation();
      onAccept();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [anchor, onAccept]);

  return (
    <button
      type="button"
      data-testid="composer-ghost-hint"
      aria-label={acceptLabel}
      title={acceptLabel}
      // 按下鼠标时不让编辑器失焦：采纳动作要把文本写回同一个草稿。
      onMouseDown={(event) => event.preventDefault()}
      onClick={onAccept}
      style={{ left: position.left, top: position.top }}
      className={cn(
        "pointer-events-auto absolute z-10 max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-start text-ui-base leading-5 text-foreground-subtlest select-none",
        className,
      )}
    >
      {text}
    </button>
  );
}
