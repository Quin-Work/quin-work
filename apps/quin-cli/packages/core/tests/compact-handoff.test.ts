// apps/quin-cli/packages/core/tests/compact-handoff.test.ts
import { describe, expect, it } from "vitest";
import {
  HANDOFF_HEAD_BUDGET_TOKENS,
  HANDOFF_TAIL_BUDGET_TOKENS,
  buildHandoffEntries,
  collectRealUserHandoffMessages,
  splitRealUserMessagesByBudget,
} from "../src/compact/handoff.js";
import { realUserRuntimeEntry, legacySyntheticRuntimeEntry } from "./helpers/runtime-entries.js";
import { modelMessageContentToText } from "@quin/contracts";

function realUser(text: string) {
  return realUserRuntimeEntry(text);
}

describe("collectRealUserHandoffMessages", () => {
  it("只收集 source=real_user 的用户消息，按原始顺序", () => {
    const entries = [
      realUser("第一条"),
      legacySyntheticRuntimeEntry("synthetic"),
      realUser("第二条"),
    ];
    const collected = collectRealUserHandoffMessages(entries);
    expect(collected).toHaveLength(2);
    expect(modelMessageContentToText(collected[0]!.entry.message.content)).toBe("第一条");
    expect(modelMessageContentToText(collected[1]!.entry.message.content)).toBe("第二条");
  });

  it("assistant 与 attachment 条目一律跳过", () => {
    const entries = [
      { kind: "attachment", content: "x", metadata: { source: "todo_reminder" } },
      { kind: "message", message: { role: "assistant", content: "hi" } },
      realUser("唯一"),
    ] as const;
    expect(collectRealUserHandoffMessages(entries as never)).toHaveLength(1);
  });
});

describe("splitRealUserMessagesByBudget", () => {
  it("少量消息全部进 tail，无省略", () => {
    const collected = [realUser("a"), realUser("b")].map((entry, index) => ({
      entry,
      index,
      estimatedTokens: 1,
    }));
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: HANDOFF_HEAD_BUDGET_TOKENS,
      tailBudget: HANDOFF_TAIL_BUDGET_TOKENS,
    });
    expect(split.tailMessages).toHaveLength(2);
    expect(split.headMessages).toHaveLength(0);
    expect(split.omittedTokens).toBe(0);
  });

  it("超预算时：老消息进 head、新消息进 tail、中间计入 omittedTokens", () => {
    // 构造 6 条消息，每条约 10_000 tokens；总 60_000 > head(2000)+tail(18000)
    const collected = Array.from({ length: 6 }, (_, index) => ({
      entry: realUser("压".repeat(10_000)),
      index,
      estimatedTokens: 10_000,
    }));
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 18_000,
    });
    expect(split.tailMessages).toHaveLength(1); // 最新一条完整保留
    expect(split.headMessages).toHaveLength(0); // head 预算 2000 < 单条 10000 → 截断保留
    expect(split.omittedTokens).toBe(50_000); // 中间 5 条全部省略
  });

  it("单条超预算的消息在 tail 内被截断并保留开头", () => {
    const collected = [
      { entry: realUser("压".repeat(30_000)), index: 0, estimatedTokens: 30_000 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 18_000,
    });
    expect(split.tailMessages).toHaveLength(1);
    expect(split.tailMessages[0]!.truncatedText.length).toBeLessThan(30_000);
    expect(split.tailMessages[0]!.truncated).toBe(true);
  });

  it("head 预算从最老消息回收，塞不下的进 omitted", () => {
    // head 2000 可容纳 2 条 800-token 消息；tail 1000 恰好收 1 条 1000-token 最新消息；中间省略
    // （预算数据勘误：tail 预算须在收下最新一条后不足以再收次新一条，
    //  才能与本用例断言的 head=2/tail=1/omitted=1000 切分形态一致）
    const collected = [
      { entry: realUser("a".repeat(3200)), index: 0, estimatedTokens: 800 },
      { entry: realUser("a".repeat(3200)), index: 1, estimatedTokens: 800 },
      { entry: realUser("a".repeat(4000)), index: 2, estimatedTokens: 1000 },
      { entry: realUser("a".repeat(4000)), index: 3, estimatedTokens: 1000 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 1_000,
    });
    expect(split.headMessages).toHaveLength(2);
    expect(split.tailMessages).toHaveLength(1);
    expect(split.omittedTokens).toBe(1000);
  });
});

