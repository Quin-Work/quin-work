import type { ConversationRow, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";

// 空闲超过该阈值后视为断流：清空样本，或读取时直接返回 null。
const MAX_IDLE_MS = 2_000;
// 估算窗口下限，避免首个增量把速率放大成噪声。
const MIN_WINDOW_MS = 200;

interface Sample {
  at: number;
  characters: number;
}

/**
 * 流式速度估算器：按当前轮次已产生的可见字符数增量，估算每秒字符数（cps）。
 *
 * - ingest 接收当前会话行快照（可含历史轮），以「最后一个 turnHeader」判定当前轮；
 * - 只统计当前 turnId 下 assistantText / reasoning 的文本长度，终态即清空，read 返回 null；
 * - turnId 变化视为新一轮，重新计时；
 * - 长时间无增量视为断流，read 返回 null。
 *
 * 纯逻辑模块，不依赖 React；now 注入便于测试。
 */
export function createStreamRateTracker(now: () => number = () => performance.now()) {
  let turnId: string | null = null;
  let samples: Sample[] = [];
  // 按行对象身份缓存字符数：行做了结构共享（conversationRowSharing），
  // 未变更行跨快照保持同一对象，因此只对变化的行重算，避免逐 token 全量拆分文本。
  const characterCache = new WeakMap<ConversationRow, number>();

  // 清空全部状态，回到「尚未开始」。
  function reset(): void {
    turnId = null;
    samples = [];
  }

  // 按码点计数（语义等价于 Array.from(text).length），但不分配中间数组。
  function countCharacters(text: string): number {
    let count = 0;
    for (const _ of text) count += 1;
    return count;
  }

  // 取文本行的字符数，命中缓存时直接复用；缓存随行对象回收。
  function charactersOf(row: ConversationRow & { text: string }): number {
    let cached = characterCache.get(row);
    if (cached === undefined) {
      cached = countCharacters(row.text);
      characterCache.set(row, cached);
    }
    return cached;
  }

  // 吃进一次行快照，仅在字符数变化时落样本，避免同一内容重复采样。
  function ingest(rows: readonly ConversationRow[]): void {
    // 快照可含历史已完成轮：倒扫取最后一个 turnHeader，才是当前进行中的轮。
    let header: TurnHeaderRow | null = null;
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const row = rows[i];
      if (row?.kind === "turnHeader") {
        header = row;
        break;
      }
    }
    if (!header) return reset();
    const complete =
      header.state === "completedSuccess" ||
      header.state === "completedInterrupted" ||
      header.state === "failed";
    if (complete || header.turnId !== turnId) {
      reset();
      if (complete) return;
      turnId = header.turnId;
    }
    let characters = 0;
    for (const row of rows) {
      if (row.turnId !== turnId) continue;
      if (row.kind === "assistantText" || row.kind === "reasoning") {
        characters += charactersOf(row);
      }
    }
    const at = now();
    const last = samples[samples.length - 1];
    // 长时间无更新后恢复：无论字符是否变化，都以当前点为新窗口起点，空档不计入速率。
    if (last && at - last.at > MAX_IDLE_MS) {
      samples = [{ at, characters }];
      return;
    }
    if (!last || last.characters !== characters) {
      samples.push({ at, characters });
      // 裁剪窗口：保留「窗口外最近一个样本」作分母 + 窗口内全部样本，
      // 使速率只覆盖最近约 MAX_IDLE_MS 的增量，同时始终有可用的起点。
      while (samples.length > 2 && samples[1]!.at < at - MAX_IDLE_MS) samples.shift();
    }
  }

  // 返回当前速率（字符/秒，保留一位小数）；无法估算时返回 null。
  function read(): number | null {
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (!first || !last || first === last) return null;
    const at = now();
    if (at - last.at > MAX_IDLE_MS) return null;
    const elapsed = at - first.at;
    if (elapsed < MIN_WINDOW_MS) return null;
    return Math.round(((last.characters - first.characters) * 1000 * 10) / elapsed) / 10;
  }

  return { ingest, read, reset };
}
