/**
 * 推送的持久化状态：**订阅列表**与 **VAPID 签名密钥**（PRD-Quin-Work.md FR-8 的推送部分）。
 *
 * 为什么放文件而不是数据库：这两样都极小（一条订阅 ~200 字节，一把密钥 ~120 字节）、
 * 只在启动与注册时读写、且**与业务表无关**。走 sqlite 意味着一次 schema 迁移与回滚策略，
 * 而收益只是"统一"——这里按能力账本（`capability-latency-persistence`）的先例走文件。
 *
 * 四条口径，都是"错了会静默坏事"的地方：
 *
 * 1. **私钥只写 0600**，并且**永不进日志**（本模块不记录任何密钥内容）。
 * 2. **坏数据只丢那一条**：某条订阅缺字段就跳过它，不因为一条坏数据把整份订阅清空。
 * 3. **整份读不出来时按空处理**（首次部署/文件被截断），但要如实告诉调用方"读失败了"，
 *    不能假装"本来就没有订阅"。
 * 4. **密钥文件坏了就重新生成**——旧公钥签发的受限订阅本来就已经失效，
 *    继续用一把读不出来的密钥只会让所有发送失败。重新生成时**必须上报**（`onRegenerate`），
 *    因为这意味着用户需要重新开启一次通知。
 */

import { randomBytes } from "node:crypto";
import { createECDH } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { decodeBase64Url, encodeBase64Url, padP256PrivateKey } from "./webPushEncryption.js";
import { generateVapidKeys, type VapidKeys } from "./webPushVapid.js";
import type { WebPushSubscription } from "./webPushSender.js";

/** 订阅文件与密钥文件名（放在 `getAppConfigDir()` 下）。 */
export const WEB_PUSH_SUBSCRIPTIONS_FILE_NAME = "web-push-subscriptions.json";
export const WEB_PUSH_VAPID_FILE_NAME = "web-push-vapid.json";

/** 订阅数量上限：防止被反复注册撑爆文件（超限时丢**最早**的）。 */
const MAX_SUBSCRIPTIONS = 200;
/** 文件格式版本：将来改结构时用它决定"认不认"。 */
const FORMAT_VERSION = 1;

export interface StoredWebPushSubscription extends WebPushSubscription {
  readonly createdAt: number;
}

export interface WebPushStore {
  /** 最近一次读取是否失败（读失败时列表为空，但调用方需要知道区别）。 */
  readonly lastReadError?: string | undefined;
  list(): readonly StoredWebPushSubscription[];
  remove(endpoint: string): void;
  upsert(subscription: WebPushSubscription): void;
}

interface StoreFileIo {
  readonly readFile?: ((path: string) => string | undefined) | undefined;
  readonly writeFile?: ((path: string, contents: string) => void) | undefined;
}

function defaultReadFile(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

/** 原子写：先写临时文件再改名，避免"写到一半被 kill"留下半个 JSON。 */
function defaultWriteFile(path: string, contents: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  writeFileSync(temporary, contents, { mode: 0o600 });
  renameSync(temporary, path);
}

interface PersistedStore {
  readonly subscriptions: readonly StoredWebPushSubscription[];
  readonly version: number;
}

/** 逐条校验：形状不对就丢这一条（口径 2）。 */
function parseSubscription(value: unknown): StoredWebPushSubscription | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const candidate = value as {
    createdAt?: unknown;
    endpoint?: unknown;
    keys?: { auth?: unknown; p256dh?: unknown } | undefined;
  };
  if (
    typeof candidate.endpoint !== "string" ||
    typeof candidate.keys?.auth !== "string" ||
    typeof candidate.keys?.p256dh !== "string"
  ) {
    return undefined;
  }
  return {
    createdAt: typeof candidate.createdAt === "number" ? candidate.createdAt : 0,
    endpoint: candidate.endpoint,
    keys: { auth: candidate.keys.auth, p256dh: candidate.keys.p256dh },
  };
}

/**
 * 文件型订阅存储。构造时读一次；每次改动同步落盘（改动频率 = 用户点开关，不是热路径）。
 */
