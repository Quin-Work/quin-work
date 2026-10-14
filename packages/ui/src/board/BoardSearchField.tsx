import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 画板搜索框（FR-20.25）：输入即筛选，"下一个"环形推进。
 *
 * 三条刻意的决定：
 * - **回车 = 下一个**：找东西时手不离键盘，鼠标只在"看"的时候用；
 * - **Esc = 清空查询**（不是收起搜索框）：收起会让"我搜的词是什么"也消失，
 *   而用户按 Esc 通常是想换个词；
 * - **命中数写在框右边而不是做成 toast**：搜索要的是"还剩几个"，不是"操作成功了"。
 */

export interface BoardSearchFieldProps {
  /** 当前定位到第几个（0 起）；没命中时恒为 0。 */
  readonly currentIndex: number;
  readonly matchCount: number;
  readonly onChange: (query: string) => void;
  readonly onNext: () => void;
  readonly query: string;
}

export function BoardSearchField(props: BoardSearchFieldProps) {
  const { intl } = useQuinIntl();
  const hint =
    props.query.trim() === ""
      ? intl.formatMessage({ id: "canvas.search.idle" })
      : props.matchCount === 0
        ? intl.formatMessage({ id: "canvas.search.empty" })
        : intl.formatMessage({ id: "canvas.search.count" }, { count: props.matchCount });

  return (
    <div className="flex min-w-0 items-center gap-1" data-board-search="true">
      <div className="relative">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest"
        />
        <Input
          aria-label={intl.formatMessage({ id: "canvas.search.placeholder" })}
          className="h-7 w-44 ps-7"
          data-board-search-input="true"
          placeholder={intl.formatMessage({ id: "canvas.search.placeholder" })}
          value={props.query}
          onChange={(event) => props.onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              props.onNext();
              return;
            }
            if (event.key === "Escape") {
              event.preventDefault();
              props.onChange("");
            }
          }}
        />
      </div>
      <Button
        aria-label={intl.formatMessage({ id: "canvas.search.next" })}
        className="size-7 shrink-0 rounded-md p-0"
        data-board-search-next="true"
        disabled={props.matchCount === 0}
        onClick={props.onNext}
        size="sm"
        title={intl.formatMessage({ id: "canvas.search.next" })}
        type="button"
        variant="ghost"
      >
        <ChevronDownIcon className="size-3.5" />
      </Button>
      <span
        className="shrink-0 text-ui-sm text-foreground-subtlest"
        data-board-search-hint={props.matchCount === 0 ? "empty" : "count"}
        data-board-search-index={String(props.currentIndex)}
      >
        {hint}
      </span>
    </div>
  );
}
