/** 支持的分隔符：CSV 用逗号，TSV 用制表符。 */
export type CsvDelimiter = "," | "\t";

/** UTF-8 BOM：解析前剥离，避免首列表头带上隐藏字符。 */
const BOM = "﻿";

/**
 * 解析分隔文本为二维字符串数组。
 *
 * 设计目标是“保真”而不是“智能”：
 * - 所有字段一律返回原始字符串，不做数字、日期或公式推断；
 *   因此前导零、超长数字与 `=` 开头的文本都会原样保留。
 * - 支持双引号包裹的字段、`""` 转义、字段内换行与 CRLF；
 * - 连续分隔符与行尾分隔符会产生空字段；
 * - 忽略文件开头 BOM 与末尾的单个换行，避免多出一行空记录。
 */
export function parseDelimitedText(input: string, delimiter: CsvDelimiter): string[][] {
  const text = input.startsWith(BOM) ? input.slice(BOM.length) : input;
  if (text.length === 0) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let fieldStart = true;
  let inQuotes = false;
  let endedWithLineBreak = false;
  let index = 0;

  while (index < text.length) {
    const char = text.charAt(index);

    if (inQuotes) {
      if (char === '"') {
        if (text.charAt(index + 1) === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      // 引号内的 CRLF 属于字段内容，原样保留。
      if (char === "\r" && text.charAt(index + 1) === "\n") {
        field += "\r\n";
        index += 2;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }

    if (char === '"' && fieldStart) {
      inQuotes = true;
      fieldStart = false;
      index += 1;
      continue;
    }

    if (char === delimiter) {
      row.push(field);
      field = "";
      fieldStart = true;
      endedWithLineBreak = false;
      index += 1;
      continue;
    }

    if (char === "\r" || char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      fieldStart = true;
      endedWithLineBreak = true;
      index += char === "\r" && text.charAt(index + 1) === "\n" ? 2 : 1;
      continue;
    }

    field += char;
    fieldStart = false;
    endedWithLineBreak = false;
    index += 1;
  }

  // 文件以换行结尾时不再补一条空记录；否则收尾最后一个字段。
  if (!endedWithLineBreak) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

/** 判断解析结果是否只有空内容（用于展示“文件为空”提示）。 */
export function isEmptyCsvRows(rows: readonly (readonly string[])[]): boolean {
  return rows.every((row) => row.every((cell) => cell.length === 0));
}
