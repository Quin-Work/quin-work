// 批次 2 Task 2.5：UI 工具结果通知的生产者链。
// 覆盖 gateway 侧：只有 live 投影提交成功的 mcp_tool 行才投递窗口副作用，
// 失败 / 无 UI / 未实现宿主钩子都不产生通知（历史回放不补造）。
import { describe, expect, it, vi } from "vitest";
import type { EventId, SessionEvent, SessionEventType, SessionId, TraceId, TurnId } from "@quin/contracts";
import { SessionEventType as EventType } from "@quin/contracts";
import { ConversationV4Gateway } from "../src/quin-protocol-v4/v4-gateway.js";

const SESSION_ID = "session-plugin-ui";

function makeEvent(
  sequenceNumber: number,
  type: SessionEventType,
  payload: unknown,
): SessionEvent {
  return {
    id: `event-${sequenceNumber}` as EventId,
    sessionId: SESSION_ID as SessionId,
    turnId: "turn-1" as TurnId,
    type,
    timestamp: new Date(1_700_000_000_000 + sequenceNumber * 1000),
    traceId: "trace-1" as TraceId,
    sequenceNumber,
    payload,
  } as SessionEvent;
}

const MCP_UI_DISPLAY = {
  kind: "mcp_tool",
  serverName: "plugin:editor:editor",
  toolName: "open",
  ui: { pluginId: "editor@example", resourceUri: "ui://editor" },
};

function toolEvents(options: {
  display?: unknown;
  success?: boolean;
}): SessionEvent[] {
  return [
    makeEvent(1, EventType.SessionCreated, { mode: "default", contextWindow: 200_000 }),
    makeEvent(2, EventType.TurnStarted, { turnNumber: 1, input: "open a file" }),
    makeEvent(3, EventType.ToolCallScheduled, {
      toolCallId: "open-1",
      toolName: "mcp__editor__open",
      input: { file: "drawing.png" },
      ...(options.display ? { display: options.display } : {}),
      schedule: { parallelGroups: [["open-1"]], executionOrder: ["open-1"] },
    }),
    makeEvent(4, EventType.ToolCallResult, {
      toolCallId: "open-1",
      result: {
        success: options.success ?? true,
        content: "ok",
        ...(options.display ? { display: options.display } : {}),
      },
      duration: 1,
    }),
  ];
}

function makeGateway(events: SessionEvent[], host: { emitPluginUiToolResult?: unknown }) {
  const gateway = new ConversationV4Gateway({
    sessionExists: () => true,
    emitWireFrame: () => {},
    executeCommand: async () => undefined,
    ...host,
  });
  for (const event of events) gateway.ingest(SESSION_ID, event);
  return gateway;
}

describe("v4 gateway 插件 UI 工具结果通知", () => {
  it("成功 mcp_tool 结果投递窗口级副作用，并带权威行输入", () => {
    const emitPluginUiToolResult = vi.fn();
    makeGateway(toolEvents({ display: MCP_UI_DISPLAY }), { emitPluginUiToolResult });
    expect(emitPluginUiToolResult).toHaveBeenCalledTimes(1);
    expect(emitPluginUiToolResult).toHaveBeenCalledWith({
      sessionId: SESSION_ID,
      toolCallId: "open-1",
      serverName: "plugin:editor:editor",
      ui: { pluginId: "editor@example", resourceUri: "ui://editor" },
      input: { file: "drawing.png" },
    });
  });

  it("工具失败或没有 UI 描述时不投递", () => {
    const failed = vi.fn();
    makeGateway(toolEvents({ display: MCP_UI_DISPLAY, success: false }), {
      emitPluginUiToolResult: failed,
    });
    expect(failed).not.toHaveBeenCalled();

    const noUi = vi.fn();
    makeGateway(toolEvents({}), { emitPluginUiToolResult: noUi });
    expect(noUi).not.toHaveBeenCalled();
  });

  it("宿主未实现钩子时静默跳过", () => {
    expect(() => makeGateway(toolEvents({ display: MCP_UI_DISPLAY }), {})).not.toThrow();
  });
});
