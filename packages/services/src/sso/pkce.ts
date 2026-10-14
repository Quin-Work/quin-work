/**
 * PKCE（RFC 7636）——授权码流程里唯一能挡住「授权码被截获后直接换令牌」的机制。
 *
 * 为什么强制 S256：`plain` 方式把 verifier 明文放进授权请求，任何能看到授权请求的一方
 * （同机恶意应用、日志、代理）都能拿它去换令牌，PKCE 的意义就没了。这里只生成 S256，
 * 并且在发现文档校验里拒绝不支持 S256 的 IdP（见 `oidcConfig.ts`）。
 */

import { createHash, randomBytes } from "node:crypto";

/** RFC 7636 §4.1：verifier 长度 43–128 个 unreserved 字符。 */
export const PKCE_MIN_VERIFIER_LENGTH = 43;
export const PKCE_MAX_VERIFIER_LENGTH = 128;

const UNRESERVED_PATTERN = /^[A-Za-z0-9\-._~]+$/u;

/** 32 字节随机 → base64url 43 字符，正好落在下限上，也是 RFC 建议的熵量级。 */
const VERIFIER_BYTES = 32;

export function encodeBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

export function createCodeVerifier(): string {
  return encodeBase64Url(randomBytes(VERIFIER_BYTES));
}

/** 自己生成的 verifier 也会被校验一次：长度写错这类 bug 应该在本地暴露，而不是让 IdP 回 400。 */
export function isAcceptableCodeVerifier(verifier: string): boolean {
  return (
    verifier.length >= PKCE_MIN_VERIFIER_LENGTH &&
    verifier.length <= PKCE_MAX_VERIFIER_LENGTH &&
    UNRESERVED_PATTERN.test(verifier)
  );
}

/** `code_challenge = BASE64URL(SHA256(ASCII(verifier)))`（RFC 7636 §4.2）。 */
export function computeCodeChallenge(verifier: string): string {
  return encodeBase64Url(createHash("sha256").update(verifier, "ascii").digest());
}
