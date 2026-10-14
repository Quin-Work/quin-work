/**
 * 收完一个可读流的全部内容（按 UTF-8 解码）。
 *
 * 用于"跑完再取输出"的场景（例如 `WindowsLowIntegritySandbox.run`）；需要边跑边处理输出时不要用它。
 * 错误按原样向调用方冒泡，不在这里吞掉——流上的错误多半意味着底层句柄出了问题。
 */

import type { Readable } from "node:stream";

export function collectReadable(stream: Readable): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    stream.on("error", reject);
  });
}
