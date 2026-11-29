/**
 * 逐行降级（rows.window / rows/range 的 `unreadable` 占位行）与 wire 严格性的边界。
 *
 * 为什么必须有这一条：恢复阶梯的最后一级是 forceSnapshot，而它此前走同一个全帧 schema——
 * 「读不懂一行」等于「读不懂一帧」，一张工具卡多两个键就能让会话永久打不开。这里钉住两件事：
 *   1. 展示路径（display）逐行降级，一行坏掉不影响同帧其余行；
 *   2. wire 路径（deltas）仍然整帧拒绝，丢一条行变更会让投影与权威发散。
 */

import { describe, expect, it } from "vitest";
import {
  conversationRowSchema,
  displayConversationRowSchema,
  isWireConversationRow,
} from "../src/quin-protocol-v4/rows.js";

const base = {
  rowId: 7,
  turnId: "turn-1",
  createdAt: 1_700_000_000_000,
  createdAtSeq: 3,
};

const userInput = { ...base, kind: "userInput", text: "hello", origin: "realUser" };

describe("displayConversationRowSchema", () => {
  it("keeps a readable row exactly as the wire schema parsed it", () => {
    const parsed = displayConversationRowSchema.parse(userInput);
    expect(parsed).toEqual(userInput);
    expect(parsed.kind).toBe("userInput");
  });

  it("degrades a row with an unknown kind instead of rejecting the frame", () => {
    const parsed = displayConversationRowSchema.parse({ ...base, kind: "hologram", payload: 1 });
    expect(parsed).toEqual({ ...base, kind: "unreadable", sourceKind: "hologram" });
  });

  it("degrades a known kind whose closed enum grew (new CLI, old desktop)", () => {
    // turnHeader.origin 是闭集枚举：新 CLI 加一个值，旧桌面读不懂这一行。
    const parsed = displayConversationRowSchema.parse({
      ...base,
      kind: "turnHeader",
      origin: "quantumLaunch",
      state: "running",
      startedAt: base.createdAt,
    });
    expect(parsed).toMatchObject({ kind: "unreadable", sourceKind: "turnHeader", rowId: 7 });
  });

  it("still rejects a row whose envelope itself is broken", () => {
    // rowId/turnId 是身份与排序的锚点，读不懂它们就没有任何可用的位置信息。
    expect(() =>
      displayConversationRowSchema.parse({ kind: "hologram", rowId: "seven" }),
    ).toThrow();
  });

  it("keeps the rest of the window readable when one row is not", () => {
    const rows = [
      userInput,
      { ...base, rowId: 8, kind: "hologram" },
      { ...base, rowId: 9, kind: "userInput", text: "ok", origin: "realUser" },
    ];
    const parsed = rows.map((row) => displayConversationRowSchema.parse(row));
    expect(parsed.map((row) => row.kind)).toEqual(["userInput", "unreadable", "userInput"]);
    expect(parsed.filter(isWireConversationRow).map((row) => row.rowId)).toEqual([7, 9]);
  });
});

describe("conversationRowSchema (wire) stays strict", () => {
  it("rejects an unknown kind — deltas must not silently drop a row change", () => {
    expect(() => conversationRowSchema.parse({ ...base, kind: "hologram" })).toThrow();
  });

  it("rejects a skewed closed enum", () => {
    expect(() =>
      conversationRowSchema.parse({
        ...base,
        kind: "turnHeader",
        origin: "quantumLaunch",
        state: "running",
        startedAt: base.createdAt,
      }),
    ).toThrow();
  });
});
