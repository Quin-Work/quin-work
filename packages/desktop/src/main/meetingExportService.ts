import { writeFile } from "node:fs/promises";
import { BrowserWindow, dialog } from "electron";
import {
  buildMeetingExportHtml,
  buildMeetingExportMarkdown,
  meetingExportFileName,
  type MeetingDetail,
} from "@quin/shared";

/**
 * 会议导出（P3）：Markdown / Word（HTML `.doc`）/ PDF（printToPDF）。
 *
 * 内容由 shared 的纯函数生成；这里只负责系统保存对话框与写文件。
 * PDF 用一个隐藏窗口加载同一份 HTML 再打印，排版与 Word 导出一致。
 */
export type MeetingExportFormat = "markdown" | "docx" | "pdf";

export async function exportMeetingToFile(
  win: BrowserWindow,
  detail: MeetingDetail,
  format: MeetingExportFormat,
): Promise<{ saved: boolean; path?: string }> {
  const extension = format === "markdown" ? "md" : format === "docx" ? "doc" : "pdf";
  const result = await dialog.showSaveDialog(win, {
    defaultPath: meetingExportFileName(detail, extension),
    filters:
      format === "markdown"
        ? [{ name: "Markdown", extensions: ["md"] }]
        : format === "docx"
          ? [{ name: "Word", extensions: ["doc"] }]
          : [{ name: "PDF", extensions: ["pdf"] }],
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
      format === "markdown" ? buildMeetingExportMarkdown(detail) : buildMeetingExportHtml(detail);
    await writeFile(result.filePath, content, "utf8");
  }
  return { saved: true, path: result.filePath };
}
