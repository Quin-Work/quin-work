// apps/quin-cli/packages/core/tests/compact-post-compact-layout.test.ts

// Kimi 复刻（Task 6）：压缩后重建的 provider 上下文布局测试。
// 固定布局：[context prefix] → [handoff 保留的真实用户消息] → [摘要] → [preserved] → [reminders]。
import { describe, expect, it } from "vitest";
import { buildPostCompactRuntimeEntries } from "../src/runtime/helpers/compact.js";
import { realUserRuntimeEntry, legacySyntheticRuntimeEntry } from "./helpers/runtime-entries.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";

function summaryEntry(): RuntimeMessageEntry {
  return legacySyntheticRuntimeEntry("SUMMARY-TEXT");
}

describe("buildPostCompactRuntimeEntries（Kimi 布局）", () => {
  it("handoffEntries 插在摘要消息之前", () => {
    const activeEntries = [
      realUserRuntimeEntry("旧问题一"),
      { kind: "message", message: { role: "assistant", content: "回答" } },
      realUserRuntimeEntry("旧问题二"),
    ] as RuntimeMessageEntry[];
    const handoff = [realUserRuntimeEntry("旧问题一")];
    const result = buildPostCompactRuntimeEntries(activeEntries, summaryEntry(), {
      handoffEntries: handoff,
      preservedEntries: [],
      postCompactReminderEntries: [],
    });
    const roles = result.map((entry) =>
      "message" in entry ? entry.message.content : `attachment:${entry.content}`,
    );
    expect(roles[0]).toContain("旧问题一");
    expect(roles[1]).toContain("SUMMARY-TEXT");
    expect(result).toHaveLength(2);
  });

  it("reminders 全部位于摘要之后", () => {
    const result = buildPostCompactRuntimeEntries(
      [realUserRuntimeEntry("q")],
      summaryEntry(),
      {
        handoffEntries: [],
        preservedEntries: [],
        postCompactReminderEntries: [
          { kind: "attachment", content: "r1", metadata: { source: "compaction_continuation" } },
        ] as RuntimeMessageEntry[],
      },
    );
    const last = result.at(-1)!;
    expect("content" in last && last.content).toContain("r1");
  });

  it("context prefix 仍在最前（兼容原行为）", () => {
    const prefix = {
      kind: "attachment" as const,
      content: "PREFIX",
      metadata: { source: "context_prefix" as const },
    };
    const result = buildPostCompactRuntimeEntries([prefix, realUserRuntimeEntry("q")], summaryEntry(), {
      handoffEntries: [],
      preservedEntries: [],
      postCompactReminderEntries: [],
    });
    expect(result[0]).toEqual(prefix);
  });
});
