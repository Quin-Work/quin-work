import { TID_SIDE_PANE_TOGGLE } from "@quin/shared";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import { Button } from "@/components/ui/button.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { WINDOWS_CAPTION_CONTROL_HEIGHT_CLASS } from "@/windowCaptionControls.js";

export function WorkspaceSidePaneToggleButton({
  isSidePaneOpen,
  onToggleSidePane,
  shortcutLabel,
  useWindowsCaptionSpacing = false,
}: {
  isSidePaneOpen: boolean;
  onToggleSidePane: () => void;
  shortcutLabel?: string;
  useWindowsCaptionSpacing?: boolean;
}) {
  const { intl } = useQuinIntl();
  const SidePaneToggleIcon = isSidePaneOpen ? PanelRightClose : PanelRightOpen;
  // 提示按当前状态给动作：面板已开时提示"关闭右侧面板"，关闭时提示"打开右侧面板"。
  const labelId = isSidePaneOpen ? "sidePane.closePanel" : "sidePane.openPanel";

  return (
    <ControlHintTooltip
      title={intl.formatMessage({ id: labelId })}
      side="bottom"
      shortcut={shortcutLabel}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-md"
        data-testid={TID_SIDE_PANE_TOGGLE}
        className={cn(
          "text-foreground hover:bg-hover hover:text-foreground [app-region:no-drag]",
          useWindowsCaptionSpacing && WINDOWS_CAPTION_CONTROL_HEIGHT_CLASS,
          isSidePaneOpen && "!bg-selected text-foreground",
        )}
        aria-label={intl.formatMessage({ id: labelId })}
        onClick={onToggleSidePane}
      >
        <SidePaneToggleIcon className="size-4" />
      </Button>
    </ControlHintTooltip>
  );
}
