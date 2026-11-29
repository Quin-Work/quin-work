import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSqliteSessionStore } from "@quin/adapters/storage";
import {
  InMemorySessionEventStore,
  createRootTraceContext,
  createSessionId,
  type ModelRequest,
  type ToolPart,
} from "@quin/contracts";
import { AgentRuntime, createToolRegistry } from "@quin/core";
import { createTestModelFactory } from "../../core/tests/test-runtime-model.js";

const scenarios = [
  "success",
  "tool-error",
  "stream-failure",
  "slow-pending",
  "failed-pending",
  "stop",
] as const;

// 流里块到达顺序：write → native（服务端执行，不占本地调度）→ read。
const BLOCK_INDEX: Record<string, number> = { write: 0, native: 1, read: 2 };

describe("tool order through runtime and SQLite", () => {
  it.each(scenarios)(
    "preserves history and streaming behavior: %s",
    async (scenario) => {
      const root = await mkdtemp(join(tmpdir(), "quin-tool-order-"));
      const dbPath = join(root, "session.sqlite");
      const sessionId = createSessionId("tool-order");
      let store = createSqliteSessionStore({ dbPath });
      const writes: ToolPart[] = [];
      const writeStatuses = (callID: string) =>
        writes.filter((part) => part.callID === callID).map((part) => part.state.status);
      const pendingStarted = Promise.withResolvers<void>();
      const pendingRelease = Promise.withResolvers<void>();
      const readStarted = Promise.withResolvers<void>();
      const executionOrder: string[] = [];
      const requests: ModelRequest[] = [];
      let pendingAttempts = 0;
      let firstStreamFinished = false;
      let readStartedBeforeFinish = false;
      let laterStreamEventConsumed = false;
      const originalSavePart = store.savePart.bind(store);
      store.savePart = async (part) => {
        if (part.type === "tool") {
          if (
            part.callID === "read" &&
            part.state.status === "pending" &&
            pendingAttempts++ === 0
          ) {
            pendingStarted.resolve();
            if (scenario === "slow-pending" || scenario === "stop") await pendingRelease.promise;
            if (scenario === "failed-pending") throw new Error("injected pending write failure");
          }
          writes.push(structuredClone(part));
        }
        await originalSavePart(part);
      };
      const createRegistry = () => {
        const registry = createToolRegistry();
        for (const name of ["DeferredWrite", "EarlyRead"]) {
          registry.register({
            capability: "Return a fixed result for tool-history regression",
            inputSchema: {},
            outputSchema: { type: "string" },
            permission: {
              permission: "test",
              reason: "In-process fixture",
              riskLevel: "low",
              sideEffectScope: name === "EarlyRead" ? "none" : "workspace",
              needsApproval: false,
              patternSources: ["none"],
              denyPriority: "beforeAsk",
            },
            resultBudget: { strategy: "inline", maxInlineBytes: 1024, maxModelBytes: 1024 },
            timeout: { kind: "none" },
            cancellation: { supported: true, cleanup: "none", userVisibleMessage: "Cancelled" },
            trace: {
              required: true,
              propagateToAdapters: false,
              recordInput: "none",
              recordOutput: "none",
            },
            metadata: {
              name,
              concurrentSafe: true,
              destructive: false,
              needsApproval: false,
              readOnly: name === "EarlyRead",
              riskLevel: "low",
              sideEffectScope: name === "EarlyRead" ? "none" : "workspace",
            },
            handler: async () => {
              executionOrder.push(name);
              if (name === "EarlyRead") {
                readStartedBeforeFinish = !firstStreamFinished;
                readStarted.resolve();
              }
              if (name === "DeferredWrite" && scenario === "tool-error")
                throw new Error("tool error");
              return `${name} result`;
            },
          });
        }
        return registry;
      };
      const abort = new AbortController();
      const modelFactory = createTestModelFactory({
        async *streamText(request) {
          requests.push(structuredClone(request));
          if (requests.length === 1) {
            yield {
              type: "tool_call",
              toolCall: { id: "write", name: "DeferredWrite", input: {} },
            };
            yield {
              type: "tool_call",
              toolCall: { id: "native", name: "NativeSearch", input: {}, providerExecuted: true },
            };
            yield { type: "tool_call", toolCall: { id: "read", name: "EarlyRead", input: {} } };
            // 同一声明重复到达不应占用第二个位置，provider 执行的调用也不占本地序号。
            yield { type: "tool_call", toolCall: { id: "read", name: "EarlyRead", input: {} } };
            if (scenario === "slow-pending" || scenario === "stop") {
              await pendingStarted.promise;
              yield { type: "text_delta", text: "tail while pending is blocked" };
              laterStreamEventConsumed = true;
              if (scenario === "stop") abort.abort();
              pendingRelease.resolve();
            } else if (scenario !== "failed-pending") {
              await readStarted.promise;
            }
            firstStreamFinished = true;
            if (scenario === "stream-failure") throw new Error("Model request timed out.");
            yield { type: "finish", finishReason: "tool-calls", usage: {} };
            return;
          }
          yield { type: "text_delta", text: "done" };
          yield { type: "finish", finishReason: "stop", usage: {} };
        },
      });
      const createRuntime = () =>
        new AgentRuntime(
          sessionId,
          {
            mode: "yolo",
            modelStreaming: "on",
            workingDirectory: root,
            modelSelection: { providerId: "test", modelId: "tool-order" },
          },
          {
            modelFactory,
            sessionStore: store,
            toolRegistry: createRegistry(),
            eventStore: new InMemorySessionEventStore({ retention: "unbounded" }),
          },
        );
      let runtime = createRuntime();
      try {
        const turn = runtime.executeTurn("declare write then read", [], {
          abortSignal: abort.signal,
        });
        if (scenario === "stop") {
          await expect(turn).rejects.toThrow("Turn was cancelled");
          expect(laterStreamEventConsumed).toBe(true);
          expect(executionOrder).toEqual([]);
          // 原 streaming 路径先写 running 再由 executor 检查取消；本修复保持这一记录集合。
          // 取消时没有结果的服务端调用按中断收口，卡片写一次 error 终态（provider-tool-rounds/CONTRACT.md
          // 「中断收口」）；它和 read 写入的先后取决于时序，所以按 callID 分别断言。
          expect(writeStatuses("read")).toEqual(["pending", "running"]);
          expect(writeStatuses("native")).toEqual(["error"]);
          // 序号来自块的到达顺序，与写库先后无关。
          expect(writes.every((part) => part.blockIndex === BLOCK_INDEX[part.callID])).toBe(true);
          return;
        }
        await turn;
        expect(requests).toHaveLength(2);
        expect(pendingAttempts).toBe(scenario === "failed-pending" ? 2 : 1);
        const live = toolHistory(requests[1]!);
        expect(live.calls.map((call) => call.id)).toEqual(["write", "read"]);
        // 服务端调用没有结果，live 回放为 tool_use + 中断错误结果，排在本地工具之前。
        // 断流重试作废的 attempt 不回放服务端轮次（provider-tool-rounds/CONTRACT.md「作废的 assistant 消息」）。
        expect(live.results.map((result) => result.toolCallId)).toEqual(
          scenario === "stream-failure" ? ["write", "read"] : ["native", "write", "read"],
        );
        if (scenario !== "stream-failure") {
          expect(live.results[0]).toMatchObject({ toolCallId: "native", isError: true });
        }
        expect(executionOrder.filter((name) => name === "EarlyRead")).toHaveLength(1);
        expect(executionOrder.filter((name) => name === "DeferredWrite")).toHaveLength(
          scenario === "stream-failure" ? 0 : 1,
        );
        if (scenario === "slow-pending") expect(laterStreamEventConsumed).toBe(true);
        if (["success", "tool-error", "stream-failure"].includes(scenario)) {
          expect(readStartedBeforeFinish).toBe(true);
          // read 提前执行，写库早于声明在前的 write：物理顺序和块顺序不同，这是本用例的前提。
          const firstWrite = (callID: string) => writes.findIndex((part) => part.callID === callID);
          expect(firstWrite("read")).toBeLessThan(firstWrite("write"));
          // 读取边界按 blockIndex 排序，读回的是流顺序，不是写库顺序。
          const parts = (await store.messages({ sessionID: sessionId }))
            .flatMap((message) => message.parts)
            .filter((part) => part.type === "tool");
          expect(parts.map((part) => part.callID)).toEqual(["write", "native", "read"]);
        }
        expect(writes.length).toBeGreaterThan(0);

        // 冷恢复确实关闭并重开数据库，再观察新的 ModelFactory 请求。
        runtime.beginShutdown();
        store.close();
        store = createSqliteSessionStore({ dbPath });
        runtime = createRuntime();
        await runtime.resumeFromStore();
        await runtime.executeTurn("later user query");
        // 已知差异（上游同款问题）：断流重试且已有本地工具提交时，live 不回放作废 attempt 的服务端轮次，
        // 冷恢复却把它当成中断结果回放。这里断言当前差异；上游把它登记为 issue 而不是就地修，
        // 修复后删掉这个分支，改回「冷恢复等于 live」。
        const coldExpected =
          scenario === "stream-failure"
            ? {
                ...live,
                results: [
                  expect.objectContaining({ toolCallId: "native", isError: true }),
                  ...live.results,
                ],
              }
            : live;
        expect(toolHistory(requests.at(-1)!)).toEqual(coldExpected);
        const laterUser = (await store.messages({ sessionID: sessionId })).findLast(
          (message) => message.info.role === "user",
        );
        expect(laterUser).toBeDefined();
        await runtime.rewindConversationToMessage({
          events: [],
          targetMessageId: laterUser!.info.id,
          traceContext: createRootTraceContext({ sessionId }),
        });
        await runtime.executeTurn("edited later user query");
        expect(toolHistory(requests.at(-1)!)).toEqual(coldExpected);
        expect(
          writes.every((part) => part.blockIndex === BLOCK_INDEX[part.callID]),
        ).toBe(true);
      } finally {
        pendingRelease.resolve();
        runtime.beginShutdown();
        store.close();
        await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      }
    },
    15_000,
  );
});

function toolHistory(request: ModelRequest) {
  return {
    calls: request.messages
      .flatMap((message) => message.toolCalls ?? [])
      .filter((call) => call.id === "write" || call.id === "read"),
    results: request.messages
      .filter((message) => message.role === "tool")
      .map(({ toolCallId, content, isError }) => ({ toolCallId, content, isError })),
  };
}
