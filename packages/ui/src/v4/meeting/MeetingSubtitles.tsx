import { useCallback, useRef, useState, type ReactNode, type RefObject } from "react";
import type { MeetingSegment, MeetingSpeaker, MeetingSpeakerDisplayMode } from "@quin/shared";
import {
  formatMeetingSpeakerName,
  resolveSpeakerRoot,
  speakerNumberFromId,
} from "@quin/shared";
import { cn } from "@/components/lib/utils.js";
import { Button } from "@/components/ui/button.js";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.js";
import { Textarea } from "@/components/ui/textarea.js";
import { MeetingSpeakerLabelMenu } from "./MeetingSpeakerLabelMenu.js";
import { formatMeetingTimestamp } from "./meetingFormat.js";
import { speakerInitial, speakerToneOf } from "./meetingSpeakerPalette.js";

/** 来源（说话人）配色：本机 / 远端各一色，圆点与「人名」同色。 */
const SOURCE_STYLES = {
  local: { dot: "bg-primary", text: "text-primary" },
  remote: { dot: "bg-warning", text: "text-warning" },
} as const;

export interface MeetingSubtitlesProps {
  segments: readonly MeetingSegment[];
  recordingActive: boolean;
  label: (id: string, values?: Record<string, string>) => string;
  scrollRef: RefObject<HTMLDivElement | null>;
  /** 说话人注册表（旧数据可为空）。 */
  speakers?: readonly MeetingSpeaker[];
  displayMode?: MeetingSpeakerDisplayMode;
  /** 本场匿名：忽略姓名，只按「发言人 N」显示。 */
  anonymous?: boolean;
  onAssignSegment?: (segmentId: string, speakerId: string | null) => void;
  onRenameSpeaker?: (speakerId: string, name: string) => void;
  onMergeSpeaker?: (fromSpeakerId: string, intoSpeakerId: string) => void;
  onRejectGuess?: (speakerId: string) => void;
  onEditSegment?: (segmentId: string, text: string) => void;
  onRemoveSegment?: (segmentId: string) => void;
}

/**
 * 会议字幕时间轴：
 * `00:00` 在左侧 → 中间一列是「彩色圆点 + 竖向连接线」→ 右侧第一行是来源（说话人），
 * 其下是正文。本机/远端无说话人沿用来源两色；已识别的远端说话人按编号取固定配色，
 * 标签是可点击的 `<button>`，展开说话人菜单（改名/合并/改派/否决猜名/编辑/删除）。
 */
