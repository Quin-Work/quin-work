import { Circle, Download, Pause, Play, Square } from "lucide-react";
import type { MeetingRecord } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { cn } from "@/components/lib/utils.js";
import { formatMeetingClock } from "./meetingFormat.js";

export type MeetingPanelTab = "summary" | "todos" | "ask";

/** 会议详情顶栏：标题 / 状态 / 时长 / 录制控制 / 面板开关 / 导出。 */
export function MeetingDetailHeader({
  meeting,
  displayDurationMs,
  isLive,
  panelTab,
  onPanelTabChange,
  onPause,
  onResume,
  onEnd,
  onExport,
  exportAvailable,
  label,
}: {
  meeting: MeetingRecord;
  displayDurationMs: number;
  isLive: boolean;
  panelTab: MeetingPanelTab | null;
  onPanelTabChange: (tab: MeetingPanelTab | null) => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onExport: (format: "markdown" | "docx" | "pdf") => void;
  exportAvailable: boolean;
  label: (id: string, values?: Record<string, string>) => string;
}) {
  const recordingActive = meeting.status === "recording" || meeting.status === "paused";
  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
      <span className="min-w-0 flex-1 truncate text-ui-lg font-medium text-foreground">
        {meeting.title}
      </span>
      <span className="flex items-center gap-1.5 text-ui-sm text-foreground-subtle">
        <Circle
          className={cn(
            "size-2",
            meeting.status === "recording"
              ? "fill-destructive text-destructive"
              : "fill-foreground-subtlest text-foreground-subtlest",
          )}
          aria-hidden="true"
        />
        {label(`meeting.status.${meeting.status}`)}
      </span>
      <span className="tabular-nums text-ui-sm text-foreground-subtle">
        {formatMeetingClock(displayDurationMs)}
      </span>
      {isLive && recordingActive ? (
        <>
          {meeting.status === "recording" ? (
            <Button type="button" size="sm" variant="outline" onClick={onPause}>
              <Pause data-icon="inline-start" className="size-3.5" />
              {label("meeting.pause")}
            </Button>
          ) : (
            <Button type="button" size="sm" variant="outline" onClick={onResume}>
              <Play data-icon="inline-start" className="size-3.5" />
              {label("meeting.resume")}
            </Button>
          )}
          <Button type="button" size="sm" variant="destructive" onClick={onEnd}>
            <Square data-icon="inline-start" className="size-3.5" />
            {label("meeting.end")}
          </Button>
        </>
      ) : null}
      <span className="flex items-center gap-1">
        {(["summary", "todos", "ask"] as const).map((tab) => (
          <Button
            key={tab}
            type="button"
            size="sm"
            variant={panelTab === tab ? "secondary" : "ghost"}
            aria-pressed={panelTab === tab}
            onClick={() => onPanelTabChange(panelTab === tab ? null : tab)}
          >
            {label(
              tab === "summary"
                ? "meeting.summary.title"
                : tab === "todos"
                  ? "meeting.summary.todos"
                  : "meeting.ask.title",
            )}
          </Button>
        ))}
      </span>
      {exportAvailable ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" size="sm" variant="ghost" data-testid="meeting-export">
              <Download data-icon="inline-start" className="size-3.5" />
              {label("meeting.export")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(["markdown", "docx", "pdf"] as const).map((format) => (
              <DropdownMenuItem key={format} onSelect={() => onExport(format)}>
                {label(`meeting.export.${format}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </header>
  );
}
