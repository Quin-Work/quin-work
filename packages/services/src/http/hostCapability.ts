import type { ServerRemoteHostCapability } from "@luan/shared";

/**
 * 短期、一次性的 desktop host capability（PRD-Luan-Work.md FR-12 第二刀）。
 *
 * `packages/server` 与 `packages/luan-server-cli` 曾各有一份**功能等价**的实现，
 * 后者的注释写着「依赖边界禁止从 `@luan/server` 的入口导入实现，因此在新包内保留一份」。
 * 那个理由在当时成立——但它同时意味着**两处语义必须靠人记得同步**。
 * 放到共享包里，两个 server 都能从同一条依赖方向引入，重复的理由就消失了。
 *
 * 生成用 `globalThis.crypto.getRandomValues` + `btoa`，**不引入任何 `node:` 依赖**，
 * 因此本模块可以留在 browser-safe 的根入口里（输出与 Node 的
 * `randomBytes(32).toString("base64url")` 完全一致：43 字符、同一字符集）。
 */

export const DEFAULT_HOST_CAPABILITY_TTL_MS = 30_000;

export interface HostCapabilityStoreOptions {
  ttlMs?: number;
  now?: () => number;
  createCapability?: () => string;
}

export interface HostCapabilityStore {
  issue(): ServerRemoteHostCapability;
  consume(capability: string | undefined): boolean;
}

const CAPABILITY_BYTES = 32;

/** 32 字节随机 → base64url（与 `randomBytes(32).toString("base64url")` 等价）。 */
export function createHostCapabilityValue(): string {
  const bytes = new Uint8Array(CAPABILITY_BYTES);
  globalThis.crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** 短期、一次性 desktop host capability；只在 HTTP server 进程内存中存在。 */
export function createHostCapabilityStore(
  options: HostCapabilityStoreOptions = {},
): HostCapabilityStore {
  const ttlMs = options.ttlMs ?? DEFAULT_HOST_CAPABILITY_TTL_MS;
  const now = options.now ?? Date.now;
  const createCapability = options.createCapability ?? createHostCapabilityValue;
  const expiresByCapability = new Map<string, number>();

  const purgeExpired = (at: number): void => {
    for (const [capability, expiresAt] of expiresByCapability) {
      if (expiresAt <= at) expiresByCapability.delete(capability);
    }
  };

  return {
    issue() {
      const issuedAt = now();
      purgeExpired(issuedAt);
      const capability = createCapability();
      const expiresAt = issuedAt + ttlMs;
      expiresByCapability.set(capability, expiresAt);
      return { capability, expiresAt };
    },
    consume(capability) {
      if (!capability) return false;
      const consumedAt = now();
      const expiresAt = expiresByCapability.get(capability);
      // capability 是可重放的长期提权声明，所以**无论成功、过期还是重放都先删除**：
      // 只有首次且 TTL 内的消费能获得 trusted-host role。
      expiresByCapability.delete(capability);
      purgeExpired(consumedAt);
      return expiresAt !== undefined && expiresAt > consumedAt;
    },
  };
}
