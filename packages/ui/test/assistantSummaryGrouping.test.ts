import { describe, expect, it } from "vitest";
import type {
  AssistantWorkRow,
  ConversationAssistantWorkRenderItem,
} from "@/v4/conversationTurnRenderUnits.js";
import type { ReasoningRow, ToolCallRow } from "@quin/shared/quin-protocol-v4";
import {
  formatAssistantSummaryStatistics,
  getAssistantSummaryToolCategory,
  groupConsecutiveAssistantSummaries,
} from "@/v4/conversationAssistantWorkItems.js";

/**
 * 跨类型摘要分组（ZCode v3.18「恒定分组」）的纯函数契约：
 * - 连续「思考 + Explore/Run/Change」合成一段摘要；正文、Subagent、未归类工具是断点；
 * - 统计按类别计数：explore/run 计调用次数，change 计去重文件数，无路径的修改单列「路径未知」；
 * - 没有任何可统计项时退化为「思考」，保证摘要行永远有文案。
 */

function reasoning(rowId: number): ReasoningRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000 + rowId,
    createdAtSeq: rowId,
    kind: "reasoning",
    state: "complete",
    text: `reasoning-${rowId}`,
  };
}

function toolCall(
  rowId: number,
  toolName: string,
  input: unknown,
  overrides: Partial<ToolCallRow> = {},
): ToolCallRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000 + rowId,
    createdAtSeq: rowId,
    kind: "toolCall",
    toolCallId: `tool-${rowId}`,
    toolName,
    status: "success",
    input,
    inputText: JSON.stringify(input),
    ...overrides,
  };
}

function rowItem(row: AssistantWorkRow, key = `row-${row.rowId}`): ConversationAssistantWorkRenderItem {
  return { kind: "row", key, row };
}

const INTL = {
  formatMessage: ({ id }: { id: string }, values?: Record<string, string>) => {
    if (values?.count !== undefined) return `${id}#${values.count}`;
    return id;
  },
};

describe("getAssistantSummaryToolCategory", () => {
  it("按工具家族归类，未归类工具与待审批工具不入摘要", () => {
    expect(getAssistantSummaryToolCategory(toolCall(1, "Read", { path: "a.ts" }))).toBe("explore");
    expect(getAssistantSummaryToolCategory(toolCall(2, "Bash", { command: "ls" }))).toBe("run");
    expect(getAssistantSummaryToolCategory(toolCall(3, "Write", { file_path: "a.ts" }))).toBe(
      "change",
    );
    expect(getAssistantSummaryToolCategory(toolCall(4, "TodoWrite", { todos: [] }))).toBe(null);
    expect(
      getAssistantSummaryToolCategory(
        toolCall(5, "Bash", { command: "ls" }, { status: "pendingApproval" }),
      ),
    ).toBe(null);
  });
});

describe("groupConsecutiveAssistantSummaries", () => {
  it("把连续的思考与工具行合并成同一组，组 key 取首项", () => {
    const items = [
      rowItem(reasoning(1)),
      rowItem(toolCall(2, "Read", { path: "a.ts" })),
      rowItem(toolCall(3, "Bash", { command: "ls" })),
    ];

    expect(groupConsecutiveAssistantSummaries(items)).toEqual([
      { key: "row-1", items: [items[0], items[1], items[2]] },
    ]);
  });

  it("未归类工具是断点，前后各自成组", () => {
    const items = [
      rowItem(toolCall(1, "Read", { path: "a.ts" })),
      rowItem(toolCall(2, "TodoWrite", { todos: [] })),
      rowItem(toolCall(3, "Bash", { command: "ls" })),
    ];

    expect(groupConsecutiveAssistantSummaries(items).map((group) => group.key)).toEqual([
      "row-1",
      "row-2",
      "row-3",
    ]);
  });

  it("子代理调用是断点，不与前后摘要合并", () => {
    const agentItem: ConversationAssistantWorkRenderItem = {
      kind: "agentToolCall",
      key: "agent-1",
      row: toolCall(1, "Agent", { prompt: "分析" }),
      subagentRow: {
        rowId: 2,
        turnId: "turn-1",
        createdAt: 1_700_000_000_002,
        createdAtSeq: 2,
        kind: "subagent",
        subagentType: "Explore",
        status: "running",
        summaryText: "分析中",
        childSessionId: "child-1",
      },
    };
    const items: ConversationAssistantWorkRenderItem[] = [
      rowItem(reasoning(3)),
      agentItem,
      rowItem(reasoning(4)),
    ];

    const groups = groupConsecutiveAssistantSummaries(items);
    expect(groups.map((group) => group.key)).toEqual(["row-3", "agent-1", "row-4"]);
    expect(groups[1]?.items).toEqual([agentItem]);
  });
});

describe("formatAssistantSummaryStatistics", () => {
  it("按类别计数并复用 one/other 键，用分隔符拼接", () => {
    const items = [
      rowItem(toolCall(1, "Read", { path: "a.ts" })),
      rowItem(toolCall(2, "Bash", { command: "ls" })),
      rowItem(toolCall(3, "Bash", { command: "pwd" })),
    ];

    expect(formatAssistantSummaryStatistics(items, INTL)).toBe(
      "chat.summaryGroup.explore.one#1chat.summaryGroup.separatorchat.summaryGroup.run.other#2",
    );
  });

  it("完成态使用 completed 键", () => {
    const items = [rowItem(toolCall(1, "Read", { path: "a.ts" }))];

    expect(formatAssistantSummaryStatistics(items, INTL, undefined, true)).toBe(
      "chat.summaryGroup.explore.completed.one#1",
    );
  });

  it("没有路径的修改单列「路径未知」", () => {
    const items = [rowItem(toolCall(1, "Edit", { old_string: "a", new_string: "b" }))];

    expect(formatAssistantSummaryStatistics(items, INTL)).toBe(
      "chat.summaryGroup.unresolved.one#1",
    );
  });

  it("没有任何可统计项时退化为「思考」", () => {
    expect(formatAssistantSummaryStatistics([rowItem(reasoning(1))], INTL)).toBe(
      "chat.summaryGroup.reasoning",
    );
  });
});
