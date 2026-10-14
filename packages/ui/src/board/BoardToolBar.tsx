import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CircleIcon,
  CloudIcon,
  DiamondIcon,
  EllipsisIcon,
  HexagonIcon,
  MinusIcon,
  PencilIcon,
  PlusIcon,
  SquareIcon,
  StarIcon,
  ChevronsUpIcon,
  ChevronUpIcon,
  TriangleIcon,
  TypeIcon,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  BOARD_TOOL_DROP_ORDER,
  BOARD_TOOL_GROUP_SIZES,
  BOARD_TOOL_SHORTCUTS,
  BOARD_TOOLS,
} from "@/board/boardToolbarModel.js";
import type { BoardStyles } from "@/board/engine/editor/camera.js";
import { COLOR_IDS, themeOf } from "@/board/engine/palette.js";

/**
 * 画板底部浮动 dock —— **逐字对齐 Quickdraw 官方**（packages/core/src/ui.js）：
 *
 * [选择 抓手] ｜ [画笔 荧光 橡皮 激光] ｜ [直线 箭头 矩形 文字 便签 图片] ｜ [更多][色点][⋮]
 *
 * 官方行为逐条落实：
 * - **形状按钮**：点按布防当前形状并弹形状盘（官方 geoTap），选形状不用二次找菜单；
 * - **样式盘**（色点）：颜色 / 粗细 / 笔样式 / 填充——官方样式盘没有字体行；
 * - **响应式收纳**：容器变窄时按 DROP_ORDER 把工具收进「更多」浮层，select 与 draw 永不让位；
 * - **title 带快捷键**（'Select — V' 形态）。
 * 撤销/重做等动作在左侧竖排栏（BoardActionRail），⋮ 菜单内容由宿主传入。
 */

const GEO_KIND_ICONS: Readonly<Record<string, LucideIcon>> = {
  rectangle: SquareIcon,
  ellipse: CircleIcon,
  triangle: TriangleIcon,
  diamond: DiamondIcon,
  hexagon: HexagonIcon,
  star: StarIcon,
  cloud: CloudIcon,
};

const DASH_ICONS: Readonly<Record<BoardStyles["dash"], LucideIcon>> = {
  draw: PencilIcon,
  solid: MinusIcon,
  dashed: ChevronsUpIcon,
  dotted: PlusIcon,
};

const FILL_OPTIONS = ["none", "semi", "solid", "pattern"] as const;
const SIZE_OPTIONS = ["s", "m", "l", "xl"] as const;
const BTN = 34; // 32px 按钮 + 2px 间距（与官方 ui.js 常量一致）
const PAD = 16; // dock 内边距 + 边框

export interface BoardToolBarProps {
  readonly geoKind: string;
  /** ⋮ 菜单内容（宿主组装：官方对齐项 + Quin 扩展）。 */
  readonly menu: ReactNode;
  readonly onGeoKindChange: (kind: string) => void;
  readonly onImagePick: () => void;
  readonly onStyleChange: (patch: Partial<BoardStyles>) => void;
  readonly onToolChange: (tool: string) => void;
  readonly styles: BoardStyles;
  /** 当前明暗：色盘样品按它解析（12 命名色）。 */
  readonly theme: "light" | "dark";
  readonly tool: string;
}