export function MeetingSubtitles({
  segments,
  recordingActive,
  label,
  scrollRef,
  speakers,
  displayMode = "name",
  anonymous = false,
  onAssignSegment,
  onRenameSpeaker,
  onMergeSpeaker,
  onRejectGuess,
  onEditSegment,
  onRemoveSegment,
}: MeetingSubtitlesProps) {
  const speakerList = speakers ?? [];
  /** 当前展开标签菜单的片段 id（同一时刻只开一个 Popover）。 */
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  /** 正在行内编辑的片段 id 与草稿文本。 */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  /** 防止 Enter 保存与随即触发的 blur 重复提交。 */
  const editFinishedRef = useRef(false);

  const startEdit = useCallback((segment: MeetingSegment) => {
    editFinishedRef.current = false;
    setOpenMenuId(null);
    setEditingId(segment.id);
    setEditDraft(segment.text);
  }, []);

  const finishEdit = useCallback(
    (segmentId: string, save: boolean) => {
      if (editFinishedRef.current) return;
      editFinishedRef.current = true;
      setEditingId(null);
      if (save) onEditSegment?.(segmentId, editDraft);
    },
    [editDraft, onEditSegment],
  );

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
      {segments.length === 0 ? (
        <p className="py-8 text-center text-ui-base text-foreground-subtle">
          {recordingActive
            ? label("meeting.detail.waitingSegments")
            : label("meeting.detail.noSegments")}
        </p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {segments.map((segment, index) => {
            const speakerId =
              segment.source === "remote" && segment.speaker ? segment.speaker : undefined;
            const rootId = speakerId ? resolveSpeakerRoot(speakerList, speakerId) : undefined;
            const rootNumber = rootId
              ? (speakerList.find((entry) => entry.speakerId === rootId)?.number ??
                speakerNumberFromId(rootId))
              : undefined;
            const tone = speakerId ? speakerToneOf(rootNumber) : null;
            const style = SOURCE_STYLES[segment.source];
            const dotClass = tone ? tone.dot : style.dot;

            let header: ReactNode;
            if (speakerId && rootId && tone) {
              const displayName = formatMeetingSpeakerName(
                speakerList,
                speakerId,
                displayMode,
                anonymous,
              );
              const menuOpen = openMenuId === segment.id;
              header = (
                <Popover
                  open={menuOpen}
                  onOpenChange={(open) => {
                    setOpenMenuId((current) =>
                      open ? segment.id : current === segment.id ? null : current,
                    );
                  }}
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        "inline-flex max-w-full items-center gap-1 rounded-sm text-start text-ui-sm leading-5 transition-colors outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/30",
                        tone.text,
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] leading-none font-medium",
                          tone.dot,
                          tone.onDot,
                        )}
                      >
                        {speakerInitial(displayName)}
                      </span>
                      <span className="min-w-0 truncate">
                        {label("meeting.speaker.remoteLabel", { name: displayName })}
                      </span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-64 gap-2.5 p-2.5">
                    <MeetingSpeakerLabelMenu
                      segmentId={segment.id}
                      speakerId={rootId}
                      speakers={speakerList}
                      label={label}
                      displayMode={displayMode}
                      anonymous={anonymous}
                      onRenameSpeaker={onRenameSpeaker}
                      onMergeSpeaker={onMergeSpeaker}
                      onAssignSegment={onAssignSegment}
                      onRejectGuess={onRejectGuess}
                      onRequestEdit={onEditSegment ? () => startEdit(segment) : undefined}
                      onRemoveSegment={
                        onRemoveSegment
                          ? (segmentId) => {
                              setOpenMenuId(null);
                              onRemoveSegment(segmentId);
                            }
                          : undefined
                      }
                    />
                  </PopoverContent>
                </Popover>
              );
            } else {
              header = (
                <span className={cn("block text-ui-sm leading-5", style.text)}>
                  {label(`meeting.source.${segment.source}`)}
                </span>
              );
            }

            const editing = editingId === segment.id;
            return (
              <li
                key={segment.id}
                data-start-ms={segment.startMs}
                className="grid grid-cols-[44px_16px_minmax(0,1fr)] items-start gap-x-2"
              >
                <span className="pt-px text-end text-ui-xs leading-5 tabular-nums text-foreground-subtlest">
                  {formatMeetingTimestamp(segment.startMs)}
                </span>
                <span className="relative flex justify-center self-stretch">
                  <span
                    className={cn("mt-[6px] size-2 shrink-0 rounded-full", dotClass)}
                    aria-hidden="true"
                  />
                  {index < segments.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-[15px] -bottom-3 w-px bg-border"
                    />
                  ) : null}
                </span>
                <div className="min-w-0">
                  {header}
                  {editing ? (
                    <div className="mt-1 flex flex-col gap-1">
                      <Textarea
                        aria-label={label("meeting.segment.edit")}
                        value={editDraft}
                        autoFocus
                        onChange={(event) => setEditDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            event.preventDefault();
                            finishEdit(segment.id, false);
                            return;
                          }
                          if (event.key === "Enter" && !event.shiftKey) {
                            // 输入法组合中的回车用于上屏，不保存；keyCode 229 兜底部分 IME 在 compositionend 后仍派发 229。
                            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                            event.preventDefault();
                            finishEdit(segment.id, true);
                          }
                        }}
                        onBlur={() => finishEdit(segment.id, true)}
                      />
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => finishEdit(segment.id, true)}
                        >
                          {label("meeting.segment.save")}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => finishEdit(segment.id, false)}
                        >
                          {label("meeting.segment.cancel")}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="m-0 whitespace-pre-wrap text-ui-base/relaxed leading-relaxed text-foreground">
                      {segment.text}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
