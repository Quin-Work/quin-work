import { writeFile } from "node:fs/promises";
import { BrowserWindow, dialog } from "electron";
import {
  buildMeetingExportHtml,
  buildMeetingExportMarkdown,
  buildMeetingSrt,
  buildMeetingVtt,
  meetingExportFileName,
  type MeetingDetail,
} from "@quin/shared";

/**
 * 会议导出（P3 / 说话人方案 A）：Markdown / Word（HTML `.doc`）/ PDF（printToPDF）/ SRT / VTT。
 *
 * 内容由 shared 的纯函数生成；这里只负责系统保存对话框与写文件。
 * PDF 用一个隐藏窗口加载同一份 HTML 再打印，排版与 Word 导出一致。
 */
export type MeetingExportFormat = "markdown" | "docx" | "pdf" | "srt" | "vtt";

/** 每种导出格式对应的扩展名与保存对话框过滤器。 */
const EXPORT_FORMAT_META: Record<
  MeetingExportFormat,
  { extension: string; filterName: string }
> = {
  markdown: { extension: "md", filterName: "Markdown" },
  docx: { extension: "doc", filterName: "Word" },
  pdf: { extension: "pdf", filterName: "PDF" },
  srt: { extension: "srt", filterName: "SubRip 字幕" },
  vtt: { extension: "vtt", filterName: "WebVTT 字幕" },
};

export async function exportMeetingToFile(
  win: BrowserWindow,
  detail: MeetingDetail,
  format: MeetingExportFormat,
): Promise<{ saved: boolean; path?: string }> {
  const meta = EXPORT_FORMAT_META[format];
  const result = await dialog.showSaveDialog(win, {
    defaultPath: meetingExportFileName(detail, meta.extension),
    filters: [{ name: meta.filterName, extensions: [meta.extension] }],
  });
  if (result.canceled || !result.filePath) return { saved: false };

  if (format === "pdf") {
    const pdfWindow = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true, offscreen: true },
    });
    try {
      const html = buildMeetingExportHtml(detail);
      await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const buffer = await pdfWindow.webContents.printToPDF({});
      await writeFile(result.filePath, buffer);
    } finally {
      pdfWindow.destroy();
    }
  } else {
    const content =
      format === "markdown"
        ? buildMeetingExportMarkdown(detail)
        : format === "docx"
          ? buildMeetingExportHtml(detail)
          : format === "srt"
            ? buildMeetingSrt(detail)
            : buildMeetingVtt(detail);
    await writeFile(result.filePath, content, "utf8");
  }
  return { saved: true, path: result.filePath };
}
