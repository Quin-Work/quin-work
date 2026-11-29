import { describe, expect, it } from "vitest";
import type {
  ConversationRow,
  ReasoningRow,
  SubagentRow,
  ToolCallRow,
} from "@quin/shared/quin-protocol-v4";
import { buildAssistantWorkRenderItems } from "@/v4/conversationAssistantWorkItems.js";

/**
 * 工作项投影（ZCode v3.18 起）只做「行序 + 可见性 + 子代理配对」，
 * 不再按家族聚合：连续同类工具各自保留原始行，跨类型合并交给
 * `groupConsecutiveAssistantSummaries`（见 assistantSummaryGrouping.test.ts）。
 */

const SHOW_ALL_REASONING = { messageStreamShowReasoning: true } as const;

function buildRenderItems(
  rows: Parameters<typeof buildAssistantWorkRenderItems>[0],
  reasoningVisibility: Parameters<typeof buildAssistantWorkRenderItems>[1] = SHOW_ALL_REASONING,
) {
  return buildAssistantWorkRenderItems(rows, reasoningVisibility);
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

function subagent(rowId: number, overrides: Partial<SubagentRow> = {}): SubagentRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000 + rowId,
    createdAtSeq: rowId,
    kind: "subagent",
    subagentType: "Explore",
    status: "running",
    summaryText: "正在分析工作区",
    childSessionId: `child-session-${rowId}`,
    ...overrides,
  };
}

function reasoning(rowId: number, overrides: Partial<ReasoningRow> = {}): ReasoningRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000 + rowId,
    createdAtSeq: rowId,
    kind: "reasoning",
    state: "complete",
    text: `reasoning-${rowId}`,
    ...overrides,
  };
}

function assistantText(rowId: number, text = `text-${rowId}`): ConversationRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000 + rowId,
    createdAtSeq: rowId,
    kind: "assistantText",
    text,
  } as ConversationRow;
}

