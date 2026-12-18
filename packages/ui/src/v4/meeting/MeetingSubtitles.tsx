import type { RefObject } from "react";
import type { MeetingSegment } from "@quin/shared";
import { cn } from "@/components/lib/utils.js";
import { formatMeetingTimestamp } from "./meetingFormat.js";

/** 来源（说话人）配色：本机 / 远端各一色，圆点与「人名」同色。 */
const SOURCE_STYLES = {
  local: { dot: "bg-primary", text: "text-primary" },
  remote: { dot: "bg-warning", text: "text-warning" },
} as const;

/**
 * 会议字幕时间轴：
 * `00:00` 在左侧 → 中间一列是「彩色圆点 + 竖向连接线」→ 右侧第一行是来源（人名），
 * 其下是正文。每个来源（本机/远端）有独立颜色，圆点与文字一致。
 */
export function MeetingSubtitles({
  segments,
  recordingActive,
  label,
  scrollRef,
}: {
  segments: readonly MeetingSegment[];
  recordingActive: boolean;
  label: (id: string, values?: Record<string, string>) => string;
  scrollRef: RefObject<HTMLDivElement | null>;
}) {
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
            const style = SOURCE_STYLES[segment.source];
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
                    className={cn("mt-[6px] size-2 shrink-0 rounded-full", style.dot)}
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
                  <span className={cn("block text-ui-sm leading-5", style.text)}>
                    {label(`meeting.source.${segment.source}`)}
                  </span>
                  <p className="m-0 whitespace-pre-wrap text-ui-base/relaxed leading-relaxed text-foreground">
                    {segment.text}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
