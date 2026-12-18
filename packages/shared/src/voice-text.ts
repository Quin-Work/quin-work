import { VOICE_T2S_TABLE } from "./voice-t2s-table.js";

let lookup: Map<string, string> | undefined;

function table(): Map<string, string> {
  if (!lookup) {
    const built = new Map<string, string>();
    for (let index = 0; index + 1 < VOICE_T2S_TABLE.length; index += 2) {
      built.set(VOICE_T2S_TABLE[index] ?? "", VOICE_T2S_TABLE[index + 1] ?? "");
    }
    lookup = built;
  }
  return lookup;
}

/**
 * 繁 → 简（字符级）。
 *
 * Whisper 的中文输出经常是繁体（训练分布决定），而 SenseVoice 输出简体；
 * 统一在本地识别出口转一次，下游（输入框、会议字幕、纪要）不必各自处理。
 * 表来自 huiyi 的 `Resources/t2s.txt`（Apache-2.0），逐字符映射，不做词组替换。
 */
export function toSimplifiedChinese(text: string): string {
  if (!text) return text;
  const map = table();
  const chars = [...text];
  let changed = false;
  for (let index = 0; index < chars.length; index += 1) {
    const simplified = map.get(chars[index] ?? "");
    if (simplified !== undefined) {
      chars[index] = simplified;
      changed = true;
    }
  }
  return changed ? chars.join("") : text;
}
