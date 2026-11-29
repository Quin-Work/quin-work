import { describe, expect, it } from "vitest";
import type { NodeReplRequestMeta } from "@quin/core/repl";
import { createNoProgressGuard } from "../src/no-progress-guard.js";

function meta(turnId = "turn-1", sessionId = "session-1"): NodeReplRequestMeta {
  return { session_id: sessionId, turn_id: turnId } as unknown as NodeReplRequestMeta;
}

function result(text: string) {
  return { content: [{ type: "text" as const, text }], isError: false };
}

describe("node_repl 无进展守卫", () => {
  it("连续同一段代码到第 5 次时提示 same_call", () => {
    const guard = createNoProgressGuard();
    const code = "await page.click('a')";
    // 每次结果都不同：排除结果维度，只验证调用维度。
    const hints = Array.from({ length: 5 }, (_unused, index) =>
      guard.observe({ requestMeta: meta(), code, result: result(`r${index}`) }),
    );

    expect(hints.slice(0, 4).every((hint) => hint === undefined)).toBe(true);
    expect(hints[4]).toMatchObject({ kind: "same_call", count: 5 });
    expect(hints[4]?.text).toContain("[node_repl]");
    // 文案只授权结束，不要求换做法。
    expect(hints[4]?.text).toContain("You may end this turn.");
  });

  it("结果连续不变到第 10 次时提示 no_progress（代码每次不同）", () => {
    const guard = createNoProgressGuard();
    let lastHint;
    for (let index = 0; index < 10; index++) {
      lastHint = guard.observe({
        requestMeta: meta(),
        code: `const x = ${index}`,
        result: result("same"),
      });
    }

    expect(lastHint).toMatchObject({ kind: "no_progress", count: 10 });
  });

  it("同一 turn 内调用总量到 30 次时提示 call_volume", () => {
    const guard = createNoProgressGuard();
    let lastHint;
    for (let index = 0; index < 30; index++) {
      lastHint = guard.observe({
        requestMeta: meta(),
        code: `call${index}`,
        result: result(`r${index}`),
      });
    }

    expect(lastHint).toMatchObject({ kind: "call_volume", count: 30 });
  });

  it("换 turn 后重新计数", () => {
    const guard = createNoProgressGuard();
    const code = "await page.click('a')";
    for (let index = 0; index < 4; index++) {
      guard.observe({ requestMeta: meta("turn-1"), code, result: result(`r${index}`) });
    }

    // 新 turn 的第一次不应该命中（计数从 1 重新开始）。
    expect(
      guard.observe({ requestMeta: meta("turn-2"), code, result: result("fresh") }),
    ).toBeUndefined();
  });

  it("没有 turn_id 时不做统计", () => {
    const guard = createNoProgressGuard();
    const bare = { session_id: "session-1" } as unknown as NodeReplRequestMeta;

    expect(guard.observe({ requestMeta: bare, code: "1", result: result("1") })).toBeUndefined();
  });
});
