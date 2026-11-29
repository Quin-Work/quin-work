// 桌面侧的凭据密钥（PRD-Quin-Work.md FR-6.13）
// ============================================================
// 桌面（main）持有用户真正在用的凭据：模型 API key。它们的加密密钥过去同样来自
// `quin-credential-fallback:<平台>:<home>:<用户名>`——**能读到文件的人也能算出密钥**。
//
// Electron 自带 `safeStorage`：Windows 走 DPAPI、macOS 走 Keychain、Linux 走 libsecret/ kwallet。
// 它不提供"存一个字符串"的接口，只提供"用一个只有本机本用户能解的密钥加密/解密字符串"，
// 所以这里的做法是：**生成 32 字节随机密钥 → safeStorage 加密 → 落盘**；
// 之后从盘上读回来解密、交给凭据加密器使用。文件被拷走没用（DPAPI/Keychain 绑用户与机器）。
//
// 三条纪律：
// 1. **可用性优先如实**：`safeStorage.isEncryptionAvailable()` 为 false（Linux 上没装
//    keyring 后端是常见情况）时返回 `undefined`，让调用方走既有的回退路径并**告知用户**；
// 2. **不覆盖显式配置**：环境变量已有 `QUIN_CREDENTIAL_SECRET` 时直接尊重它；
// 3. **坏文件不销毁**：落盘密钥解不开时**绝不重新生成并覆盖**——那是把"暂时读不出来"
//    变成"永远读不出来"。解不开就如实报 `corrupted`，盘上那份留给人去救。
//    （旧行为是覆盖重写，等于静默作废全部已存凭据。）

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
  /** 交给 `QUIN_CREDENTIAL_SECRET` 的值；`undefined` = 用不了 safeStorage，走回退。 */
  readonly secret: string | undefined;
  /**
   * 密钥来自哪里。调用方据此如实告知用户，**并区分两种完全不同的失败**：
   * - `env` / `safe-storage`：正常路径；
   * - `corrupted`：本机密钥文件存在但解不开（换了用户/机器、DPAPI 失败、文件损坏）。
   *   盘上那份**原样保留**，不是"登录过期"，重试或恢复环境后仍可用；
   * - `unavailable`：safeStorage 不可用或写入失败，本次只能走可推导回退密钥。
   */
  readonly source: "env" | "safe-storage" | "corrupted" | "unavailable";
}

/**
 * 解析桌面凭据密钥。纯逻辑 + 注入的文件/ safeStorage，便于单测覆盖三条路径与失败场景。
 *
 * 首次运行会**生成并落盘**；之后每次读回同一个值（否则旧密文解不开）。
 */
export function resolveDesktopCredentialSecret(
  options: DesktopCredentialSecretOptions,
): DesktopCredentialSecretResult {
  const configured = options.env?.["QUIN_CREDENTIAL_SECRET"]?.trim();
  if (configured) return { secret: configured, source: "env" };

  const storage = options.safeStorage;
  if (!storage || !storage.isEncryptionAvailable()) {
    return { secret: undefined, source: "unavailable" };
  }

  let existing: Buffer | undefined;
  try {
    existing = options.fileIo.read(options.keyFilePath);
  } catch {
    // 读不动（权限、还卷着）当作"没有"：这是唯一允许重新生成的失败，因为盘上大概率真的没有。
    existing = undefined;
  }

  if (existing && existing.length > 0) {
    try {
      const decrypted = storage.decryptString(existing).trim();
      if (decrypted.length > 0) return { secret: decrypted, source: "safe-storage" };
    } catch {
      // 解不开：**不覆盖**。DPAPI/Keychain 在换用户、换机器、profile 临时不可用时都会这样，
      // 覆盖掉就等于把这台机器上所有已存凭据（模型 API key 等）永久作废。
    }
    // 文件在但读不出可用密钥：如实报 corrupted，由调用方提示用户，盘上那份保持原样。
    return { secret: undefined, source: "corrupted" };
  }

  try {
    const generated = randomBytes(32).toString("base64url");
    options.fileIo.write(options.keyFilePath, storage.encryptString(generated));
    // 写完再读一次：并发的第二个进程可能刚写入它自己的密钥。以盘上那份为准（后写者赢，
    // 但两个进程随后都会收敛到同一个值），否则两把钥匙并存会让彼此写的密文都解不开。
    const settled = options.fileIo.read(options.keyFilePath);
    if (settled && settled.length > 0) {
      try {
        const decrypted = storage.decryptString(settled).trim();
        if (decrypted.length > 0) return { secret: decrypted, source: "safe-storage" };
      } catch {
        // 抢先写入的那份也解不开（不该发生）：退回本次生成的值，至少本进程自洽。
      }
    }
    return { secret: generated, source: "safe-storage" };
  } catch {
    return { secret: undefined, source: "unavailable" };
  }
}
