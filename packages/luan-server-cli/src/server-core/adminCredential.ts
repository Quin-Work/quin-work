import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Server Core 的管理员凭据（PRD-Luan-Work.md FR-4.1，P0）。
 *
 * 「非回环监听时强制鉴权」需要有一个凭据可用。首次启动时生成一个强随机凭据，
 * 之后只保存它的 **sha256**，与 FR-4.6「令牌卫生：哈希存储」的方向一致。
 *
 * 明文只落一次盘，且**绝不进日志**（AGENTS.md：不在日志、示例或提交中写入凭据）。
 * 启动日志只提示「去哪个文件取一次性明文」和「取完请删除」，让运维自己完成交接。
 * 后续的轮换、限流与审计属 FR-4.6，本模块不越界实现。
 */

export const SERVER_ADMIN_CREDENTIAL_ENV = "LUAN_SERVER_AUTH_TOKEN";
export const SERVER_ADMIN_CREDENTIAL_FILE_NAME = "server-admin-credential.json";
/** 首次生成时写出的明文文件；运维读取后应自行删除。 */
export const SERVER_ADMIN_TOKEN_FILE_NAME = "server-admin-token.txt";
export const SERVER_ADMIN_CREDENTIAL_VERSION = 1;

/** 首个管理员账号的一次性口令文件；读取后应由运维删除。 */
export const INITIAL_ADMIN_PASSWORD_FILE_NAME = "server-initial-admin-password.txt";

/**
 * 把一次性明文秘密写到 0600 文件，并返回路径。
 *
 * 与共享凭据同一处置：明文只落一次盘，**日志只提示路径**（AGENTS.md 禁止把凭据写进日志）。
 * 抽成函数是因为账号体系带来第二处同款需求，再抄一遍就容易在两处漂移。
 */
