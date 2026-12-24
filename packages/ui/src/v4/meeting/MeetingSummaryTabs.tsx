import { X } from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import type { MeetingPanelTab } from "./MeetingDetailHeader.js";

const SUMMARY_TABS: ReadonlyArray<{ tab: MeetingPanelTab; labelId: string }> = [
  { tab: "summary", labelId: "meeting.summary.title" },
  { tab: "todos", labelId: "meeting.summary.todos" },
  { tab: "ask", labelId: "meeting.ask.title" },
  { tab: "speakers", labelId: "meeting.speaker.managerTitle" },
];

/** 纪要面板顶部标签栏（纪要 / 待办 / 追问 / 说话人）与关闭按钮。 */
export function MeetingSummaryTabs({
  tab,
  onTabChange,
  onClose,
  label,
}: {
  tab: MeetingPanelTab;
  onTabChange: (tab: MeetingPanelTab) => void;
  onClose: () => void;
  label: (id: string, values?: Record<string, string>) => string;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-border px-2 py-1.5">
      {SUMMARY_TABS.map((item) => (
        <button
          key={item.tab}
          type="button"
          onClick={() => onTabChange(item.tab)}
          aria-pressed={tab === item.tab}
          className={cn(
            "rounded-md px-2 py-1 text-ui-sm text-foreground-subtle hover:bg-hover",
            tab === item.tab && "bg-selected text-foreground",
          )}
        >
          {label(item.labelId)}
        </button>
      ))}
      <button
        type="button"
        className="ms-auto rounded-md p-1 text-foreground-subtle hover:bg-hover"
        aria-label={label("common.close")}
        onClick={onClose}
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