describe("buildHandoffEntries", () => {
  it("输出 head + elision attachment + tail 的 entry 序列", () => {
    const collected = [
      { entry: realUser("老消息"), index: 0, estimatedTokens: 3 },
      { entry: realUser("中消息"), index: 1, estimatedTokens: 4 },
      { entry: realUser("新消息"), index: 2, estimatedTokens: 3 },
    ];
    // （预算数据勘误：预算取 4 时最新消息收进 tail 后剩余 1，不足再收中间 4-token 消息，
    //  head 同理收下最老一条后停止，才能得到 head + elision + tail 的三段形态）
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 4,
      tailBudget: 4,
    });
    const entries = buildHandoffEntries(split);
    // head(老消息) + elision + tail(新消息)；中消息省略
    expect(entries).toHaveLength(3);
    const kinds = entries.map((entry) => ("message" in entry ? "message" : "attachment"));
    expect(kinds).toEqual(["message", "attachment", "message"]);
  });

  it("无省略时不插入 elision attachment", () => {
    const collected = [{ entry: realUser("唯一"), index: 0, estimatedTokens: 3 }];
    const entries = buildHandoffEntries(
      splitRealUserMessagesByBudget(collected, {
        headBudget: 100,
        tailBudget: 100,
      }),
    );
    expect(entries).toHaveLength(1);
    expect("message" in entries[0]!).toBe(true);
  });
});

// 以下为本任务自审补充用例（brief 用例之外，覆盖任务自审清单要求的边界）。
describe("自审补充边界", () => {
  it("空数组输入返回空切分，buildHandoffEntries 输出空序列", () => {
    const split = splitRealUserMessagesByBudget([], {
      headBudget: HANDOFF_HEAD_BUDGET_TOKENS,
      tailBudget: HANDOFF_TAIL_BUDGET_TOKENS,
    });
    expect(split.headMessages).toHaveLength(0);
    expect(split.tailMessages).toHaveLength(0);
    expect(split.omittedTokens).toBe(0);
    expect(buildHandoffEntries(split)).toHaveLength(0);
  });

  it("head 预算恰好用满时仍完整收纳（<= 语义）", () => {
    const collected = [
      { entry: realUser("a".repeat(3200)), index: 0, estimatedTokens: 800 },
      { entry: realUser("a".repeat(3200)), index: 1, estimatedTokens: 800 },
      { entry: realUser("b".repeat(2000)), index: 2, estimatedTokens: 500 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 1_600,
      tailBudget: 500,
    });
    // tail 收下最新 500 后预算归零；head 恰好 800+800=1600 用满收下前两条
    expect(split.headMessages).toHaveLength(2);
    expect(split.tailMessages).toHaveLength(1);
    expect(split.omittedTokens).toBe(0);
  });

  it("截断消息只把丢弃部分计入 omittedTokens，不重复计全文", () => {
    const collected = [
      { entry: realUser("压".repeat(30_000)), index: 0, estimatedTokens: 30_000 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 18_000,
    });
    expect(split.tailMessages[0]!.truncated).toBe(true);
    // 全文 30000：tail 以 18000 截断展示，仅被丢弃的 12000 计入省略
    expect(split.omittedTokens).toBe(12_000);
  });

  it("防御分支：截断后退化为空串的 kept 消息整条丢弃并计入省略", () => {
    const entries = buildHandoffEntries({
      headMessages: [],
      tailMessages: [
        { entry: realUser("x"), index: 0, estimatedTokens: 5, truncatedText: "", truncated: true },
      ],
      omittedTokens: 0,
    });
    // 空截断消息被整条丢弃 → 只剩 elision attachment（省略量并入 5 tokens）
    expect(entries).toHaveLength(1);
    expect("kind" in entries[0]! && entries[0]!.kind === "attachment").toBe(true);
  });
});