export async function writeOwnerOnlySecretFile(
  configDir: string,
  fileName: string,
  secret: string,
): Promise<string> {
  const path = join(configDir, fileName);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${secret}\n`, { encoding: "utf8", mode: FILE_MODE_OWNER_ONLY });
  return path;
}

/** 生成的熵：32 字节随机 → base64url 43 字符，足够抵御离线穷举。 */
const ADMIN_TOKEN_BYTES = 32;
const FILE_MODE_OWNER_ONLY = 0o600;

interface StoredServerAdminCredential {
  algorithm: "sha256";
  createdAt: string;
  hash: string;
  version: number;
}

export interface ServerAdminCredential {
  /** 凭据记录文件路径，供启动日志定位。**不含凭据本身。** */
  credentialFilePath: string;
  /** 首次生成时的明文文件路径；凭据已存在或来自环境变量时为 undefined。 */
  generatedTokenFilePath?: string;
  verify(token: string | undefined): boolean;
}

export function hashServerAdminToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function safeEqualHex(presented: string, expected: string): boolean {
  // 长度不同的 hex 串直接判否；timingSafeEqual 要求两侧等长。
  if (presented.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(presented, "hex"), Buffer.from(expected, "hex"));
}

function verifyAgainstHash(token: string | undefined, hash: string): boolean {
  if (!token) return false;
  return safeEqualHex(hashServerAdminToken(token), hash);
}

export interface ResolveServerAdminCredentialOptions {
  configDir: string;
  env?: Record<string, string | undefined>;
}

/**
 * 解析管理员凭据，按优先级：环境变量 → 既有凭据文件 → 首次生成。
 *
 * 文件读写失败会向上抛：非回环监听拿不到可用凭据时必须让启动失败，
 * 而不是降级成一个「宣称需要鉴权、实际放行一切」的服务。
 */
export async function resolveServerAdminCredential(
  options: ResolveServerAdminCredentialOptions,
): Promise<ServerAdminCredential> {
  const env = options.env ?? process.env;
  const credentialFilePath = join(options.configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME);

  // 部署方通过环境变量注入时以它为准：容器/编排场景不便写文件，
  // 也不该在首次启动时凭空生成一个运维不知道的凭据。
  const injectedToken = env[SERVER_ADMIN_CREDENTIAL_ENV]?.trim();
  if (injectedToken) {
    return {
      credentialFilePath,
      verify: (token) => verifyAgainstHash(token, hashServerAdminToken(injectedToken)),
    };
  }

  const existing = await readStoredCredential(credentialFilePath);
  if (existing) {
    return { credentialFilePath, verify: (token) => verifyAgainstHash(token, existing.hash) };
  }

  const token = randomBytes(ADMIN_TOKEN_BYTES).toString("base64url");
  const stored: StoredServerAdminCredential = {
    algorithm: "sha256",
    createdAt: new Date().toISOString(),
    hash: hashServerAdminToken(token),
    version: SERVER_ADMIN_CREDENTIAL_VERSION,
  };
  await writeOwnerOnlyFile(credentialFilePath, `${JSON.stringify(stored, null, 2)}\n`);
  const generatedTokenFilePath = join(options.configDir, SERVER_ADMIN_TOKEN_FILE_NAME);
  await writeOwnerOnlyFile(generatedTokenFilePath, `${token}\n`);

  return {
    credentialFilePath,
    generatedTokenFilePath,
    verify: (presented) => verifyAgainstHash(presented, stored.hash),
  };
}

export interface RotateServerAdminCredentialResult {
  credentialFilePath: string;
  /** 轮换前是否已存在凭据记录。 */
  replacedExisting: boolean;
  /** 新明文文件路径；轮换后必须立即读取并妥善保存。 */
  tokenFilePath: string;
}

/**
 * 轮换管理员凭据（FR-4.6「可轮换」）。
 *
 * 只负责**落盘**，不负责让运行中的进程生效：旧哈希已加载在内存里，
 * 必须重启服务才会失效。故意不做「顺手帮你重启」——那会让「轮换是否已生效」
 * 取决于控制通道当时的可用性，运维无法从命令输出判断真实状态。
 *
 * 也故意不保留旧凭据作为过渡窗口：双凭据并存会延长泄露面的存活时间，
 * 而轮换的全部意义就是让旧凭据立刻不可用。
 */
export async function rotateServerAdminCredential(options: {
  configDir: string;
}): Promise<RotateServerAdminCredentialResult> {
  const credentialFilePath = join(options.configDir, SERVER_ADMIN_CREDENTIAL_FILE_NAME);
  const replacedExisting = (await readStoredCredential(credentialFilePath)) !== undefined;

  const token = randomBytes(ADMIN_TOKEN_BYTES).toString("base64url");
  const stored: StoredServerAdminCredential = {
    algorithm: "sha256",
    createdAt: new Date().toISOString(),
    hash: hashServerAdminToken(token),
    version: SERVER_ADMIN_CREDENTIAL_VERSION,
  };
  await writeOwnerOnlyFile(credentialFilePath, `${JSON.stringify(stored, null, 2)}\n`);
  const tokenFilePath = join(options.configDir, SERVER_ADMIN_TOKEN_FILE_NAME);
  await writeOwnerOnlyFile(tokenFilePath, `${token}\n`);

  return { credentialFilePath, replacedExisting, tokenFilePath };
}

async function readStoredCredential(
  credentialFilePath: string,
): Promise<StoredServerAdminCredential | undefined> {
  let raw: string;
  try {
    raw = await readFile(credentialFilePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // 记录损坏时不能静默重新生成：那会让原本持有凭据的人突然失去访问权，
    // 而新凭据又只写在本地文件里，故障表现是「所有人都连不上且不知道为什么」。
    throw new Error(
      `Server admin credential file is not valid JSON: ${credentialFilePath}. ` +
        "Restore it from backup, or delete it to rotate by generating a new credential.",
    );
  }

  const record = parsed as Partial<StoredServerAdminCredential>;
  if (
    record.version !== SERVER_ADMIN_CREDENTIAL_VERSION ||
    record.algorithm !== "sha256" ||
    typeof record.hash !== "string" ||
    !/^[0-9a-f]{64}$/.test(record.hash)
  ) {
    throw new Error(
      `Server admin credential file is not a supported record: ${credentialFilePath}. ` +
        "Delete it to rotate by generating a new credential.",
    );
  }

  return {
    algorithm: record.algorithm,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
    hash: record.hash,
    version: record.version,
  };
}

async function writeOwnerOnlyFile(path: string, content: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content, { encoding: "utf8", mode: FILE_MODE_OWNER_ONLY });
}
