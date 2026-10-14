/**
 * Host 出网记录（PRD-Luan-Work.md FR-3.9 隐私仪表盘的**数据层**）。
 *
 * 这一层只解决一件事：把"这台机器刚刚往外发了什么、有没有被拦"记成**可读、有界、不落盘**的一小段历史。
 * 读取通道（Host → 渲染层）与设置页的展示是后面两层的事——先让记录真的存在。
 *
 * 三条隐私边界（这是本文件最要紧的部分，改动前先读）：
 * 1. **只记 host**，不记完整 URL：query 里常年带 token / 预签名参数（对象存储、回调地址都是）；
 * 2. **不记请求头、不记 body**：诊断不需要它们，记了就是把凭据留在内存里；
 * 3. **进程内环形缓冲 + 固定容量**，不写盘、不进遥测：它是"看一眼最近发生了什么"，不是审计日志。
 *    真要审计，仓库里另有 journal 那套（追加式 NDJSON、可导出）——不要把这两件事混起来。
 */

/** 默认容量：够看清"刚才那一串请求"，又不至于把内存当成日志文件用。 */
export const NETWORK_ACTIVITY_MAX_ENTRIES = 200;

export type NetworkActivityReason = "loopback" | "allowlisted" | "offline_blocked" | "unrestricted";

export interface NetworkActivityEntry {
  /** 记录时刻（epoch 毫秒）。 */
  atMs: number;
  /** 目标主机（含端口，不含路径与 query）。 */
  host: string;
  /** HTTP 方法（GET / POST …）。 */
  method: string;
  decision: "allowed" | "blocked";
  reason: NetworkActivityReason;
}

/**
 * 从 URL 里取出**只含主机**的目标串。
 *
 * 非法或非 http(s) 的输入返回空串——调用方据此跳过记录：`file:` / `data:` 不出网，
 * 把它们记进出网历史只会让这份历史失真。
 */
export function describeNetworkHost(url: string | URL): string {
  try {
    const parsed = typeof url === "string" ? new URL(url) : url;
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return parsed.host.toLowerCase();
  } catch {
    return "";
  }
}

export interface NetworkActivityLog {
  /** 记录一条；超出容量时挤掉最旧的一条。 */
  record(entry: NetworkActivityEntry): void;
  /** 快照：**最新的在前**，且是副本（调用方改不动内部状态）。 */
  snapshot(): readonly NetworkActivityEntry[];
  size(): number;
  clear(): void;
}

export function createNetworkActivityLog(
  options: { maxEntries?: number } = {},
): NetworkActivityLog {
  const maxEntries = Math.max(1, Math.floor(options.maxEntries ?? NETWORK_ACTIVITY_MAX_ENTRIES));
  // 环形缓冲：写指针前进、满了覆盖最旧的一条——不需要 shift()（那在 200 条量级上无所谓，
  // 但语义上"覆盖最旧"比"删头插尾"更贴切，也不会在快照时复制整个数组两次）。
  const entries: NetworkActivityEntry[] = [];
  let nextIndex = 0;

  return {
    record(entry) {
      const normalized: NetworkActivityEntry = { ...entry };
      if (entries.length < maxEntries) {
        entries.push(normalized);
        return;
      }
      entries[nextIndex] = normalized;
      nextIndex = (nextIndex + 1) % maxEntries;
    },
    snapshot() {
      if (entries.length < maxEntries) {
        return [...entries].reverse().map((entry) => ({ ...entry }));
      }
      const ordered: NetworkActivityEntry[] = [];
      for (let offset = 0; offset < entries.length; offset += 1) {
        const index = (nextIndex - 1 - offset + entries.length) % entries.length;
        const entry = entries[index];
        if (entry) ordered.push({ ...entry });
      }
      return ordered;
    },
    size() {
      return entries.length;
    },
    clear() {
      entries.length = 0;
      nextIndex = 0;
    },
  };
}

/**
 * 进程级默认日志。
 *
 * 为什么是全局单例：Host 是**一个进程**，出网点也是**一个**（`nodeApiNetwork` 的 fetch）。
 * 让每个 transport 各持一份，读取通道就得先找到"哪一个 transport"，而它们的生命周期与窗口/连接绑定，
 * 结果是"刚被拦的那次请求查不到"。单例把这个问题消掉。
 */
let defaultLog: NetworkActivityLog | undefined;

export function getNetworkActivityLog(): NetworkActivityLog {
  defaultLog ??= createNetworkActivityLog();
  return defaultLog;
}
