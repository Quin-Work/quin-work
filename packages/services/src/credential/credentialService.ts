import { readFile } from "node:fs/promises";
import { atomicWritePrivateTextFile, backupCorruptFile, withFileLock } from "@quin/shared/node";
import {
  credentialKeySchema,
  credentialRecordSchema,
  credentialValueSchema,
  formatZodError,
} from "@quin/shared";
import type { ICredentialService } from "./credential.js";
import {
  createSystemCredentialCipher,
  migrateCredentialRecord,
  type CredentialCipher,
} from "@quin/shared/credential-security";
import { createServiceLogger } from "../logger/serviceLogger.js";
import { getCredentialsFilePath } from "../paths.js";

/**
 * 凭据存储路径
 *
 * 当前持久化格式仍是 JSON，但 value 会在写入前加密，读取时自动解密。
 * 密钥归属有两种：本进程自己持有（环境变量 / 可推导回退），
 * 或经凭据桥委托给 Desktop Main（Host 与内置 CLI 的情形）——
 * 后者本进程完全看不到主密钥，只拿到 enc:v1 密文。
 */
const logger = createServiceLogger("credentialService");

function getCredentialsFile() {
  return getCredentialsFilePath();
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

async function readAll(credentialsFile = getCredentialsFile()): Promise<Record<string, string>> {
  let raw: string;
  try {
    raw = await readFile(credentialsFile, "utf-8");
  } catch (error) {
    if (getErrorCode(error) === "ENOENT") {
      return {};
    }
    throw new Error(`Unable to read Quin credentials: ${credentialsFile}`, { cause: error });
  }

  try {
    const rawValue = JSON.parse(raw);
    const result = credentialRecordSchema.safeParse(rawValue);
    if (!result.success) {
      throw new Error(formatZodError(result.error));
    }
    return result.data;
  } catch (error) {
    // 把损坏 JSON/schema 当成空 store 后继续 save 会清空其他 OAuth 与登录凭据。
    // 保留损坏文件证据并向上传递错误，禁止自动覆盖。
    const backupPath = await backupCorruptFile(credentialsFile).catch(() => undefined);
    // 服务层日志必须统一经过分级 logger，确保生产环境的损坏凭据告警
    // 进入相同的落盘/采集策略，同时不记录凭据内容。
    logger.warn(undefined, "read failed; refusing to overwrite corrupt credential store", {
      backupPath,
      credentialsFile,
    });
    throw new Error(`Quin Work credentials are corrupt: ${credentialsFile}`, { cause: error });
  }
}

/** 仍含旧格式（enc:v1 / 明文）时，在写锁内整体迁移到当前密钥来源；否则直读。 */
async function readCurrent(cipher: CredentialCipher): Promise<Record<string, string>> {
  const creds = await readAll();
  const needsMigration = Object.values(creds).some(
    (value) => typeof value === "string" && value.startsWith("enc:") && !value.startsWith("enc:v2:"),
  );
  if (!needsMigration) return creds;
  const credentialsFile = getCredentialsFile();
  return await withFileLock(credentialsFile, async () => {
    const current = await readAll(credentialsFile);
    const migrated = await migrateCredentialRecord(current, cipher);
    if (migrated) await writeAll(credentialsFile, migrated);
    return migrated ?? current;
  });
}

async function writeAll(credentialsFile: string, data: Record<string, string>): Promise<void> {
  // 凭据路径之前在模块加载时就绑定到 homedir()，
  // Windows 测试里即使切换 HOME 也会继续写真实用户目录，导致隔离失效。
  await atomicWritePrivateTextFile(credentialsFile, `${JSON.stringify(data, null, 2)}\n`);
}

interface CredentialServiceDependencies {
  /**
   * 加解密实现。缺省 = 本进程自持密钥（环境变量 `QUIN_CREDENTIAL_SECRET` 或可推导回退），
   * 即桌面宿主没有接桥时的旧行为——**绝不能因为桥缺失就让凭据读不出来**。
   */
  cipherProvider?: CredentialCipher;
  /** Host 私有的持久化成功通知；不进入 Renderer/RPC 凭据接口。 */
  onDidMutate?: (event: { operation: "save" | "delete"; key: string }) => void;
}

/** 自持密钥的实现会自报来源；委托实现没有这个字段，由这里补成 delegated。 */
function resolveKeySource(
  cipherProvider: CredentialCipher,
): ICredentialService["keySource"] {
  const source = (cipherProvider as { keySource?: ICredentialService["keySource"] }).keySource;
  return source ?? "delegated";
}

export function createCredentialService(
  dependencies: CredentialServiceDependencies = {},
): ICredentialService {
  // 默认走系统凭据加密器：系统钥匙串（enc:v2:os）优先，显式 QUIN_CREDENTIAL_SECRET 次之，
  // 仍能读旧的 enc:v1 密文。显式注入的 cipher（Host 委托桥、测试替身）优先于它。
  const cipherProvider =
    dependencies.cipherProvider ??
    createSystemCredentialCipher({ filePath: getCredentialsFile() });

  return {
    keySource: dependencies.cipherProvider
      ? resolveKeySource(dependencies.cipherProvider)
      : (process.env.QUIN_CREDENTIAL_SECRET ? "env-secret" : "os-keychain"),

    async load(key: string): Promise<string | null> {
      const validatedKey = credentialKeySchema.parse(key);
      const creds = await readCurrent(cipherProvider);
      const rawValue = creds[validatedKey];
      if (rawValue === undefined) {
        return null;
      }

      // await 是必需的：委托给 Main 时每次解密都是一次私有通道往返。
      return await cipherProvider.decrypt(rawValue);
    },

    async save(key: string, value: string): Promise<void> {
      const validatedKey = credentialKeySchema.parse(key);
      const validatedValue = credentialValueSchema.parse(value);
      const encryptedValue = await cipherProvider.encrypt(validatedValue);
      const credentialsFile = getCredentialsFile();
      // desktop host 与 CLI adapter 是独立进程，进程内排队不能阻止 whole-file
      // read-modify-write 丢更新；共享目录锁必须覆盖读取、变更和原子替换全过程。
      await withFileLock(credentialsFile, async () => {
        const creds = await readAll(credentialsFile);
        creds[validatedKey] = encryptedValue;
        await writeAll(credentialsFile, creds);
      });
      dependencies.onDidMutate?.({ operation: "save", key: validatedKey });
    },

    async delete(key: string): Promise<void> {
      const validatedKey = credentialKeySchema.parse(key);
      const credentialsFile = getCredentialsFile();
      await withFileLock(credentialsFile, async () => {
        const creds = await readAll(credentialsFile);
        delete creds[validatedKey];
        await writeAll(credentialsFile, creds);
      });
      dependencies.onDidMutate?.({ operation: "delete", key: validatedKey });
    },
  };
}
