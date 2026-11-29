import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { homedir, platform, userInfo } from "node:os";
import type { CredentialCipher } from "@quin/shared/credential-security";
import { createOsKeychain, type OsKeychain } from "./os-keychain.js";

const ENCRYPTED_VALUE_PREFIX = "enc:v1:";
const CREDENTIAL_CIPHER_ALGORITHM = "aes-256-gcm";
const CREDENTIAL_CIPHER_IV_BYTES = 12;
const CREDENTIAL_CIPHER_AUTH_TAG_BYTES = 16;
const CREDENTIAL_SECRET_ENV_KEY = "QUIN_CREDENTIAL_SECRET";
/** 钥匙串里保存的条目名（每个账号一份随机密钥）。 */
const KEYCHAIN_ACCOUNT = "credential-cipher-key";

/**
 * CLI 侧的凭据加解密。
 *
 * 与共享契约 {@link CredentialCipher} 收口（§7.3「CLI cipher 收口」）：形状对齐后，
 * 同一份调用方代码既能用本实现（同步），也能用桌面侧经桥的异步实现；`enc:v1` 格式与
 * 「当前密钥 → 可推导密钥」的双密钥回退保持不变，升级后旧密文照常可读。
 */
export interface QuinCredentialCipher extends CredentialCipher {
  decrypt(value: string): string;
  encrypt(value: string): string;
  /** 非 `enc:v1`（含明文）需要在下次保存时重新加密；与共享桥的判定同一口径。 */
  needsMigration(value: string): boolean;
  /**
   * 密钥从哪来（FR-6.13）。调用方据此**如实告知用户**：
   * - `os-keychain`：密钥由系统钥匙串保管（推荐）；
   * - `env-secret`：用户显式提供的 `QUIN_CREDENTIAL_SECRET`；
   * - `derived-fallback`：**退回可推导的密钥**——等同混淆，能读到文件的人也能算出密钥。
   */
  readonly keySource: CredentialKeySource;
}

export type CredentialKeySource = "os-keychain" | "env-secret" | "derived-fallback";

export interface QuinCredentialCipherOptions {
  env?: Record<string, string | undefined>;
  /** 钥匙串实现（测试注入）；缺省按平台创建。 */
  keychain?: OsKeychain;
}

export function createQuinCredentialCipher(
  options: QuinCredentialCipherOptions = {},
): QuinCredentialCipher {
  const env = options.env ?? process.env;
  const resolved = resolveKeyMaterial(env, options.keychain);
  const key = resolved.key;
  // 旧的密文是用"可推导密钥"加密的。换到钥匙串之后**必须还能读**——否则升级即丢失登录态。
  // 所以解密时依次试：当前密钥 → 可推导密钥（仅当两者不同）。写入永远用当前密钥，
  // 于是旧值在下一次保存时自然迁移到新密钥。
  const fallbackKey = resolved.legacyKey;

  const decryptWith = (candidate: Buffer, value: string): string => {
    const payload = value.slice(ENCRYPTED_VALUE_PREFIX.length);
    const parts = payload.split(".");
    const [ivRaw, authTagRaw, cipherRaw] = parts;

    if (!ivRaw || !authTagRaw || !cipherRaw || parts.length !== 3) {
      throw new Error("Credential decrypt failed: invalid ciphertext format");
    }

    const iv = Buffer.from(ivRaw, "base64url");
    const authTag = Buffer.from(authTagRaw, "base64url");
    const cipherText = Buffer.from(cipherRaw, "base64url");

    if (iv.length !== CREDENTIAL_CIPHER_IV_BYTES) {
      throw new Error("Credential decrypt failed: invalid IV length");
    }
    if (authTag.length !== CREDENTIAL_CIPHER_AUTH_TAG_BYTES) {
      throw new Error("Credential decrypt failed: invalid auth tag length");
    }

    try {
      const decipher = createDecipheriv(CREDENTIAL_CIPHER_ALGORITHM, candidate, iv);
      decipher.setAuthTag(authTag);
      const plainText = Buffer.concat([decipher.update(cipherText), decipher.final()]);
      return plainText.toString("utf-8");
    } catch (error) {
      throw new Error("Credential decrypt failed: key mismatch or corrupted ciphertext", {
        cause: error,
      });
    }
  };

  return {
    decrypt(value: string): string {
      if (!isEncryptedQuinCredentialValue(value)) {
        return value;
      }
      try {
        return decryptWith(key, value);
      } catch (error) {
        if (!fallbackKey) throw error;
        return decryptWith(fallbackKey, value);
      }
    },

    encrypt(value: string): string {
      const iv = randomBytes(CREDENTIAL_CIPHER_IV_BYTES);
      const cipher = createCipheriv(CREDENTIAL_CIPHER_ALGORITHM, key, iv);
      const encrypted = Buffer.concat([cipher.update(value, "utf-8"), cipher.final()]);
      const authTag = cipher.getAuthTag();

      return [
        ENCRYPTED_VALUE_PREFIX,
        iv.toString("base64url"),
        ".",
        authTag.toString("base64url"),
        ".",
        encrypted.toString("base64url"),
      ].join("");
    },

    needsMigration(value: string): boolean {
      return !isEncryptedQuinCredentialValue(value);
    },

    keySource: resolved.source,
  };
}

