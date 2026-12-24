import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Circle, Download, Pause, Play, Square } from "lucide-react";
import type { MeetingRecord } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { Input } from "@/components/ui/input.js";
import { cn } from "@/components/lib/utils.js";
import { formatMeetingClock } from "./meetingFormat.js";

export type MeetingPanelTab = "summary" | "todos" | "ask" | "speakers";

/** 面板工具条按钮顺序与文案（说话人管理为第 4 个，排在既有三个之后）。 */
const PANEL_TAB_LABEL_KEYS: readonly { tab: MeetingPanelTab; labelKey: string }[] = [
  { tab: "summary", labelKey: "meeting.summary.title" },
  { tab: "todos", labelKey: "meeting.summary.todos" },
  { tab: "ask", labelKey: "meeting.ask.title" },
  { tab: "speakers", labelKey: "meeting.speaker.managerTitle" },
];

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
  onRenameTitle,
}: {
  meeting: MeetingRecord;
  displayDurationMs: number;
  isLive: boolean;
  panelTab: MeetingPanelTab | null;
  onPanelTabChange: (tab: MeetingPanelTab | null) => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onExport: (format: "markdown" | "docx" | "pdf" | "srt" | "vtt") => void;
  exportAvailable: boolean;
  label: (id: string, values?: Record<string, string>) => string;
  /** 标题改名提交回调；未传时标题不可编辑。 */
  onRenameTitle?: (title: string) => void;
}) {
  const recordingActive = meeting.status === "recording" || meeting.status === "paused";
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(meeting.title);
  /** 本次编辑已提交/取消的标记：防止 Enter 提交后紧接的 blur 重复回调 onRenameTitle。 */
  const titleSettledRef = useRef(false);

  // 切换会议（或标题被外部更新）时复位编辑态与草稿，避免旧草稿落到别的会议上。
  useEffect(() => {
    setEditingTitle(false);
    setTitleDraft(meeting.title);
  }, [meeting.id, meeting.title]);

  /** 进入标题编辑：草稿重置为当前标题。 */
  const startTitleEditing = (): void => {
    if (!onRenameTitle) return;
    titleSettledRef.current = false;
    setTitleDraft(meeting.title);
    setEditingTitle(true);
  };
  /** 提交标题：trim 后非空且确有变化才回调；空白不保存并复位。 */
  const commitTitle = (): void => {
    // 同一次编辑只提交一次：Enter 提交后若再收到 blur 直接忽略。
    if (titleSettledRef.current) return;
    titleSettledRef.current = true;
    const next = titleDraft.trim();
    setEditingTitle(false);
    if (next.length === 0) {
      setTitleDraft(meeting.title);
      return;
    }
    if (next !== meeting.title) onRenameTitle?.(next);
  };
  /** 取消编辑：恢复原标题，不回调。 */
  const cancelTitleEditing = (): void => {
    titleSettledRef.current = true;
    setEditingTitle(false);
    setTitleDraft(meeting.title);
  };

  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
      {editingTitle && onRenameTitle ? (
        <Input
          size="sm"
          autoFocus
          className="min-w-0 flex-1"
          aria-label={label("meeting.action.rename")}
          value={titleDraft}
          onChange={(event) => setTitleDraft(event.target.value)}
          onBlur={commitTitle}
          onKeyDown={(event) => {
            // IME 组合态（中文输入选词）下按 Enter 不提交。
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === "Enter") {
              event.preventDefault();
              commitTitle();
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancelTitleEditing();
            }
          }}
        />
      ) : (
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-ui-lg font-medium text-foreground",
            onRenameTitle && "cursor-text",
          )}
          {...(onRenameTitle
            ? {
                role: "button",
                tabIndex: 0,
                "aria-label": label("meeting.action.rename"),
                onClick: startTitleEditing,
                onKeyDown: (event: KeyboardEvent<HTMLSpanElement>) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    startTitleEditing();
                  }
                },
              }
            : {})}
        >
          {meeting.title}
        </span>
      )}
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
        {PANEL_TAB_LABEL_KEYS.map(({ tab, labelKey }) => (
          <Button
            key={tab}
            type="button"
            size="sm"
            variant={panelTab === tab ? "secondary" : "ghost"}
            aria-pressed={panelTab === tab}
            onClick={() => onPanelTabChange(panelTab === tab ? null : tab)}
          >
            {label(labelKey)}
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
            {(["markdown", "docx", "pdf", "srt", "vtt"] as const).map((format) => (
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
