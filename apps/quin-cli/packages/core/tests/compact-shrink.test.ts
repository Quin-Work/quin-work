import { describe, expect, it } from "vitest";
import {
  KIMI_OVERFLOW_SHRINK_RATIOS,
  isHistorySafeToCompact,
  shrinkEntriesToTokenRatio,
} from "../src/runtime/helpers/compact-shrink.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";

function assistant(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "assistant", content: text } };
}
function user(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "user", content: text }, metadata: { source: "real_user" } };
}

describe("shrinkEntriesToTokenRatio", () => {
  it("比例序列与 Kimi 一致：70% → 50% → 35%", () => {
    expect(KIMI_OVERFLOW_SHRINK_RATIOS).toEqual([0.7, 0.5, 0.35]);
  });

  it("从最老的非 prefix 条目开始丢弃至目标比例，边界落在条目序列上", () => {
    // 10 条等量消息，70% → 丢弃约 3 条
    const entries = Array.from({ length: 10 }, (_, index) => assistant(`m${index}`));
    const result = shrinkEntriesToTokenRatio(entries, 0.7);
    expect(result).toBeDefined();
    expect(result!.droppedEntryCount).toBeGreaterThanOrEqual(2);
    expect(result!.droppedEntryCount).toBeLessThanOrEqual(4);
    // 保留的一定是最新尾部
    expect(result!.entries.at(-1)).toBe(entries.at(-1));
  });

  it("收缩到无法再保留任何条目时返回 undefined", () => {
    const entries = [assistant("only")];
    expect(shrinkEntriesToTokenRatio(entries, 0.35)).toBeUndefined();
  });
});

describe("isHistorySafeToCompact（Kimi historySafeToCompact）", () => {
  it("当前历史以压缩快照为前缀（引用相等）→ 安全", () => {
    const snapshot = [user("q1"), assistant("a1")];
    expect(isHistorySafeToCompact(snapshot, [...snapshot, user("q2")])).toBe(true);
  });

  it("快照中任意条目被替换或移除 → 不安全", () => {
    // 注意：前缀校验是引用相等语义，"截短但保持前缀"必须复用同一 entry 引用
    // 才能成立（brief 原文两次调用 user() 工厂产生不同对象，属于笔误）。
    const q1 = user("q1");
    const snapshot = [q1, assistant("a1")];
    expect(isHistorySafeToCompact(snapshot, [user("q1-edited"), assistant("a1")])).toBe(false);
    expect(isHistorySafeToCompact(snapshot, [assistant("a1")])).toBe(false);
    expect(isHistorySafeToCompact(snapshot, [q1])).toBe(true); // 截短但保持前缀（rewind 语义）→ 视为安全
  });
});