describe("buildAssistantWorkRenderItems", () => {
  it("连续同类工具各自保留原始行，不再按家族聚合", () => {
    const items = buildRenderItems([
      toolCall(1, "Read", { path: "package.json" }),
      toolCall(2, "Grep", { pattern: "group" }),
      toolCall(3, "Bash", { command: "pnpm test" }),
      toolCall(4, "Bash", { command: "pnpm lint" }),
      toolCall(5, "Write", { file_path: "src/a.ts", content: "a" }),
    ]);

    expect(items.map((item) => item.kind)).toEqual(["row", "row", "row", "row", "row"]);
    expect(items.map((item) => (item.kind === "row" ? item.row.rowId : null))).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it("保留正文行与工具行的原始先后顺序", () => {
    const items = buildRenderItems([
      reasoning(1),
      assistantText(2),
      toolCall(3, "Read", { path: "a.ts" }),
      assistantText(4),
    ]);

    expect(items.map((item) => (item.kind === "row" ? item.row.rowId : null))).toEqual([
      1, 2, 3, 4,
    ]);
  });

  it("思考行按流式开关投影：关闭时只保留本轮第一条", () => {
    const rows = [reasoning(1), reasoning(2), reasoning(3)];

    expect(buildRenderItems(rows).map((item) => item.kind)).toEqual(["row", "row", "row"]);
    expect(
      buildRenderItems(rows, {
        messageStreamShowReasoning: false,
        messageStreamFirstReasoningRowId: 1,
      }).map((item) => (item.kind === "row" ? item.row.rowId : null)),
    ).toEqual([1]);
  });

  it("流式中但还没有正文的思考行不投影", () => {
    const items = buildRenderItems([reasoning(1, { state: "streaming", text: "" })]);

    expect(items).toEqual([]);
  });

  it("待办只在显式开启时投影", () => {
    const rows = [toolCall(1, "TodoWrite", { todos: [] }), toolCall(2, "Read", { path: "a.ts" })];

    expect(buildRenderItems(rows).map((item) => item.kind)).toEqual(["row"]);
    expect(
      buildRenderItems(rows, {
        messageStreamShowReasoning: true,
        messageStreamShowTodos: true,
      }).map((item) => item.kind),
    ).toEqual(["row", "row"]);
  });

  it("运行中尚未拿到命令的 shell 延迟到命令到达后再投影", () => {
    const waiting = toolCall(1, "Bash", undefined, { status: "running" });
    const items = buildRenderItems([waiting, toolCall(2, "Read", { path: "a.ts" })]);

    expect(items.map((item) => (item.kind === "row" ? item.row.rowId : null))).toEqual([2]);

    const arrived = toolCall(1, "Bash", { command: "pnpm test" }, { status: "running" });
    expect(buildRenderItems([arrived]).map((item) => item.kind)).toEqual(["row"]);
  });

  it("pairs agent tool calls with subagent rows by parentToolCallId", () => {
    const rows = [
      toolCall(1, "Agent", {
        prompt: "分析当前工作区",
        subagent_type: "Explore",
      }),
      subagent(2, { parentToolCallId: "tool-1" }),
      toolCall(3, "Read", { path: "package.json" }),
    ];

    const items = buildRenderItems(rows);

    expect(items.map((item) => item.kind)).toEqual(["agentToolCall", "row"]);
    const agentItem = items[0];
    expect(agentItem?.kind).toBe("agentToolCall");
    if (agentItem?.kind !== "agentToolCall") {
      throw new Error("expected paired agent item");
    }
    expect(agentItem.row.rowId).toBe(1);
    expect(agentItem.subagentRow.rowId).toBe(2);
    expect(agentItem).not.toHaveProperty("showSubagentOutputPreview");
    expect(items.some((item) => item.kind === "row" && item.row.rowId === 2)).toBe(false);
  });

  it("keeps concurrent agent details bound when subagents spawn in reverse order", () => {
    const rows = [
      toolCall(1, "Agent", { description: "测试 general-purpose agent" }),
      toolCall(2, "Agent", { description: "测试 Explore agent" }),
      toolCall(3, "Agent", { description: "测试 test-hello2 agent" }),
      subagent(4, {
        childSessionId: "child-test-hello2",
        parentToolCallId: "tool-3",
        subagentType: "test-hello2",
      }),
      subagent(5, {
        childSessionId: "child-explore",
        parentToolCallId: "tool-2",
        subagentType: "Explore",
      }),
      subagent(6, {
        childSessionId: "child-general-purpose",
        parentToolCallId: "tool-1",
        subagentType: "general-purpose",
      }),
    ];

    const items = buildRenderItems(rows);
    const pairs = items.flatMap((item) =>
      item.kind === "agentToolCall" ? [[item.row.toolCallId, item.subagentRow.childSessionId]] : [],
    );

    expect(pairs).toEqual([
      ["tool-1", "child-general-purpose"],
      ["tool-2", "child-explore"],
      ["tool-3", "child-test-hello2"],
    ]);
  });

  it("only falls back for one unambiguous legacy pair", () => {
    const onePair = buildRenderItems([
      toolCall(1, "Agent", { description: "旧 Agent" }),
      subagent(2),
    ]);
    expect(onePair).toMatchObject([
      {
        kind: "agentToolCall",
        row: { rowId: 1 },
        subagentRow: { rowId: 2 },
      },
    ]);

    const ambiguous = buildRenderItems([
      toolCall(1, "Agent", { description: "旧 Agent A" }),
      toolCall(2, "Agent", { description: "旧 Agent B" }),
      subagent(3),
      subagent(4),
    ]);
    expect(ambiguous.some((item) => item.kind === "agentToolCall")).toBe(false);
    expect(ambiguous.map((item) => item.kind)).toEqual(["row", "row", "row", "row"]);
  });

  it("keeps background subagents paired without requesting an inline output preview", () => {
    const rows = [
      toolCall(1, "Agent", {
        prompt: "后台分析当前工作区",
        run_in_background: true,
        subagent_type: "Explore",
      }),
      subagent(2, { backgrounded: true, parentToolCallId: "tool-1" }),
    ];

    const items = buildRenderItems(rows);

    expect(items).toHaveLength(1);
    const agentItem = items[0];
    expect(agentItem?.kind).toBe("agentToolCall");
    if (agentItem?.kind !== "agentToolCall") {
      throw new Error("expected paired agent item");
    }
    expect(agentItem.subagentRow.backgrounded).toBe(true);
    expect(agentItem).not.toHaveProperty("showSubagentOutputPreview");
  });
});
