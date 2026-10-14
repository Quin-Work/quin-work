// 桌面侧的凭据密钥（PRD-Luan-Work.md FR-6.13）
// ============================================================
// 桌面（main）持有用户真正在用的凭据：模型 API key。它们的加密密钥过去同样来自
// `luan-credential-fallback:<平台>:<home>:<用户名>`——**能读到文件的人也能算出密钥**。
//
// Electron 自带 `safeStorage`：Windows 走 DPAPI、macOS 走 Keychain、Linux 走 libsecret/ kwallet。
// 它不提供"存一个字符串"的接口，只提供"用一个只有本机本用户能解的密钥加密/解密字符串"，
// 所以这里的做法是：**生成 32 字节随机密钥 → safeStorage 加密 → 落盘**；
// 之后从盘上读回来解密、交给凭据加密器使用。文件被拷走没用（DPAPI/Keychain 绑用户与机器）。
//
// 三条纪律：
// 1. **可用性优先如实**：`safeStorage.isEncryptionAvailable()` 为 false（Linux 上没装
//    keyring 后端是常见情况）时返回 `undefined`，让调用方走既有的回退路径并**告知用户**；
// 2. **不覆盖显式配置**：环境变量已有 `LUAN_CREDENTIAL_SECRET` 时直接尊重它；
// 3. **失败不致命**：读/写/解密任一环节失败都退回 `undefined`——凭据读不出来比"密钥弱"更糟。

import { randomBytes } from "node:crypto";

/** safeStorage 的最小面（测试注入用假实现，不把 Electron 拖进单测）。 */
export interface SafeStorageLike {
  decryptString(encrypted: Buffer): string;
  encryptString(plainText: string): Buffer;
  isEncryptionAvailable(): boolean;
}

/** 只需要读写一个文件，同样可注入。 */
export interface SecretFileIo {
  read(path: string): Buffer | undefined;
  write(path: string, data: Buffer): void;
}

export interface DesktopCredentialSecretOptions {
  env?: NodeJS.ProcessEnv | undefined;
  fileIo: SecretFileIo;
  /** `<userData>/secrets/credential-key.bin` 之类的固定路径。 */
  keyFilePath: string;
  safeStorage: SafeStorageLike | undefined;
}

export interface DesktopCredentialSecretResult {
  /** 交给 `LUAN_CREDENTIAL_SECRET` 的值；`undefined` = 用不了 safeStorage，走回退。 */
  readonly secret: string | undefined;
  readonly source: "env" | "safe-storage" | "unavailable";
}

/**
 * 解析桌面凭据密钥。纯逻辑 + 注入的文件/ safeStorage，便于单测覆盖三条路径与失败场景。
 *
 * 首次运行会**生成并落盘**；之后每次读回同一个值（否则旧密文解不开）。
 */
export function resolveDesktopCredentialSecret(
  options: DesktopCredentialSecretOptions,
): DesktopCredentialSecretResult {
  const configured = options.env?.["LUAN_CREDENTIAL_SECRET"]?.trim();
  if (configured) return { secret: configured, source: "env" };

  const storage = options.safeStorage;
  if (!storage || !storage.isEncryptionAvailable()) {
    return { secret: undefined, source: "unavailable" };
  }

  try {
    const existing = options.fileIo.read(options.keyFilePath);
    if (existing && existing.length > 0) {
      const decrypted = storage.decryptString(existing).trim();
      if (decrypted.length > 0) return { secret: decrypted, source: "safe-storage" };
      // 解出来是空：当作没有，走下面的重新生成（比让整条凭据链路解不开要好）。
    }
  } catch {
    // 文件损坏 / 换了用户或机器（DPAPI 会解不开）：视为没有，重新生成。
    // 代价是旧密文读不出来——但那本来就已经读不出来了（密钥不可恢复）。
  }

  try {
    const generated = randomBytes(32).toString("base64url");
    options.fileIo.write(options.keyFilePath, storage.encryptString(generated));
    return { secret: generated, source: "safe-storage" };
  } catch {
    return { secret: undefined, source: "unavailable" };
  }
}
