/**
 * 生成类回包里 base64 载荷的**唯一解析处**（图像与视频共用）。
 *
 * 为什么单独成文件：图像与视频走的是同一套 OpenAI 兼容形状（`{ data: [{ b64_json }] }`），
 * 两个调用方各写一份解析，漂移形态就是"图像能出、视频说没数据"，而两边的代码看起来都对。
 * 这里只做形状判断，不做网络、不做落盘。
 */

export interface GeneratedPayload {
  /** 不含 `data:` 前缀的 base64。 */
  base64: string;
  mimeType: string;
}

/**
 * 解析 `{ data: [{ b64_json }] }`。
 *
 * 非数组、空串、非字符串条目一律**跳过**而不是抛异常：provider 常在 `data` 里混入
 * 与产物无关的条目（审核提示、usage 行），遇到一条就整体失败会让"出了一个可用产物"变成报错。
 */
export function parseBase64DataEntries(payload: unknown, mimeType: string): GeneratedPayload[] {
  const data = (payload as { data?: unknown } | null | undefined)?.data;
  if (!Array.isArray(data)) return [];
  const entries: GeneratedPayload[] = [];
  for (const entry of data) {
    const record = entry as { b64_json?: unknown } | null;
    const base64 = record?.b64_json;
    if (typeof base64 !== "string" || base64.length === 0) continue;
    entries.push({ base64, mimeType });
  }
  return entries;
}
