import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { BoardAlignMenu } from "@/board/BoardAlignMenu.js";
import type { BoardAlignMode, BoardDistributeAxis } from "@/board/boardArrange.js";
import {
  ALIGN_MIN_ITEMS,
  DISTRIBUTE_MIN_ITEMS,
  TIDY_MIN_ITEMS,
} from "@/board/boardArrange.js";
import { SIDE_BY_SIDE_MAX, SIDE_BY_SIDE_MIN } from "@/board/boardSideBySide.js";
import type { BoardKindOption, BoardSessionOption } from "@/board/boardFilters.js";
import {
  BOARD_BACKGROUNDS,
  BOARD_THEME_MODES,
  type BoardThemeMode,
} from "@/board/boardToolbarModel.js";
import type { BoardGridId } from "@/board/engine/index.js";

/**
 * dock ⋮ 菜单：官方对齐项在前（导出 / 复制为图片 / 缩放 / 清空 / 网格 / 主题），
 * Luan 扩展（搜索、按类型选择、加入上下文、钉住、对齐分布、编组锁定、隐藏恢复）在后——
 * 原 BoardPaneTopBar 的能力全部迁入，没有任何功能被移除。
 *
 * 从 BoardCanvasHost 拆出的唯一理由是仓库的 max-lines 门禁；状态与动作的所有权
 * 仍在宿主（它有 store 与引擎），这里只负责把清单摆到屏幕上。
 */

interface PinningBridge {
  readonly canPinToCanvas: boolean;
  readonly canUnpinFromCanvas: boolean;
  pinSelectionToCanvas(): boolean;
  unpinSelectionFromCanvas(): boolean;
}

export interface BoardDockMenuProps {
  readonly background: BoardGridId;
  readonly canAddToContext: boolean;
  readonly canCompareView: boolean;
  readonly canExport: boolean;
  readonly canGroup: boolean;
  readonly canHide: boolean;
  readonly canToggleLock: boolean;
  readonly canUngroup: boolean;
  readonly contextItemCount: number;
  readonly hasCollapsedGroups: boolean;
  readonly hiddenCount: number;
  readonly kindOptions: readonly BoardKindOption[];
  readonly onAddToContext: () => void;
  readonly onAlign: (mode: BoardAlignMode) => void;
  readonly onBackgroundChange: (background: BoardGridId) => void;
  readonly onClearBoard: () => void;
  readonly onCollapseSelection: () => void;
  readonly onCompareView: () => void;
  readonly onCopyImageToClipboard: () => void;
  readonly onDistribute: (axis: BoardDistributeAxis) => void;
  readonly onExpandAllGroups: () => void;
  readonly onExportImage: (format: "png" | "svg") => void;
  readonly onExportNodeList: () => void;
  readonly onExportTransparentPng: () => void;
  readonly onFit: () => void;
  readonly onHideSelection: () => void;
  readonly onGroup: () => void;
  readonly onPinChanged: (changed: boolean) => void;
  readonly onRestoreHidden: () => void;
  readonly onSelectKind: (kindId: string) => void;
  readonly onSelectSession: (sessionId: string) => void;
  readonly onSideBySide: () => void;
  readonly onThemeModeChange: (mode: BoardThemeMode) => void;
  readonly onToggleLock: () => void;
  readonly onToggleSearch: () => void;
  readonly onToggleSnap: () => void;
  readonly onTidy: () => void;
  readonly onUngroupSelection: () => void;
  readonly onZoomReset: () => void;
  readonly pinning: PinningBridge;
  readonly searchOpen: boolean;
  readonly selectionAllLocked: boolean;
  readonly selectionCount: number;
  readonly sessionOptions: readonly BoardSessionOption[];
  readonly snap: boolean;
  readonly themeMode: BoardThemeMode;
}

