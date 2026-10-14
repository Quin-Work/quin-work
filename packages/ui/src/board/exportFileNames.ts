/**
 * 导出的文件名规则（FR-20.26）：清单与图片各一条，命名规则与旧引擎**完全一致**——
 * 两套引擎导出的文件放进同一个目录时，名字不该因为"哪套引擎导的"而不同。
 *
 * 从 `app-shell/canvas/` 搬过来：那两个文件整个随旧引擎删掉了，但这两条规则是画板在用的。
 */

/** 跨平台文件名禁止出现的字符（Windows 最严，反斜杠也在内）。 */
const ILLEGAL_FILE_NAME_CHARACTERS = new Set([...'<>:"/|?*', String.fromCharCode(92)]);

/**
 * 把画布名清成安全文件名：去掉禁止字符与控制字符、截断到 60、
 * 再去掉首尾的点（Windows 上以点结尾的名字会被截掉）。
 */
function safeFileStem(canvasName: string): string {
  const trimmed = canvasName.trim() || "canvas";
  const safe = Array.from(trimmed)
    .map((character) =>
      ILLEGAL_FILE_NAME_CHARACTERS.has(character) || character.charCodeAt(0) < 32
        ? "-"
        : character,
    )
    .slice(0, 60)
    .join("")
    .replace(/^\.+|\.+$/gu, "");
  return safe === "" ? "canvas" : safe;
}

/** 节点清单的文件名：`<画布名>-<日期>.md`。 */
export function boardNodeListFileName(canvasName: string, date: Date): string {
  return `${safeFileStem(canvasName)}-${date.toISOString().slice(0, 10)}.md`;
}

/** 导出图片的文件名：`<画布名>-<日期>.png` / `.svg`。 */
export function boardImageFileName(
  canvasName: string,
  format: "png" | "svg",
  date: Date,
): string {
  return `${safeFileStem(canvasName)}-${date.toISOString().slice(0, 10)}.${format}`;
}
