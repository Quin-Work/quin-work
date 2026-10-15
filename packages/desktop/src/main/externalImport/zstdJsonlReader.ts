/**
 * DeepSeek Harness 的会话是 `.jsonl.zstd`，而且是**多帧** zstd：
 * 会话头一个 frame，之后每次追加再写一个 frame。
 *
 * Node 24 / Electron 41 的 `zlib.zstdDecompressSync` 只解第一帧就返回，
 * `createZstdDecompress()` 流同样在首个 frame 结束处收尾——直接用它只能拿到会话头，
 * 正文会静默消失。这里按 zstd 的 frame 魔数切分后逐帧解压：
 * 压缩数据里偶然出现魔数的切片解压会抛错，跳过即可，不会伪造出内容。
 */
import { zstdDecompressSync } from "node:zlib";
import { readFile } from "node:fs/promises";

const ZSTD_FRAME_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);

export function decompressZstdFrames(buffer: Buffer): string {
  let output = "";
  let searchFrom = 0;

  for (;;) {
    const frameStart = buffer.indexOf(ZSTD_FRAME_MAGIC, searchFrom);
    if (frameStart < 0) {
      break;
    }
    try {
      output += zstdDecompressSync(buffer.subarray(frameStart)).toString("utf8");
    } catch {
      // 不是真正的 frame 起点（压缩数据里的巧合字节），继续往后找。
    }
    searchFrom = frameStart + ZSTD_FRAME_MAGIC.length;
  }

  return output;
}

export async function readZstdTextFile(filePath: string): Promise<string> {
  try {
    return decompressZstdFrames(await readFile(filePath));
  } catch {
    return "";
  }
}

export function parseJsonLinesFromText(raw: string): Array<Record<string, unknown>> {
  const records: Array<Record<string, unknown>> = [];
  for (const line of raw.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        records.push(parsed as Record<string, unknown>);
      }
    } catch {
      // 尾部半行是追加写的常态。
    }
  }
  return records;
}

export async function readZstdJsonLines(filePath: string): Promise<Array<Record<string, unknown>>> {
  return parseJsonLinesFromText(await readZstdTextFile(filePath));
}
