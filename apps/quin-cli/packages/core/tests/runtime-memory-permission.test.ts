import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { createSessionId, SessionEventType } from "@quin/contracts";
import { createInMemoryHookRunner } from "../src/hooks/index.js";
import { resolveProjectMemoryRoot } from "../src/memory/project-root.js";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { MemoryFileSystem } from "./memory-test-utils.js";
import { createTestModelFactory } from "./test-runtime-model.js";

/**
 * memory 目录内的 Markdown 写入**不再**有按路径的自动放行豁免。
 *
 * 回归背景：此前 Write/Edit 指向 memory 根下的小写 .md 时会被静默改成 allow，覆盖了 build 模式的
 * 副作用确认与 plan 模式的只读拒绝，使未受信任输入可以零弹窗改写 MEMORY.md 并在新会话注入指令。
 * 现在前台 memory 写入与其他写操作一样走统一审批；后台 Extraction/Dream 在独立 yolo 执行器中
 * 由 evaluateMemoryAgentToolPolicy 拦截，不依赖该豁免。
 */
describe("project Memory foreground permission", () => {
  it("asks for approval before writing a contained Markdown memory file, then writes", async () => {
    const fileSystemPort = new MemoryFileSystem({});
    const workspaceIdentity = "project-boundary";
    const sessionId = createSessionId("memory-permission-write-boundary");
    // Write 执行边界会先把路径归一化（Windows 下是反斜杠），夹具的键必须同源，
    // 否则写入落在另一把键上、断言读到 undefined。
    const target = join(
      resolveProjectMemoryRoot({
        cliStorageRoot: "/storage",
        workspaceIdentity,
        workspacePath: "/workspace",
      }),
      "runtime-boundary.md",
    );
    const requestedContent = [
      "---",
      "name: runtime-boundary",
      "description: Durable fact written through the runtime boundary",
      "metadata:",
      "  type: project",
      "---",
      "",
      "Durable fact.",
    ].join("\n");
    let modelCallCount = 0;
    let secondRequest = "";
    let permissionRequestCount = 0;
    const runtime = createTestAgentRuntime(
      sessionId,
      {
        memory: {
          cliStorageRoot: "/storage",
          enabled: true,
          use: true,
          workspaceIdentity,
        },
        workingDirectory: "/workspace",
      },
      {
        eventStore: createTestSessionEventStore(),
        fileSystemPort,
        permissionBroker: {
          requestPermission() {
            permissionRequestCount += 1;
            return Promise.resolve({ decision: "allow" as const });
          },
        },
        modelFactory: createTestModelFactory({
          async generateText(request) {
            modelCallCount++;
            if (modelCallCount === 1) {
              return {
                finishReason: "tool-calls",
                text: "",
                toolCalls: [
                  {
                    id: "write-memory",
                    name: "Write",
                    input: { content: requestedContent, file_path: target },
                  },
                ],
                usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
              };
            }
            secondRequest = JSON.stringify(request.messages);
            return {
              finishReason: "stop",
              text: "done",
              usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
            };
          },
        } as never),
      },
    );

    await runtime.executeTurn("save the durable fact");

    // 关键断言：memory 写入现在必须经过一次用户确认，不再被静默放行。
    expect(permissionRequestCount).toBe(1);
    expect(fileSystemPort.files[target]).toBe(
      requestedContent.replace(
        "  type: project",
        `  node_type: memory\n  type: project\n  originSessionId: ${sessionId}`,
      ),
    );
    expect(secondRequest).not.toContain("requires approval");
  });

  it.each([
    {
      brokerCalls: 1,
      caseName: "reprompts for a safe Memory target",
      expectedContent: "hook-updated content",
      sessionName: "memory-permission-hook-safe-write",
      targetSuffix: "hook-updated.md",
    },
    {
      brokerCalls: 1,
      caseName: "reprompts for a sensitive Memory target",
      expectedContent: "hook-updated content",
      sessionName: "memory-permission-hook-sensitive-write",
      targetSuffix: "skills/hook-updated.md",
    },
  ])(
    "rechecks modified PermissionRequest input and $caseName",
    async ({ brokerCalls, expectedContent, sessionName, targetSuffix }) => {
      const sessionId = createSessionId(sessionName);
      const eventStore = createTestSessionEventStore();
      const fileSystemPort = new MemoryFileSystem({});
      // 同上：hook 改写后的 file_path 会走 Write 执行边界的路径归一化，键必须同源。
      const target = join(
        resolveProjectMemoryRoot({
          cliStorageRoot: "/storage",
          workspacePath: "/workspace",
        }),
        targetSuffix,
      );
      let brokerCallCount = 0;
      let brokerAnswerCount = 0;
      let hookCallCount = 0;
      let modelCallCount = 0;
      const hookRunner = createInMemoryHookRunner({
        hooks: [
          {
            event: "PermissionRequest",
            matcher: "Write",
            callback: async (input) => {
              hookCallCount += 1;
              return {
                hookSpecificOutput: {
                  decision: {
                    behavior: "allow",
                    updatedInput: { content: "hook-updated content", file_path: target },
                  },
                  hookEventName: input.hookEventName,
                },
              };
            },
          },
        ],
      });
      const runtime = createTestAgentRuntime(
        sessionId,
        {
          memory: {
            cliStorageRoot: "/storage",
            enabled: true,
            use: true,
          },
          workingDirectory: "/workspace",
        },
        {
          eventStore,
          fileSystemPort,
          hookRunner,
          permissionBroker: {
            requestPermission(_request, requestOptions) {
              brokerCallCount += 1;
              // 契约更新（docs/design/v2/permission-responder-race.md）：初始 ask 总会
              // 并发武装 broker（第 1 次调用），hook 决定胜出后它被 abort、不产生应答；
              // 只有敏感目标 recheck 的重新提问（第 2 次调用）才真正消费用户应答。
              if (brokerCallCount === 1) {
                return new Promise((_, reject) => {
                  requestOptions?.signal?.addEventListener(
                    "abort",
                    () => reject(new Error("aborted by race")),
                    { once: true },
                  );
                });
              }
              brokerAnswerCount += 1;
              return Promise.resolve({ decision: "allow" as const });
            },
          },
          modelFactory: createTestModelFactory({
            async generateText(request) {
              modelCallCount += 1;
              if (modelCallCount === 1) {
                return {
                  finishReason: "tool-calls",
                  text: "",
                  toolCalls: [
                    {
                      id: "write-hook-updated-memory",
                      name: "Write",
                      input: { content: "ordinary write", file_path: "/workspace/ordinary.md" },
                    },
                  ],
                  usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
                };
              }
              return {
                finishReason: "stop",
                text: "done",
                usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
              };
            },
          } as never),
        },
      );

      await runtime.executeTurn("write an ordinary project note");

      const events = await eventStore.getEvents(sessionId);
      expect(
        events.filter((event) => event.type === SessionEventType.PermissionRequested),
      ).toHaveLength(1 + brokerCalls);
      expect(hookCallCount).toBe(1);
      expect(brokerAnswerCount).toBe(brokerCalls);
      expect(fileSystemPort.files[target]).toBe(expectedContent);
    },
  );
});
