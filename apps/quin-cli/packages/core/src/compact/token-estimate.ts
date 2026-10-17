// apps/quin-cli/packages/core/src/compact/token-estimate.ts

// Kimi Code 口径的本地 token 估算：ASCII 4 字符 ≈ 1 token，
// 非 ASCII（中文/全角/emoji 等）1 字符 ≈ 1 token。
// 复刻动机：旧口径"总字符数 ÷ 3"在中文会话中低估约 3 倍，导致自动压缩触发偏晚。
export function estimateTokensByScript(text: string): number {
  let ascii = 0;
  let nonAscii = 0;
  for (const ch of text) {
    const codePoint = ch.codePointAt(0) ?? 0;
    if (codePoint <= 127) ascii += 1;
    else nonAscii += 1;
  }
  return Math.ceil(ascii / 4) + nonAscii;
}