interface ResolvedKeyMaterial {
  key: Buffer;
  /** 只有在与 `key` 不同、且存在旧密文可读时才需要（见上面注释）。 */
  legacyKey?: Buffer;
  source: CredentialKeySource;
}

/**
 * 密钥来源的优先级（FR-6.13）：
 * 1. `QUIN_CREDENTIAL_SECRET`：用户显式给的——尊重它，不擅自改成钥匙串（否则自托管方
 *    用环境变量统一注入的做法会突然失效）；
 * 2. 系统钥匙串：没有就在**首次使用**时生成一份随机密钥并存进去；
 * 3. 退回可推导密钥（今天的行为）+ `keySource: "derived-fallback"`，让调用方能如实告知。
 *
 * 第 3 条是 PRD 那句"失败时回退加密文件并**明确告知**"的落法：回退本身可以接受，
 * 悄悄回退不行。
 */
function resolveKeyMaterial(
  env: Record<string, string | undefined>,
  injectedKeychain: OsKeychain | undefined,
): ResolvedKeyMaterial {
  const derived = deriveCipherKey(deriveFallbackSecret(env));
  const configured = env[CREDENTIAL_SECRET_ENV_KEY]?.trim();
  if (configured) {
    return { key: deriveCipherKey(configured), legacyKey: derived, source: "env-secret" };
  }

  const keychain = injectedKeychain ?? createOsKeychain({ platform: process.platform });
  try {
    const existing = keychain.get(KEYCHAIN_ACCOUNT);
    if (existing) {
      return { key: deriveCipherKey(existing), legacyKey: derived, source: "os-keychain" };
    }
    const generated = randomBytes(32).toString("base64url");
    if (keychain.set(KEYCHAIN_ACCOUNT, generated)) {
      return { key: deriveCipherKey(generated), legacyKey: derived, source: "os-keychain" };
    }
  } catch {
    // 钥匙串读写失败（被安全软件拦截、用户拒绝授权）不能拖垮凭据读取：
    // 落到回退路径，并由 keySource 告诉调用方"这层保护是弱的"。
  }
  return { key: derived, source: "derived-fallback" };
}

export function isEncryptedQuinCredentialValue(value: string): boolean {
  return value.startsWith(ENCRYPTED_VALUE_PREFIX);
}

function deriveCipherKey(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

/**
 * 回退密钥的素材（FR-6.13 之前唯一的那条路）。
 *
 * 它**可推导**：能读到凭据文件的人，也能按同样的规则算出这把密钥。所以它只是"混淆"，
 * 不是保护——`keySource: "derived-fallback"` 就是为了让调用方能把这句实话告诉用户。
 * 保留它有两个原因：① 旧密文要能读懂；② 钥匙串不可用时不能让凭据完全读不出。
 */
function deriveFallbackSecret(_env: Record<string, string | undefined>): string {
  let username = "unknown";
  try {
    username = userInfo().username;
  } catch {
    // Some packaged or sandboxed runtimes cannot resolve OS user info.
  }

  return `quin-credential-fallback:${platform()}:${homedir()}:${username}`;
}
