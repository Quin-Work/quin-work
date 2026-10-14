import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useLuanIntl } from "@/i18n/IntlProvider.js";

/**
 * 右侧目录指示器（对齐 WorkBuddy）：
 * 编辑器右缘一列小节线（每条对应一个标题，层级越高线越宽），
 * 鼠标移入即浮出「目录」卡片，点击条目滚动到对应标题。
 */

interface OutlineItem {
  pos: number;
  level: number;
  text: string;
}

export function LibraryEditorOutline({ editor }: { editor: Editor }) {
  const { intl } = useLuanIntl();
  const [items, setItems] = useState<OutlineItem[]>([]);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const extract = (): void => {
      const next: OutlineItem[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name !== "heading") return;
        const text = node.textContent.trim();
        if (text === "") return;
        next.push({ pos, level: Number(node.attrs.level) || 1, text });
      });
      setItems(next);
    };
    extract();
    editor.on("update", extract);
    return () => {
      editor.off("update", extract);
    };
  }, [editor]);

  const scrollTo = (pos: number): void => {
    const element = editor.view.nodeDOM(pos);
    if (element instanceof HTMLElement) {
      element.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  };

  if (items.length === 0) return null;

  return (
    <div
      data-library-editor-outline
      className="absolute end-3 top-16 z-30 flex h-[calc(100%-4.5rem)] flex-col items-end"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="flex h-full w-3.5 flex-col items-end justify-start gap-1.5">
        {items.map((item) => (
          <button
            key={item.pos}
            type="button"
            aria-label={item.text}
            className={`h-0.5 rounded-full transition-all ${
              hovered ? "bg-foreground-subtle" : "bg-border"
            } ${hovered ? "hover:bg-foreground" : ""}`}
            // 宽度按标题层级递减（h1 最宽），整体为旧版的 1/2，对齐 WorkBuddy 的纤细指示线。
            style={{ width: `${Math.max(4, 11 - (item.level - 1) * 2.5)}px` }}
            onClick={() => scrollTo(item.pos)}
          />
        ))}
      </div>
      {hovered ? (
        <div className="absolute end-4 top-0 max-h-[70%] w-56 overflow-y-auto rounded-xl border border-border bg-popover p-2 shadow-lg">
          <p className="px-2 pb-1.5 text-ui-sm font-medium text-foreground-subtle">
            {intl.formatMessage({ id: "library.outline.title" })}
          </p>
          {items.map((item) => (
            <button
              key={item.pos}
              type="button"
              className="block w-full truncate rounded-md px-2 py-1.5 text-start text-ui-base text-foreground hover:bg-surface-hover"
              style={{ paddingInlineStart: `${8 + (item.level - 1) * 12}px` }}
              onClick={() => scrollTo(item.pos)}
            >
              {item.text}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
