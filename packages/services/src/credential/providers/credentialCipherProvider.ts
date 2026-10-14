import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { homedir, platform, userInfo } from "node:os";
import { CREDENTIAL_DECRYPT_ERROR_CODE, CREDENTIAL_DECRYPT_ERROR_PREFIX } from "@quin/shared";

const ENCRYPTED_VALUE_PREFIX = "enc:v1:";
const CREDENTIAL_CIPHER_ALGORITHM = "aes-256-gcm";
const CREDENTIAL_CIPHER_IV_BYTES = 12;
const CREDENTIAL_CIPHER_AUTH_TAG_BYTES = 16;
const CREDENTIAL_SECRET_ENV_KEY = "QUIN_CREDENTIAL_SECRET";

export interface CredentialCipherProvider {
  decrypt(value: string): string;
  encrypt(value: string): string;
  /**
   * 密钥从哪来（FR-6.13 的桌面侧）。缺省实现只认环境变量与可推导回退；桌面侧会把
   * **safeStorage 保护的密钥**经 `QUIN_CREDENTIAL_SECRET` 传进来，此时这里是 `env-secret`。
   * 调用方（设置页/诊断）据此如实告诉用户这层保护有多强。
   */
  readonly keySource: "env-secret" | "derived-fallback";
}

interface CredentialCipherProviderOptions {
  env?: NodeJS.ProcessEnv;
}

function deriveCipherKey(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

function base64urlToBuffer(raw: string): Buffer {
  return Buffer.from(raw, "base64url");
}

function bufferToBase64url(raw: Buffer): string {
  return raw.toString("base64url");
}

function createCredentialDecryptError(
  reason: string,
): Error & { code: typeof CREDENTIAL_DECRYPT_ERROR_CODE } {
  return Object.assign(new Error(`${CREDENTIAL_DECRYPT_ERROR_PREFIX}${reason}`), {
    code: CREDENTIAL_DECRYPT_ERROR_CODE,
  });
}

export function createCredentialCipherProvider(
  options: CredentialCipherProviderOptions = {},
): CredentialCipherProvider {
  const env = options.env ?? process.env;
  const configuredSecret = env[CREDENTIAL_SECRET_ENV_KEY]?.trim();
  // 旧世界的密钥（可推导）。换到 safeStorage 之后**必须还能读旧值**，否则升级即丢 API key。
  const legacyKey = deriveCipherKey(derivedCredentialSecret(env));
  const key = configuredSecret ? deriveCipherKey(configuredSecret) : legacyKey;

  const decryptWith = (candidate: Buffer, value: string): string => {
    const payload = value.slice(ENCRYPTED_VALUE_PREFIX.length);
    const parts = payload.split(".");
    const [ivRaw, authTagRaw, cipherRaw] = parts;

    if (!ivRaw || !authTagRaw || !cipherRaw || parts.length !== 3) {
      throw createCredentialDecryptError("密文格式非法");
    }

    const iv = base64urlToBuffer(ivRaw);
    const authTag = base64urlToBuffer(authTagRaw);
    const cipherText = base64urlToBuffer(cipherRaw);

    if (iv.length !== CREDENTIAL_CIPHER_IV_BYTES) {
      throw createCredentialDecryptError("IV 长度非法");
    }

    if (authTag.length !== CREDENTIAL_CIPHER_AUTH_TAG_BYTES) {
      throw createCredentialDecryptError("认证标签长度非法");
    }

    try {
      const decipher = createDecipheriv(CREDENTIAL_CIPHER_ALGORITHM, candidate, iv);
      decipher.setAuthTag(authTag);
      return Buffer.concat([decipher.update(cipherText), decipher.final()]).toString("utf-8");
    } catch (error) {
      throw createCredentialDecryptError(
        error instanceof Error ? `密钥不匹配或密文已损坏（${error.message}）` : "解密失败",
      );
    }
  };

  return {
    keySource: configuredSecret ? "env-secret" : "derived-fallback",

    encrypt(value: string): string {
      const iv = randomBytes(CREDENTIAL_CIPHER_IV_BYTES);
      const cipher = createCipheriv(CREDENTIAL_CIPHER_ALGORITHM, key, iv);
      const encrypted = Buffer.concat([cipher.update(value, "utf-8"), cipher.final()]);
      const authTag = cipher.getAuthTag();

      return [
        ENCRYPTED_VALUE_PREFIX,
        bufferToBase64url(iv),
        ".",
        bufferToBase64url(authTag),
        ".",
        bufferToBase64url(encrypted),
      ].join("");
    },

    decrypt(value: string): string {
      if (!value.startsWith(ENCRYPTED_VALUE_PREFIX)) {
        return value;
      }
      try {
        return decryptWith(key, value);
      } catch (error) {
        // 旧值是用可推导密钥加密的：先按当前密钥试，再按旧密钥试一次。
        // 写入永远用当前密钥，所以旧值在下一次保存时自然迁移。
        if (!configuredSecret) throw error;
        return decryptWith(legacyKey, value);
      }
    },
  };
}

/** 旧世界的密钥素材：可推导，只是混淆（保留它只为读懂旧密文）。 */
function derivedCredentialSecret(env: NodeJS.ProcessEnv): string {
  void env;
  let username = "unknown";
  try {
    username = userInfo().username;
  } catch {
    // 部分运行环境可能拿不到系统用户，失败时退回默认占位值。
  }

  return `quin-credential-fallback:${platform()}:${homedir()}:${username}`;
}