export function BoardDockMenu(props: BoardDockMenuProps) {
  const { intl } = useLuanIntl();
  const label = (id: string) => intl.formatMessage({ id });

  return (
    <>
      <DropdownMenuItem data-board-export-image="png" disabled={!props.canExport} onSelect={() => props.onExportImage("png")}>
        {label("canvas.exportPng")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-export-image="transparent" disabled={!props.canExport} onSelect={props.onExportTransparentPng}>
        {label("canvas.board.action.transparent")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-copy-image="true" onSelect={props.onCopyImageToClipboard}>
        {label("canvas.board.action.copyImage")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-export-svg="true" disabled={!props.canExport} onSelect={() => props.onExportImage("svg")}>
        {label("canvas.exportSvg")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-export="true" disabled={!props.canExport} onSelect={props.onExportNodeList}>
        {label("canvas.export")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-board-fit="true" onSelect={props.onFit}>
        {label("canvas.fit")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-zoom="true" onSelect={props.onZoomReset}>
        {label("canvas.zoomReset")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-clear="true" onSelect={props.onClearBoard}>
        {label("canvas.board.action.clear")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-board-search="true" onSelect={props.onToggleSearch}>
        {props.searchOpen ? `✓ ${label("canvas.board.action.search")}` : label("canvas.board.action.search")}
      </DropdownMenuItem>
      {props.kindOptions.length === 0 && props.sessionOptions.length === 0 ? null : (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>{label("canvas.board.action.filter")}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-[50vh] overflow-y-auto">
            {props.kindOptions.map((option) => (
              <DropdownMenuItem key={option.id} onSelect={() => props.onSelectKind(option.id)}>
                {`${option.label} · ${option.count}`}
              </DropdownMenuItem>
            ))}
            {props.sessionOptions.length === 0 ? null : <DropdownMenuSeparator />}
            {props.sessionOptions.map((option) => (
              <DropdownMenuItem key={option.id} onSelect={() => props.onSelectSession(option.id)}>
                {option.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )}
      <DropdownMenuItem data-board-add-to-context="true" disabled={!props.canAddToContext} onSelect={props.onAddToContext}>
        {label("canvas.addToContext")}
      </DropdownMenuItem>
      <DropdownMenuItem
        data-board-pin-to-canvas="true"
        disabled={!props.pinning.canPinToCanvas}
        onSelect={() => props.onPinChanged(props.pinning.pinSelectionToCanvas())}
      >
        {label("canvas.pinToCanvas")}
      </DropdownMenuItem>
      <DropdownMenuItem
        data-board-unpin-from-canvas="true"
        disabled={!props.pinning.canUnpinFromCanvas}
        onSelect={() => props.onPinChanged(props.pinning.unpinSelectionFromCanvas())}
      >
        {label("canvas.unpinFromCanvas")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>{label("canvas.board.background.label")}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {BOARD_BACKGROUNDS.map((entry) => (
            <DropdownMenuCheckboxItem
              checked={props.background === entry.id}
              key={entry.id}
              onSelect={() => props.onBackgroundChange(entry.id)}
            >
              {label(entry.labelId)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>{label("canvas.board.theme.label")}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {BOARD_THEME_MODES.map((mode) => (
            <DropdownMenuCheckboxItem
              checked={props.themeMode === mode}
              key={mode}
              onSelect={() => props.onThemeModeChange(mode)}
            >
              {label(
                mode === "follow"
                  ? "canvas.board.theme.follow"
                  : mode === "light"
                    ? "canvas.board.theme.light"
                    : "canvas.board.theme.dark",
              )}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuCheckboxItem checked={props.snap} onCheckedChange={() => props.onToggleSnap()}>
        {label("canvas.snap")}
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
      <BoardAlignMenu
        canAlign={props.selectionCount >= ALIGN_MIN_ITEMS}
        canDistribute={props.selectionCount >= DISTRIBUTE_MIN_ITEMS}
        onAlign={props.onAlign}
        onDistribute={props.onDistribute}
      />
      <DropdownMenuItem data-board-tidy="true" disabled={props.selectionCount < TIDY_MIN_ITEMS} onSelect={props.onTidy}>
        {label("canvas.tidy")}
      </DropdownMenuItem>
      <DropdownMenuItem
        data-board-compare="true"
        disabled={props.selectionCount < SIDE_BY_SIDE_MIN || props.selectionCount > SIDE_BY_SIDE_MAX}
        onSelect={props.onSideBySide}
      >
        {label("canvas.compare")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-compare-view="true" disabled={!props.canCompareView} onSelect={props.onCompareView}>
        {label("canvas.compareView")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-board-group="true" disabled={props.selectionCount < 2} onSelect={props.onGroup}>
        {label("canvas.group.create")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-ungroup="true" disabled={!props.canUngroup} onSelect={props.onUngroupSelection}>
        {label("canvas.group.ungroup")}
      </DropdownMenuItem>
      <DropdownMenuItem data-board-collapse-group="true" disabled={!props.canUngroup} onSelect={props.onCollapseSelection}>
        {label("canvas.group.collapse")}
      </DropdownMenuItem>
      {props.hasCollapsedGroups ? (
        <DropdownMenuItem data-board-expand-groups="true" onSelect={props.onExpandAllGroups}>
          {label("canvas.group.expandAll")}
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem
        data-board-lock={props.selectionAllLocked ? "unlock" : "lock"}
        disabled={!props.canToggleLock}
        onSelect={props.onToggleLock}
      >
        {label(props.selectionAllLocked ? "canvas.unlock" : "canvas.lock")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-board-hide="true" disabled={!props.canHide} onSelect={props.onHideSelection}>
        {label("canvas.hide")}
      </DropdownMenuItem>
      {props.hiddenCount === 0 ? null : (
        <DropdownMenuItem data-board-restore-hidden="true" onSelect={props.onRestoreHidden}>
          {intl.formatMessage({ id: "canvas.restoreHidden" }, { count: props.hiddenCount })}
        </DropdownMenuItem>
      )}
    </>
  );
}
