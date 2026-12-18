import type { MeetingDetail, MeetingSegment } from "./meeting.js";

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
  for (const segment of segments) {
    lines.push(`[${formatClock(segment.startMs)}][${segment.source === "local" ? "本机" : "远端"}] ${segment.text}`);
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

function segmentsToHtml(segments: readonly MeetingSegment[]): string {
  return segments
    .map(
      (segment) =>
        `<p class="segment"><span class="ts">${escapeHtml(formatClock(segment.startMs))}</span> <span class="src">${segment.source === "local" ? "本机" : "远端"}</span> ${escapeHtml(segment.text)}</p>`,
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
${segmentsToHtml(detail.segments)}
</body></html>`;
}
