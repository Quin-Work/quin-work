import {
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import type { BoardAlignMode, BoardDistributeAxis } from "./boardArrange.js";

/**
 * 「对齐与分布」子菜单（FR-20.19 / 20.21）。
 *
 * 六向对齐 + 两轴分布收进一个子菜单：它们低频，而且要对着画布看才选得对。
 * 文案复用旧画布那套键（两套引擎说的是同一件事，不该有两套说法）。
 *
 * 单独成组件只是为了给顶栏腾出行数（那边顶着 400 行上限）。清单只在**不足两项**时置灰，
 * 因为"对齐一个东西"没有意义（分布不足三项另有判断）。
 */
const ALIGN_ITEMS: readonly { readonly labelId: string; readonly mode: BoardAlignMode }[] = [
  { labelId: "canvas.alignLeft", mode: "left" },
  { labelId: "canvas.alignCenterX", mode: "center-x" },
  { labelId: "canvas.alignRight", mode: "right" },
  { labelId: "canvas.alignTop", mode: "top" },
  { labelId: "canvas.alignCenterY", mode: "center-y" },
  { labelId: "canvas.alignBottom", mode: "bottom" },
];

const DISTRIBUTE_ITEMS: readonly {
  readonly axis: BoardDistributeAxis;
  readonly labelId: string;
}[] = [
  { axis: "x", labelId: "canvas.distributeX" },
  { axis: "y", labelId: "canvas.distributeY" },
];

export interface BoardAlignMenuProps {
  readonly canAlign: boolean;
  readonly canDistribute: boolean;
  readonly onAlign: (mode: BoardAlignMode) => void;
  readonly onDistribute: (axis: BoardDistributeAxis) => void;
}

export function BoardAlignMenu(props: BoardAlignMenuProps) {
  const { intl } = useLuanIntl();
  const label = (id: string): string => intl.formatMessage({ id });
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        data-board-align-menu="true"
        disabled={!props.canAlign && !props.canDistribute}
      >
        {label("canvas.alignMenu")}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        {ALIGN_ITEMS.map((entry) => (
          <DropdownMenuItem
            data-board-align={entry.mode}
            disabled={!props.canAlign}
            key={entry.mode}
            onSelect={() => props.onAlign(entry.mode)}
          >
            {label(entry.labelId)}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {DISTRIBUTE_ITEMS.map((entry) => (
          <DropdownMenuItem
            data-board-distribute={entry.axis}
            disabled={!props.canDistribute}
            key={entry.axis}
            onSelect={() => props.onDistribute(entry.axis)}
          >
            {label(entry.labelId)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
