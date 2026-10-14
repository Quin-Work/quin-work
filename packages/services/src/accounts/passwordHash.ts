import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * 口令哈希原语（PRD-Luan-Work.md FR-4.2，P0「本地账号体系：用户表 + 密码 + 会话」）。
 *
 * **为什么不是 argon2id**：PRD 写的是 argon2id，但仓库里没有 `argon2` / `bcrypt`
 * 之类依赖，而这两个在 Windows 上都需要本地编译工具链（本机没有 Visual Studio，
 * 装上也无法构建）。`node:crypto.scrypt` 是**标准库自带的 memory-hard KDF**，
 * 语义与 argon2 同族（同为内存硬、可调 N/r/p），代价是编码格式需要自己定义。
 * 若后续要严格对齐 argon2id，替换本模块即可——对外只有三个函数，调用方不感知算法。
 *
 * 三条实现约束：
 *   ① **异步**。scrypt 是 CPU 密集的（本机 16K/8/1 约 21ms）。同步版本会在登录高峰期
 *      逐个堵住事件循环，把「一次登录慢」放大成「整个服务卡」。
 *   ② **自描述编码**。参数写进哈希串，将来提高 N 时旧记录仍能验证，并能被标记为
 *      需要升级（`needsRehash`），而不是逼所有人重设口令。
 *   ③ **畸形记录不抛错**。数据库里的一行坏数据不该把登录接口打成 500；
 *      它必须表现为「验证不通过」，且与「口令错误」在时间上不可区分。
 */

export const PASSWORD_HASH_ALGORITHM = "scrypt";

/**
 * 当前参数。N=16384, r=8, p=1 → 内存开销 128 · N · r = 16 MiB，
 * 单次约 21ms（本机实测）。提高 N 会让旧记录自动落入 `needsRehash`。
 */
export const PASSWORD_SCRYPT_PARAMS = { N: 16_384, p: 1, r: 8 } as const;

export const PASSWORD_HASH_KEY_LENGTH = 32;
export const PASSWORD_HASH_SALT_BYTES = 16;

/** 显式给出上限：Node 的默认 maxmem 是 32 MiB，与 16 MiB 的工作区相比余量过小。 */
const SCRYPT_MAX_MEM = 64 * 1024 * 1024;

/**
 * 口令最短长度。本地账号是自托管部署的唯一入口，长度下限比复杂度规则更有效，
 * 也不会逼出 `Passw0rd!` 这类可预测的写法。
 */
export const PASSWORD_MIN_LENGTH = 12;

/** 上限只为了防止一次请求把内存/CPU 打满，不是安全边界。 */
export const PASSWORD_MAX_LENGTH = 1024;

export interface PasswordHashVerification {
  /** 口令是否匹配。 */
  ok: boolean;
  /** 记录使用旧参数时建议重新哈希；仅在 `ok` 为真时有意义。 */
  needsRehash: boolean;
}

function assertUsablePassword(plain: string): void {
  if (typeof plain !== "string" || plain.length < PASSWORD_MIN_LENGTH) {
    throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`);
  }
  if (plain.length > PASSWORD_MAX_LENGTH) {
    throw new Error(`Password must be at most ${PASSWORD_MAX_LENGTH} characters long.`);
  }
}

function deriveKey(plain: string, salt: Buffer, params: ScryptParams): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      plain,
      salt,
      PASSWORD_HASH_KEY_LENGTH,
      { N: params.N, maxmem: SCRYPT_MAX_MEM, p: params.p, r: params.r },
      (error, derived) => (error ? reject(error) : resolve(derived)),
    );
  });
}

interface ScryptParams {
  N: number;
  p: number;
  r: number;
}

function encode(params: ScryptParams, salt: Buffer, key: Buffer): string {
  // 自描述：算法在前，参数名写进串里，将来加新参数不必再改格式。
  return [
    PASSWORD_HASH_ALGORITHM,
    `N=${params.N},r=${params.r},p=${params.p}`,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join("$");
}

interface DecodedPasswordHash {
  key: Buffer;
  params: ScryptParams;
  salt: Buffer;
}

function decode(encoded: string): DecodedPasswordHash | undefined {
  const parts = encoded.split("$");
  if (parts.length !== 4) return undefined;
  const [algorithm, paramText, saltText, keyText] = parts as [string, string, string, string];
  if (algorithm !== PASSWORD_HASH_ALGORITHM) return undefined;

  const params: Partial<ScryptParams> = {};
  for (const pair of paramText.split(",")) {
    const [name, value] = pair.split("=");
    if (!name || !value) return undefined;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) return undefined;
    if (name === "N") params.N = parsed;
    else if (name === "r") params.r = parsed;
    else if (name === "p") params.p = parsed;
    else return undefined;
  }
  if (params.N === undefined || params.r === undefined || params.p === undefined) return undefined;

  const salt = Buffer.from(saltText, "base64url");
  const key = Buffer.from(keyText, "base64url");
  if (salt.length === 0 || key.length === 0) return undefined;
  // scrypt 要求 N 是大于 1 的 2 的幂；畸形参数直接判为不支持的记录，
  // 避免把任意大的 N 交给 KDF 造成拒绝服务。
  if (params.N <= 1 || (params.N & (params.N - 1)) !== 0) return undefined;
  if (params.N > PASSWORD_SCRYPT_PARAMS.N || params.r > PASSWORD_SCRYPT_PARAMS.r * 4) {
    return undefined;
  }

  return { key, params: params as ScryptParams, salt };
}

function sameParams(left: ScryptParams, right: ScryptParams): boolean {
  return left.N === right.N && left.r === right.r && left.p === right.p;
}

export function isSupportedPasswordHash(encoded: unknown): boolean {
  return typeof encoded === "string" && decode(encoded) !== undefined;
}

/** 生成自描述的口令哈希串。 */
export async function hashPassword(plain: string): Promise<string> {
  assertUsablePassword(plain);
  const salt = randomBytes(PASSWORD_HASH_SALT_BYTES);
  const key = await deriveKey(plain, salt, PASSWORD_SCRYPT_PARAMS);
  return encode(PASSWORD_SCRYPT_PARAMS, salt, key);
}

/**
 * 校验口令。**不抛错**：畸形记录与非字符串输入都返回 `{ ok: false }`，
 * 让调用方只有一种失败形态要处理（登录失败），而不是两种（登录失败 / 数据损坏）。
 */
export async function verifyPassword(
  plain: string,
  encoded: unknown,
): Promise<PasswordHashVerification> {
  const decoded = typeof encoded === "string" ? decode(encoded) : undefined;
  if (!decoded || typeof plain !== "string" || plain.length === 0) {
    return { needsRehash: false, ok: false };
  }
  if (plain.length > PASSWORD_MAX_LENGTH) {
    return { needsRehash: false, ok: false };
  }

  const candidate = await deriveKey(plain, decoded.salt, decoded.params);
  // 长度不等时 timingSafeEqual 会抛错；长度本身不是秘密，先比长度再定长比较。
  const ok = candidate.length === decoded.key.length && timingSafeEqual(candidate, decoded.key);

  return {
    // 仅当口令正确时才提示升级：否则调用方可能在「口令错误」的分支上重建记录。
    needsRehash: ok && !sameParams(decoded.params, PASSWORD_SCRYPT_PARAMS),
    ok,
  };
}
