import { CopyIcon, Redo2Icon, Trash2Icon, Undo2Icon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 画板左侧竖排栏（对齐 Quickdraw 官方左上角动作组）：撤销 / 重做 / 副本 / 删除选中。
 *
 * 撤销与重做的禁用态来自 store 历史；副本与删除只在有选中时可用。
 * 视觉上是画布内浮动胶囊，不占布局行。
 */
export function BoardActionRail(input: {
  readonly canDelete: boolean;
  readonly canDuplicate: boolean;
  readonly canRedo: boolean;
  readonly canUndo: boolean;
  readonly onDelete: () => void;
  readonly onDuplicate: () => void;
  readonly onRedo: () => void;
  readonly onUndo: () => void;
}) {
  const { intl } = useQuinIntl();
  const iconButton = "size-8 rounded-lg p-0";

  return (
    <div
      className="absolute start-3 top-14 z-20 flex flex-col items-center gap-0.5 rounded-2xl border border-border bg-surface-raised p-1 shadow-lg"
      data-board-rail="true"
    >
      <Button
        aria-label={intl.formatMessage({ id: "whiteboard.undo" })}
        data-board-undo="true"
        disabled={!input.canUndo}
        onClick={input.onUndo}
        size="icon-sm"
        title={intl.formatMessage({ id: "whiteboard.undo" })}
        type="button"
        variant="ghost"
        className={iconButton}
      >
        <Undo2Icon aria-hidden="true" className="size-4" />
      </Button>
      <Button
        aria-label={intl.formatMessage({ id: "whiteboard.redo" })}
        data-board-redo="true"
        disabled={!input.canRedo}
        onClick={input.onRedo}
        size="icon-sm"
        title={intl.formatMessage({ id: "whiteboard.redo" })}
        type="button"
        variant="ghost"
        className={iconButton}
      >
        <Redo2Icon aria-hidden="true" className="size-4" />
      </Button>
      <Button
        aria-label={intl.formatMessage({ id: "canvas.board.action.duplicate" })}
        data-board-duplicate="true"
        disabled={!input.canDuplicate}
        onClick={input.onDuplicate}
        size="icon-sm"
        title={intl.formatMessage({ id: "canvas.board.action.duplicate" })}
        type="button"
        variant="ghost"
        className={iconButton}
      >
        <CopyIcon aria-hidden="true" className="size-4" />
      </Button>
      <Button
        aria-label={intl.formatMessage({ id: "canvas.board.action.deleteSelection" })}
        data-board-delete="true"
        disabled={!input.canDelete}
        onClick={input.onDelete}
        size="icon-sm"
        title={intl.formatMessage({ id: "canvas.board.action.deleteSelection" })}
        type="button"
        variant="ghost"
        className={iconButton}
      >
        <Trash2Icon aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