export function createFileWebPushStore(
  input: { readonly filePath: string; readonly now?: (() => number) | undefined } & StoreFileIo,
): WebPushStore {
  const readFile = input.readFile ?? defaultReadFile;
  const writeFile = input.writeFile ?? defaultWriteFile;
  const now = input.now ?? Date.now;

  let lastReadError: string | undefined;
  const byEndpoint = new Map<string, StoredWebPushSubscription>();

  const raw = readFile(input.filePath);
  if (raw !== undefined && raw.trim() !== "") {
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedStore>;
      if (parsed.version !== FORMAT_VERSION) {
        lastReadError = `不认识的格式版本：${String(parsed.version)}`;
      } else {
        for (const entry of parsed.subscriptions ?? []) {
          const subscription = parseSubscription(entry);
          if (subscription) byEndpoint.set(subscription.endpoint, subscription);
        }
      }
    } catch (error) {
      // 整份读不出来 → 按空处理，但如实记录（口径 3）。
      lastReadError = `订阅文件解析失败：${error instanceof Error ? error.message : String(error)}`;
    }
  }

  const persist = (): void => {
    const payload: PersistedStore = {
      subscriptions: [...byEndpoint.values()],
      version: FORMAT_VERSION,
    };
    try {
      writeFile(input.filePath, `${JSON.stringify(payload, null, 2)}\n`);
    } catch {
      // 落盘失败不该让"注册"整体失败：内存里仍然是可用的，下次改动会再试一次。
    }
  };

  return {
    get lastReadError() {
      return lastReadError;
    },
    list: () => [...byEndpoint.values()],
    remove(endpoint) {
      if (!byEndpoint.delete(endpoint)) return;
      persist();
    },
    upsert(subscription) {
      // 同一 endpoint 重复注册是常态（用户重复点"开启通知"）：以最新一次为准。
      byEndpoint.set(subscription.endpoint, { ...subscription, createdAt: now() });
      while (byEndpoint.size > MAX_SUBSCRIPTIONS) {
        // 超限丢最早的：新订阅更可能对应还活着的设备。
        const oldest = [...byEndpoint.values()].reduce((a, b) =>
          a.createdAt <= b.createdAt ? a : b,
        );
        byEndpoint.delete(oldest.endpoint);
      }
      persist();
    },
  };
}

export interface LoadVapidKeysResult {
  readonly keys: VapidKeys;
  /** 是否因为文件缺失/损坏而**重新生成**——调用方据此提示"需要重新开启通知"。 */
  readonly regenerated: boolean;
}

/**
 * 读取（必要时生成并持久化）VAPID 签名密钥。
 *
 * 生成时机是**首次需要时**，而不是启动时：没有推送订阅的部署不该多出两个密钥文件。
 */
export function loadOrCreateVapidKeys(
  input: {
    readonly filePath: string;
    readonly generate?: (() => VapidKeys) | undefined;
    /** 重新生成时的上报钩子（口径 4）。 */
    readonly onRegenerate?: ((reason: string) => void) | undefined;
  } & StoreFileIo,
): LoadVapidKeysResult {
  const readFile = input.readFile ?? defaultReadFile;
  const writeFile = input.writeFile ?? defaultWriteFile;
  const generate = input.generate ?? generateVapidKeys;

  const raw = readFile(input.filePath);
  if (raw !== undefined && raw.trim() !== "") {
    try {
      const parsed = JSON.parse(raw) as {
        privateKey?: unknown;
        publicKey?: unknown;
        version?: unknown;
      };
      if (typeof parsed.privateKey === "string" && typeof parsed.publicKey === "string") {
        const keys = {
          privateKey: decodeBase64Url(parsed.privateKey),
          publicKey: decodeBase64Url(parsed.publicKey),
        };
        if (
          keys.privateKey.length === 32 &&
          keys.publicKey.length === 65 &&
          keys.publicKey[0] === 0x04
        ) {
          return { keys, regenerated: false };
        }
        input.onRegenerate?.("密钥文件里的内容不是合法的 P-256 密钥对");
      } else {
        input.onRegenerate?.("密钥文件缺字段");
      }
    } catch (error) {
      input.onRegenerate?.(
        `密钥文件解析失败：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const keys = generate();
  writeFile(
    input.filePath,
    `${JSON.stringify(
      {
        privateKey: encodeBase64Url(keys.privateKey),
        publicKey: encodeBase64Url(keys.publicKey),
        version: FORMAT_VERSION,
      },
      null,
      2,
    )}\n`,
  );
  return { keys, regenerated: raw !== undefined && raw.trim() !== "" };
}

/** 默认路径：`{appConfigDir}/web-push-*.json`。 */
export function resolveWebPushPaths(appConfigDir: string): {
  readonly subscriptionsFilePath: string;
  readonly vapidKeysFilePath: string;
} {
  return {
    subscriptionsFilePath: join(appConfigDir, WEB_PUSH_SUBSCRIPTIONS_FILE_NAME),
    vapidKeysFilePath: join(appConfigDir, WEB_PUSH_VAPID_FILE_NAME),
  };
}

/** 只是给调用方一个"文件在不在"的判断（诊断用），不读内容。 */
export function webPushStateExists(paths: {
  readonly subscriptionsFilePath: string;
  readonly vapidKeysFilePath: string;
}): {
  readonly subscriptions: boolean;
  readonly vapidKeys: boolean;
} {
  return {
    subscriptions: existsSync(paths.subscriptionsFilePath),
    vapidKeys: existsSync(paths.vapidKeysFilePath),
  };
}

/** 测试辅助：生成一个只活在内存里的 VAPID 密钥（不落盘）。 */
export function createEphemeralVapidKeys(): VapidKeys {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  // 同上：私钥必须定长 32 字节（`getPrivateKey()` 在标量首字节为 0 时只给 31 字节）。
  return { privateKey: padP256PrivateKey(ecdh.getPrivateKey()), publicKey: ecdh.getPublicKey() };
}
