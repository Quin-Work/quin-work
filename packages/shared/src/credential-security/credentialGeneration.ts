import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { atomicWritePrivateTextFile } from "../node.js";

/**
 * 凭据存储的**代次**：一份足以判定「存储是否被重置/替换过」的摘要。
 *
 * 上游把这段能力放在 `node/privateFilePersistence.ts`（与文件锁同居，并用 AsyncLocalStorage
 * 在锁内复用）。Quin 这里自包含实现，原因见方案 §七 1.10.0：该文件不在本批可改范围内，
 * 而锁本身仍走 `node.js` 的 `withFileLock`。语义保持三条：
 *
 * 1. 摘要只由「凭据文件内容 + 重置计数器」决定，不含密钥、不含路径；
 * 2. 凭据文件被重置（`boundStoreReset`）后计数器被替换，旧摘要必然失效——
 *    缓存过的密钥会被重新加载，持有旧摘要的写入会被拒（`CREDENTIAL_STORE_CHANGED`）；
 * 3. 读取失败（ENOENT 之外）向上抛出，不把「读坏」当成「空存储」。
 */

/**
 * 重置计数器路径：`<凭据文件>.recovery-generation`。
 *
 * **必须与 `boundStoreReset` 写入的是同一个文件**——它推进的就是这份计数器。
 * 曾经写成同目录的固定文件名 `credential-generation`，导致「只解除来源绑定、不清空文件」
 * 的那次重置不改变摘要，跨进程缓存的旧系统密钥仍会被当作当前密钥使用。
 */
function generationPath(filePath: string): string {
  return `${filePath}.recovery-generation`;
}

async function readOptional(path: string): Promise<Buffer | null> {
  return await readFile(path).catch((error) => {
    if ((error as { code?: string }).code === "ENOENT") return null;
    throw error;
  });
}

/** 当前代次摘要：凭据文件内容 + 重置计数器，均按「不存在 = 空」处理。 */
export async function credentialGeneration(filePath: string): Promise<string> {
  const [credentials, counter] = await Promise.all([
    readOptional(filePath),
    readOptional(generationPath(filePath)),
  ]);
  return createHash("sha256")
    .update(credentials ?? Buffer.alloc(0))
    .update("\0")
    .update(counter ?? Buffer.alloc(0))
    .digest("hex");
}

/**
 * 推进代次：只在**存储被重置**时调用（`boundStoreReset` 的 reset 分支）。
 *
 * 用随机值而不是 `n+1`：计数器文件本身可能被复制/回滚，递增会被「回滚到旧副本」抵消；
 * 每次写入一个新随机值让旧摘要单向作废。写入失败向上抛出——重置方必须知道代次没推进。
 */
export async function advanceCredentialGeneration(filePath: string): Promise<string> {
  await atomicWritePrivateTextFile(generationPath(filePath), `${randomUUID()}\n`);
  return await credentialGeneration(filePath);
}

/** 写入方在锁内领取代次，写前比较：不一致说明期间发生过重置，调用方必须按当前存储重试。 */
export async function assertCredentialGeneration(
  filePath: string,
  expected: string,
): Promise<void> {
  const current = await credentialGeneration(filePath);
  if (current !== expected) {
    throw Object.assign(
      new Error("Credential store changed while writing; retry against the current store"),
      { code: "CREDENTIAL_STORE_CHANGED" },
    );
  }
}

/**
 * 在一个代次快照内执行写入体：锁内领取代次，执行前再校验一次。
 * 调用方必须已持文件锁（与上游 `withCredentialGeneration` 的约束一致）。
 */
export async function withCredentialGeneration<T>(
  filePath: string,
  operation: (generation: string) => Promise<T>,
): Promise<T> {
  const generation = await credentialGeneration(filePath);
  await assertCredentialGeneration(filePath, generation);
  return await operation(generation);
}