export function BoardToolBar({
  geoKind,
  menu,
  onGeoKindChange,
  onImagePick,
  onStyleChange,
  onToolChange,
  styles,
  theme,
  tool,
}: BoardToolBarProps) {
  const { intl } = useQuinIntl();
  const [styleTrayOpen, setStyleTrayOpen] = useState(false);
  const [geoPopOpen, setGeoPopOpen] = useState(false);
  const [hiddenTools, setHiddenTools] = useState<readonly string[]>([]);
  const [dockMode, setDockMode] = useState<"full" | "compact" | "mini">("full");
  const dockRef = useRef<HTMLDivElement | null>(null);
  const label = (id: string) => intl.formatMessage({ id });
  const swatches = COLOR_IDS.map((id) => ({ color: themeOf(theme).colors[id].stroke, id }));

  // 响应式收纳：容器变窄 → 按 DROP_ORDER 收进「更多」浮层；极窄 → 折叠成单个工具按钮。
  useEffect(() => {
    const parent = dockRef.current?.parentElement ?? null;
    if (parent === null) return undefined;
    const fit = (): void => {
      const avail = (parent.clientWidth || 600) - 16;
      const fullW = PAD + (BOARD_TOOLS.length + 2) * BTN + 3 * 7;
      const slots = Math.floor((avail - PAD) / BTN);
      let mode: "full" | "compact" | "mini";
      let hidden: string[];
      if (avail >= fullW) {
        mode = "full";
        hidden = [];
      } else if (slots < 5) {
        mode = "mini";
        hidden = BOARD_TOOLS.map((entry) => entry.id);
      } else {
        mode = "compact";
        const keep = new Set<string>(["select", "draw"]);
        const room = Math.max(2, slots - 3); // 更多/色点/⋮ 常驻占 3 席
        for (let i = BOARD_TOOL_DROP_ORDER.length - 1; i >= 0 && keep.size < room; i -= 1) {
          const name = BOARD_TOOL_DROP_ORDER[i];
          if (name !== undefined) keep.add(name);
        }
        hidden = BOARD_TOOLS.map((entry) => entry.id).filter((id) => !keep.has(id));
      }
      setHiddenTools(hidden);
      setDockMode(mode);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(parent);
    fit();
    return () => observer.disconnect();
  }, []);

  const toolTip = (entry: (typeof BOARD_TOOLS)[number]): string => {
    const base = label(entry.labelId);
    const shortcut = BOARD_TOOL_SHORTCUTS[entry.id];
    return shortcut === undefined ? base : `${base} — ${shortcut}`;
  };

  const dockIcon = (entry: (typeof BOARD_TOOLS)[number]): LucideIcon =>
    entry.id === "geo" ? (GEO_KIND_ICONS[geoKind] ?? SquareIcon) : entry.Icon;

  const toolButton = (entry: (typeof BOARD_TOOLS)[number]) => {
    const toolLabel = toolTip(entry);
    const active = tool === entry.id;
    const isImage = entry.id === "image";
    const isGeo = entry.id === "geo";
    const hidden = hiddenTools.includes(entry.id);
    const Icon = dockIcon(entry);
    const button = (
      <button
        aria-label={toolLabel}
        aria-pressed={active}
        className={cn(
          "flex size-8 items-center justify-center rounded-lg",
          active
            ? "bg-brand text-foreground-inverse"
            : "text-foreground-subtle hover:bg-surface hover:text-foreground",
        )}
        style={hidden ? { display: "none" } : undefined}
        title={toolLabel}
        type="button"
        onClick={() => {
          if (isImage) {
            onImagePick();
            return;
          }
          onToolChange(entry.id);
        }}
      >
        <Icon aria-hidden="true" className="size-4" />
      </button>
    );
    if (!isGeo) return button;
    // 官方 geoTap：点形状按钮布防当前形状，同时弹出形状盘（选形状不用二次找菜单）。
    return (
      <Popover key={entry.id} onOpenChange={setGeoPopOpen} open={geoPopOpen}>
        <PopoverTrigger asChild>{button}</PopoverTrigger>
        <PopoverContent className="grid w-auto grid-cols-4 gap-1 p-2" side="top">
          {Object.entries(GEO_KIND_ICONS).map(([kind, KindIcon]) => (
            <button
              aria-label={label(`canvas.board.geo.${kind}`)}
              className={cn(
                "flex size-8 items-center justify-center rounded-lg",
                geoKind === kind
                  ? "bg-brand text-foreground-inverse"
                  : "text-foreground-subtle hover:bg-surface hover:text-foreground",
              )}
              key={kind}
              title={label(`canvas.board.geo.${kind}`)}
              type="button"
              onClick={() => {
                onGeoKindChange(kind);
                onToolChange("geo");
                setGeoPopOpen(false);
              }}
            >
              <KindIcon aria-hidden="true" className="size-4" />
            </button>
          ))}
        </PopoverContent>
      </Popover>
    );
  };

  // 官方分组：2 + 4 + 6，分隔线照摆。
  const groups: ReactNode[] = [];
  let cursor = 0;
  BOARD_TOOL_GROUP_SIZES.forEach((size, groupIndex) => {
    for (let index = 0; index < size; index += 1) {
      const entry = BOARD_TOOLS[cursor];
      if (entry !== undefined) groups.push(toolButton(entry));
      cursor += 1;
    }
    groups.push(
      <span
        aria-hidden="true"
        className="mx-0.5 h-5 w-px shrink-0 bg-border"
        key={`sep-${groupIndex}`}
        style={dockMode === "full" ? undefined : { display: "none" }}
      />,
    );
  });

  const hiddenEntries = BOARD_TOOLS.filter((entry) => hiddenTools.includes(entry.id));

  const optionRow = (
    rowLabel: string,
    options: readonly {
      readonly active: boolean;
      readonly key: string;
      readonly node: ReactNode;
      readonly title: string;
    }[],
    onPick: (key: string) => void,
  ) => (
    <div>
      <div className="mb-1 text-ui-xs text-foreground-subtle">{rowLabel}</div>
      <div className="flex items-center gap-1">
        {options.map((option) => (
          <button
            aria-label={option.title}
            aria-pressed={option.active}
            className={cn(
              "flex size-7 items-center justify-center rounded-md border text-foreground-subtle hover:bg-surface hover:text-foreground",
              option.active ? "border-brand bg-brand/10 text-foreground" : "border-transparent",
            )}
            key={option.key}
            title={option.title}
            type="button"
            onClick={() => onPick(option.key)}
          >
            {option.node}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="absolute bottom-4 start-1/2 z-20 flex max-w-[calc(100%-6rem)] -translate-x-1/2 items-center gap-0.5 rounded-2xl border border-border bg-surface-raised px-1.5 py-1 shadow-lg rtl:translate-x-1/2"
      data-board-toolbar="true"
      ref={dockRef}
    >
      {groups}
      <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      {/* 「更多」：收纳的工具网格（compact 模式，对齐官方 more 弹层） */}
      {dockMode === "compact" && hiddenEntries.length > 0 ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              aria-label={label("canvas.board.more")}
              className="flex size-8 items-center justify-center rounded-lg text-foreground-subtle hover:bg-surface hover:text-foreground"
              data-board-more="true"
              title={label("canvas.board.more")}
              type="button"
            >
              <ChevronUpIcon aria-hidden="true" className="size-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="grid w-auto grid-cols-4 gap-1 p-2" side="top">
            {hiddenEntries.map((entry) => {
              const toolLabel = toolTip(entry);
              const Icon = dockIcon(entry);
              return (
                <button
                  aria-label={toolLabel}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg",
                    tool === entry.id
                      ? "bg-brand text-foreground-inverse"
                      : "text-foreground-subtle hover:bg-surface hover:text-foreground",
                  )}
                  key={entry.id}
                  title={toolLabel}
                  type="button"
                  onClick={() => {
                    if (entry.id === "image") {
                      onImagePick();
                      return;
                    }
                    onToolChange(entry.id);
                  }}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </button>
              );
            })}
          </PopoverContent>
        </Popover>
      ) : null}
      {/* 色点：当前颜色即样式盘入口（官方 styles 按钮 = 颜色圆环） */}
      <Popover onOpenChange={setStyleTrayOpen} open={styleTrayOpen}>
        <PopoverTrigger asChild>
          <button
            aria-label={label("canvas.board.style.open")}
            className="mx-0.5 flex size-8 items-center justify-center rounded-lg hover:bg-surface"
            data-board-style-dot="true"
            title={label("canvas.board.style.open")}
            type="button"
          >
            <span
              className="size-4 rounded-full border border-border shadow-inner"
              style={{ backgroundColor: themeOf(theme).colors[(COLOR_IDS as readonly string[]).includes(styles.color) ? (styles.color as (typeof COLOR_IDS)[number]) : "blue"]?.stroke }}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-56 space-y-2.5 p-2.5" side="top">
          <div>
            <div className="mb-1 text-ui-xs text-foreground-subtle">
              {label("canvas.board.style.color")}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {swatches.map((entry) => (
                <button
                  aria-label={entry.id}
                  aria-pressed={styles.color === entry.id}
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full border border-border",
                    styles.color === entry.id &&
                      "ring-2 ring-brand ring-offset-1 ring-offset-surface-raised",
                  )}
                  key={entry.id}
                  title={entry.id}
                  type="button"
                  onClick={() => onStyleChange({ color: entry.id })}
                >
                  <span
                    className="size-3.5 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                </button>
              ))}
            </div>
          </div>
          {optionRow(
            label("canvas.board.style.size"),
            SIZE_OPTIONS.map((id) => ({
              active: styles.size === id,
              key: id,
              node: (
                <TypeIcon
                  aria-hidden="true"
                  className={
                    id === "s"
                      ? "size-3"
                      : id === "m"
                        ? "size-3.5"
                        : id === "l"
                          ? "size-4"
                          : "size-[18px]"
                  }
                />
              ),
              title: label(`canvas.board.style.size.${id}`),
            })),
            (id) => onStyleChange({ size: id as BoardStyles["size"] }),
          )}
          {optionRow(
            label("canvas.board.style.dash"),
            (Object.keys(DASH_ICONS) as BoardStyles["dash"][]).map((id) => ({
              active: styles.dash === id,
              key: id,
              node: (() => {
                const Icon = DASH_ICONS[id];
                return <Icon aria-hidden="true" className="size-3.5" />;
              })(),
              title: label(`canvas.board.style.dash.${id}`),
            })),
            (id) => onStyleChange({ dash: id as BoardStyles["dash"] }),
          )}
          {optionRow(
            label("canvas.board.style.fill"),
            FILL_OPTIONS.map((id) => ({
              active: styles.fill === id,
              key: id,
              node: <SquareIcon aria-hidden="true" className="size-3.5" />,
              title: label(`canvas.board.style.fill.${id}`),
            })),
            (id) => onStyleChange({ fill: id as BoardStyles["fill"] }),
          )}
        </PopoverContent>
      </Popover>
      <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={label("canvas.board.menu")}
            className="flex size-8 items-center justify-center rounded-lg text-foreground-subtle hover:bg-surface hover:text-foreground"
            data-board-menu="true"
            title={label("canvas.board.menu")}
            type="button"
          >
            <EllipsisIcon aria-hidden="true" className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-[70vh] overflow-y-auto">
          {menu}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
