import { describe, expect, it } from "vitest";
import {
  DEFERRED_TOOL_CALL_NAME,
  ToolSearchOutputSchema,
  type ToolSearchExecutionContext,
} from "@quin/contracts";
import { resolveDeferredToolCall } from "../src/tool/deferred-call.js";
import { createToolRegistry } from "../src/tool/registry.js";
import { deferredToolCallEntry } from "../src/tool/handlers/deferred-tool-call.js";
import { toolSearchToolEntry } from "../src/tool/handlers/tool-search.js";
import { todoWriteToolEntry } from "../src/tool/handlers/todo.js";

function localSearch(
  overrides: Partial<ToolSearchExecutionContext> = {},
): ToolSearchExecutionContext {
  return {
    enabled: true,
    mode: "local",
    discovered: new Set<string>(),
    catalog: [
      { name: DEFERRED_TOOL_CALL_NAME, deferred: false },
      { name: "ToolSearch", deferred: false },
      { name: "TodoWrite", deferred: true },
    ],
    ...overrides,
  };
}

function registryWithTools() {
  const registry = createToolRegistry();
  [toolSearchToolEntry, deferredToolCallEntry, todoWriteToolEntry].forEach((entry) =>
    registry.register(entry),
  );
  return registry;
}

function wrapped(name: string, input: unknown) {
  return { id: "call-1", name: DEFERRED_TOOL_CALL_NAME, input: { name, input } };
}

describe("DeferredToolCall 准入", () => {
  it("非包装调用原样透传", () => {
    const registry = registryWithTools();
    const call = { id: "x", name: "TodoWrite", input: {} };
    const resolved = resolveDeferredToolCall(call, localSearch(), registry);
    expect(resolved.call).toBe(call);
    expect(resolved.error).toBeUndefined();
  });

  it("local 模式成功解包为目标身份并保留包装标记", () => {
    const registry = registryWithTools();
    const resolved = resolveDeferredToolCall(
      wrapped("TodoWrite", { todos: [] }),
      localSearch(),
      registry,
    );
    expect(resolved.error).toBeUndefined();
    expect(resolved.call).toMatchObject({
      name: "TodoWrite",
      input: { todos: [] },
      modelCallWrapper: DEFERRED_TOOL_CALL_NAME,
    });
  });

  it("未启用、非 local、目录缺控制入口时拒绝", () => {
    const registry = registryWithTools();
    expect(resolveDeferredToolCall(wrapped("TodoWrite", {}), undefined, registry).error?.message).toMatch(
      /not available/,
    );
    expect(
      resolveDeferredToolCall(wrapped("TodoWrite", {}), localSearch({ enabled: false }), registry)
        .error?.message,
    ).toMatch(/not available/);
    expect(
      resolveDeferredToolCall(
        wrapped("TodoWrite", {}),
        localSearch({ catalog: [{ name: "TodoWrite", deferred: true }] }),
        registry,
      ).error?.message,
    ).toMatch(/not available/);
  });

  it("非法入参、未知目标与常驻工具都被拒绝且不触发目标生命周期", () => {
    const registry = registryWithTools();
    expect(
      resolveDeferredToolCall({ id: "a", name: DEFERRED_TOOL_CALL_NAME, input: {} }, localSearch(), registry)
        .error,
    ).toBeDefined();
    expect(resolveDeferredToolCall(wrapped("Missing", {}), localSearch(), registry).error?.message).toMatch(
      /not available in this request/,
    );
    expect(
      resolveDeferredToolCall(
        wrapped("ToolSearch", { query: "x" }),
        localSearch(),
        registry,
      ).error?.message,
    ).toMatch(/Call ToolSearch directly/);
  });
});

describe("ToolSearch 工具执行", () => {
  it("返回检索结果并以 tool_reference 形式交给模型", async () => {
    const handler = toolSearchToolEntry.handler;
    const context = {
      toolCallId: "search-1",
      traceId: "trace" as never,
      abortSignal: new AbortController().signal,
      toolSearch: localSearch(),
      workingDirectory: ".",
      workspaceRoot: ".",
    };
    const output = await handler({ query: "select:TodoWrite", max_results: 5 }, context as never);
    expect(ToolSearchOutputSchema.parse(output)).toEqual({
      query: "select:TodoWrite",
      matches: ["TodoWrite"],
      total_deferred_tools: 1,
    });
    expect(toolSearchToolEntry.formatModelContent?.(output)).toEqual([
      { type: "tool_reference", toolName: "TodoWrite" },
    ]);
  });
});
