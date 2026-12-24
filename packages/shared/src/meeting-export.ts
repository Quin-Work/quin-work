import type { MeetingDetail, MeetingSegment } from "./meeting.js";
import {
  formatMeetingSegmentSpeaker,
  type MeetingSpeakerLabelOptions,
} from "./meeting-speakers.js";

/**
 * 会议导出（P3）：Markdown / Word（HTML `.doc`）/ PDF。
 *
 * 纯函数只负责**内容**：Markdown 与 HTML 都由这里生成，main 侧只做「弹保存框 + 写文件 /
 * printToPDF」。Word 采用 HTML `.doc`（Word 可直接打开）而不是生成 docx 二进制：
 * 不为一次导出引入 zip/OOXML 依赖，内容与排版足够。
 */

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000));
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

function formatDateTime(epochMs: number): string {
  const date = new Date(epochMs);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 导出文件名：标题去掉文件系统非法字符。 */
export function meetingExportFileName(detail: MeetingDetail, extension: string): string {
  const safe = detail.meeting.title.replace(/[\\/:*?"<>|]+/gu, "_").trim() || "meeting";
  const date = new Date(detail.meeting.startedAtMs);
  return `${safe}-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}.${extension}`;
}

/** 导出用说话人标签选项：姓名模式，匿名只看会议级开关。 */
function speakerOptionsOf(detail: MeetingDetail): MeetingSpeakerLabelOptions {
  return {
    speakers: detail.speakers,
    displayMode: "name",
    anonymous: detail.meeting.speakerAnonymous === true,
  };
}

/** SRT 时间戳：`HH:MM:SS,mmm`（负数按 0 处理）。 */
export function formatSrtClock(ms: number): string {
  const totalMs = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(totalMs / 1_000);
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const millis = totalMs % 1_000;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${String(millis).padStart(3, "0")}`;
}

/** 生成一条字幕 cue 的公共行（时间戳分隔符由格式决定）。 */
function buildCueBlock(
  segment: MeetingSegment,
  options: MeetingSpeakerLabelOptions,
  index: number,
  separator: "," | ".",
): string {
  const start = formatSrtClock(segment.startMs).replace(",", separator);
  const end = formatSrtClock(segment.endMs).replace(",", separator);
  return [
    String(index + 1),
    `${start} --> ${end}`,
    `[${formatMeetingSegmentSpeaker(segment, options)}] ${segment.text}`,
  ].join("\n");
}

/** SRT 字幕：`序号\nHH:MM:SS,mmm --> HH:MM:SS,mmm\n[标签] 文本`，块间空行。 */
export function buildMeetingSrt(detail: MeetingDetail): string {
  const options = speakerOptionsOf(detail);
  return detail.segments
    .map((segment, index) => buildCueBlock(segment, options, index, ","))
    .join("\n\n");
}

/** WebVTT 字幕：首行 `WEBVTT`，空行后与 SRT 相同的 cue（时间用点号毫秒）。 */
export function buildMeetingVtt(detail: MeetingDetail): string {
  const options = speakerOptionsOf(detail);
  const cues = detail.segments
    .map((segment, index) => buildCueBlock(segment, options, index, "."))
    .join("\n\n");
  return cues.length > 0 ? `WEBVTT\n\n${cues}` : "WEBVTT\n";
}

export function buildMeetingExportMarkdown(detail: MeetingDetail): string {
  const { meeting, segments, summary, todos } = detail;
  const lines: string[] = [`# ${meeting.title}`, ""];
  lines.push(`- 时间：${formatDateTime(meeting.startedAtMs)}`);
  lines.push(`- 时长：${formatClock(meeting.durationMs)}`);
  if (meeting.sourceApp) lines.push(`- 来源应用：${meeting.sourceApp}`);
  lines.push("");
  if (summary) {
    lines.push(summary.content.trim(), "");
  } else {
    lines.push("> 还没有生成纪要。", "");
  }
  if (todos.length > 0) {
    lines.push("## 待办", "");
    for (const todo of todos) {
      const marks = [`[${todo.done ? "x" : " "}]`].join("");
      const meta = [
        todo.owner ? `负责人：${todo.owner}` : "",
        todo.due ? `截止：${todo.due}` : "",
      ]
        .filter(Boolean)
        .join("；");
      lines.push(
        `- ${marks} ${todo.text}${meta.length > 0 ? `（${meta}）` : ""}`,
      );
    }
    lines.push("");
  }
  lines.push("## 字幕", "");
  const options = speakerOptionsOf(detail);
  for (const segment of segments) {
    lines.push(
      `[${formatClock(segment.startMs)}][${formatMeetingSegmentSpeaker(segment, options)}] ${segment.text}`,
    );
  }
  return lines.join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;");
}

function segmentsToHtml(
  segments: readonly MeetingSegment[],
  options: MeetingSpeakerLabelOptions,
): string {
  return segments
    .map(
      (segment) =>
        `<p class="segment"><span class="ts">${escapeHtml(formatClock(segment.startMs))}</span> <span class="src">${escapeHtml(formatMeetingSegmentSpeaker(segment, options))}</span> ${escapeHtml(segment.text)}</p>`,
    )
    .join("\n");
}

/** Word 可打开的完整 HTML（`.doc`）。 */
export function buildMeetingExportHtml(detail: MeetingDetail): string {
  const { meeting, summary, todos } = detail;
  const summaryHtml = summary
    ? `<pre class="summary">${escapeHtml(summary.content)}</pre>`
    : "<p>还没有生成纪要。</p>";
  const todosHtml =
    todos.length === 0
      ? ""
      : `<h2>待办</h2><ul>${todos
          .map(
            (todo) =>
              `<li>${todo.done ? "[x]" : "[ ]"} ${escapeHtml(todo.text)}${
                todo.owner || todo.due
                  ? `（${escapeHtml([todo.owner ? `负责人：${todo.owner}` : "", todo.due ? `截止：${todo.due}` : ""].filter(Boolean).join("；"))}）`
                  : ""
              }</li>`,
          )
          .join("")}</ul>`;
  return `<!doctype html>
<html><head><meta charset="utf-8">
<title>${escapeHtml(meeting.title)}</title>
<style>
body{font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;line-height:1.7;color:#222;max-width:760px;margin:32px auto;padding:0 16px}
h1{font-size:24px;margin:0 0 12px}h2{font-size:18px;margin:24px 0 8px}
.meta{color:#666;font-size:13px}.summary{white-space:pre-wrap;font-family:inherit;background:#f6f6f6;padding:12px;border-radius:6px}
.segment{margin:4px 0}.ts{color:#888;font-variant-numeric:tabular-nums}.src{color:#555;font-size:12px}
</style></head><body>
<h1>${escapeHtml(meeting.title)}</h1>
<p class="meta">时间：${escapeHtml(formatDateTime(meeting.startedAtMs))} ｜ 时长：${escapeHtml(formatClock(meeting.durationMs))}${meeting.sourceApp ? ` ｜ 来源应用：${escapeHtml(meeting.sourceApp)}` : ""}</p>
<h2>纪要</h2>
${summaryHtml}
${todosHtml}
<h2>字幕</h2>
${segmentsToHtml(detail.segments, speakerOptionsOf(detail))}
</body></html>`;
}
