import { describe, expect, it } from "vitest";
import { createSessionId, type SessionTaskType } from "@quin/contracts";
import { dirname, join } from "node:path";
import type { AgentRuntimeDeps } from "../src/runtime/types.js";
import { resolveProjectMemoryRoot } from "../src/memory/project-root.js";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { MemoryFileSystem } from "./memory-test-utils.js";
import { createTestModelFactory } from "./test-runtime-model.js";

const CLI_STORAGE_ROOT = "/storage/cli";
const WORKSPACE_PATH = "/workspace/project";
let runtimeSequence = 0;

describe("AgentRuntime project Memory context", () => {
  it.each<SessionTaskType>(["interactive", "fork", "selection_side_chat", "workflow_parent"])(
    "injects the frozen Main Memory section for %s even with an empty root",
    async (taskType) => {
      const result = await executeMemoryTurn({ taskType });
      const rootDir = resolveProjectMemoryRoot({
        cliStorageRoot: CLI_STORAGE_ROOT,
        workspacePath: WORKSPACE_PATH,
      });

      expect(result.providerText).toContain("# Memory");
      expect(result.providerText).toContain(
        `You have a persistent file-based memory at \`${rootDir}/\`.`,
      );
      expect(result.fileSystemPort.readRequests).toEqual([
        { maxBytes: undefined, path: join(rootDir, "MEMORY.md") },
      ]);
      expect(Object.keys(result.fileSystemPort.files)).toEqual([]);
      expect([...result.fileSystemPort.createdDirectories]).toEqual([rootDir]);
    },
  );

  it.each<SessionTaskType>(["workflow_child", "subagent_child", "nested_workflow_child"])(
    "does not inject project Memory for %s",
    async (taskType) => {
      const result = await executeMemoryTurn({ taskType });

      // 收尾段「# Memory, notes and feedback」不是索引段，这里只断言索引段没有注入。
      expect(result.providerText).not.toContain("# Memory\n");
      expect(result.fileSystemPort.readRequests).toEqual([]);
      expect(Object.keys(result.fileSystemPort.files)).toEqual([]);
      expect(result.fileSystemPort.createdDirectories.size).toBe(0);
    },
  );

  it("does not create, read, or inject Memory when the feature or use flag is disabled", async () => {
    for (const memory of [
      { enabled: false, use: true },
      { enabled: true, use: false },
    ]) {
      const result = await executeMemoryTurn({ memory });
      // 收尾段「# Memory, notes and feedback」不是索引段，这里只断言索引段没有注入。
      expect(result.providerText).not.toContain("# Memory\n");
      expect(result.fileSystemPort.readRequests).toEqual([]);
      expect(Object.keys(result.fileSystemPort.files)).toEqual([]);
      expect(result.fileSystemPort.createdDirectories.size).toBe(0);
    }
  });

  it("still injects the Memory prompt when directory creation fails", async () => {
    const fileSystemPort = new MemoryFileSystem({});
    fileSystemPort.createDirectory = async () => {
      throw new Error("mkdir failed");
    };
    const result = await executeMemoryTurn({ fileSystemPort });

    expect(result.providerText).toContain("# Memory");
    expect(result.providerText).toContain("write to it directly with the Write tool");
  });

  it("loads a non-empty MEMORY.md into the Main provider user context", async () => {
    const rootDir = resolveProjectMemoryRoot({
      cliStorageRoot: CLI_STORAGE_ROOT,
      workspacePath: WORKSPACE_PATH,
    });
    const indexPath = join(rootDir, "MEMORY.md");
    const indexContent =
      "- [Database test policy](database-test-policy.md) — integration tests use isolated databases";
    const result = await executeMemoryTurn({
      files: { [indexPath]: indexContent },
    });

    expect(result.fileSystemPort.readRequests).toEqual([{ maxBytes: undefined, path: indexPath }]);
    expect(result.providerText.match(/# agentsMd/gu)).toHaveLength(1);
    expect(result.providerText).not.toContain("# claudeMd");
    expect(result.providerText).toContain(
      `Contents of ${indexPath} (user's auto-memory, persists across conversations):\n\n${indexContent}`,
    );
  });

  it("seeds a full MEMORY.md read state that permits an immediate Edit", async () => {
    const rootDir = resolveProjectMemoryRoot({
      cliStorageRoot: CLI_STORAGE_ROOT,
      workspacePath: WORKSPACE_PATH,
    });
    const indexPath = join(rootDir, "MEMORY.md");
    const indexContent =
      "- [Database test policy](database-test-policy.md) — integration tests use isolated databases";
    const updatedContent = `${indexContent}\n- [Deployment policy](deployment-policy.md) — staging approval required`;
    const result = await executeMemoryTurn({
      files: { [indexPath]: indexContent },
      permissionBroker: APPROVE_ALL_BROKER,
      modelReply(request, callIndex) {
        if (callIndex === 1) {
          return {
            finishReason: "tool-calls",
            text: "",
            toolCalls: [
              {
                id: "edit-memory-index",
                input: {
                  file_path: indexPath,
                  new_string: updatedContent,
                  old_string: indexContent,
                },
                name: "Edit",
              },
            ],
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        }
        return completedModelReply();
      },
    });

    expect(result.fileSystemPort.files[indexPath]).toBe(updatedContent);
    expect(result.providerTexts[1]).not.toContain("File has not been read yet");
  });

  it("keeps transformed MEMORY.md as a partial read state until the model Reads it", async () => {
    const rootDir = resolveProjectMemoryRoot({
      cliStorageRoot: CLI_STORAGE_ROOT,
      workspacePath: WORKSPACE_PATH,
    });
    const indexPath = join(rootDir, "MEMORY.md");
    const indexContent = [
      "---",
      "internal: hidden-index-metadata",
      "---",
      "<!-- hidden top-level note -->",
      "- [Database test policy](database-test-policy.md) — integration tests use isolated databases",
      "",
    ].join("\n");
    const visibleContent =
      "- [Database test policy](database-test-policy.md) — integration tests use isolated databases";
    const result = await executeMemoryTurn({
      files: { [indexPath]: indexContent },
      permissionBroker: APPROVE_ALL_BROKER,
      modelReply(request, callIndex) {
        if (callIndex === 1) {
          return {
            finishReason: "tool-calls",
            text: "",
            toolCalls: [
              {
                id: "edit-transformed-memory-index",
                input: {
                  file_path: indexPath,
                  new_string: `${visibleContent}\n- [New pointer](new-pointer.md) — durable fact`,
                  old_string: visibleContent,
                },
                name: "Edit",
              },
            ],
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        }
        return completedModelReply();
      },
    });

    expect(result.providerTexts[0]).toContain(visibleContent);
    expect(result.providerTexts[0]).not.toContain("hidden-index-metadata");
    expect(result.providerTexts[0]).not.toContain("hidden top-level note");
    expect(result.providerTexts[1]).toContain("File has not been read yet");
    expect(result.fileSystemPort.files[indexPath]).toBe(indexContent);
  });

  it("uses an opaque workspace identity instead of interpreting it as a path", async () => {
    const workspaceIdentity = "ssh://host/workspace";
    const result = await executeMemoryTurn({ workspaceIdentity });
    const rootDir = resolveProjectMemoryRoot({
      cliStorageRoot: CLI_STORAGE_ROOT,
      workspaceIdentity,
      workspacePath: WORKSPACE_PATH,
    });

    expect(result.providerText).toContain(`\`${rootDir}/\``);
    // node:path 在 Windows 下产出反斜杠，断言里的分隔符要先归一化。
    const posixRootDir = rootDir.replace(/\\/gu, "/");
    expect(posixRootDir).toContain("/project-");
    expect(posixRootDir).not.toContain("/workspace-");
  });

  it("leaves legacy summary/topics and explicit remember producers outside the active path", async () => {
    // 旧的 summary/topics 是 memory 目录的**同级**文件，必须用 dirname 取父目录：
    // 原来的 `/\/memory$/` 正则匹配不到 Windows 的反斜杠路径，会把 legacy 文件塞进 memory 目录内，
    // 从而被现行的「忽略项扫描」当成本目录文件读一遍。
    const legacyParent = dirname(
      resolveProjectMemoryRoot({
        cliStorageRoot: CLI_STORAGE_ROOT,
        workspacePath: WORKSPACE_PATH,
      }),
    );
    const legacySummaryPath = join(legacyParent, "memory_summary.md");
    const legacyTopicPath = join(legacyParent, "topics", "project_old.md");
    const result = await executeMemoryTurn({
      files: {
        [legacySummaryPath]: "legacy summary",
        [legacyTopicPath]: "legacy topic",
      },
      prompt: "remember that tests use pnpm test",
    });

    expect(result.fileSystemPort.readRequests).toEqual([
      {
        maxBytes: undefined,
        path: join(
          resolveProjectMemoryRoot({
            cliStorageRoot: CLI_STORAGE_ROOT,
            workspacePath: WORKSPACE_PATH,
          }),
          "MEMORY.md",
        ),
      },
    ]);
    expect(result.fileSystemPort.files).toEqual({
      [legacySummaryPath]: "legacy summary",
      [legacyTopicPath]: "legacy topic",
    });
    expect(result.providerText).not.toContain("legacy summary");
    expect(result.providerText).not.toContain("legacy topic");
  });
});

async function executeMemoryTurn(
  options: {
    files?: Record<string, string>;
    fileSystemPort?: MemoryFileSystem;
    memory?: { enabled?: boolean; use?: boolean };
    modelReply?: (request: any, callIndex: number) => any;
    /** D9 之后记忆文件写入不再免审批；需要验证写盘结果的用例显式注入审批端口。 */
    permissionBroker?: AgentRuntimeDeps["permissionBroker"];
    prompt?: string;
    taskType?: SessionTaskType;
    workspaceIdentity?: string;
  } = {},
): Promise<{ fileSystemPort: MemoryFileSystem; providerText: string; providerTexts: string[] }> {
  const fileSystemPort = options.fileSystemPort ?? new MemoryFileSystem(options.files ?? {});
  const providerTexts: string[] = [];
  const runtime = createTestAgentRuntime(
    createSessionId(`runtime-memory-${runtimeSequence++}`),
    {
      memory: {
        cliStorageRoot: CLI_STORAGE_ROOT,
        enabled: true,
        use: true,
        workspaceIdentity: options.workspaceIdentity,
        ...options.memory,
      },
      taskType: options.taskType,
      workingDirectory: WORKSPACE_PATH,
    },
    {
      eventStore: createTestSessionEventStore(),
      fileSystemPort,
      ...(options.permissionBroker ? { permissionBroker: options.permissionBroker } : {}),
      modelFactory: createTestModelFactory({
        async generateText(request) {
          providerTexts.push(request.messages.map((message) => String(message.content)).join("\n"));
          return options.modelReply?.(request, providerTexts.length) ?? completedModelReply();
        },
      } as never),
    },
  );

  await runtime.executeTurn(options.prompt ?? "use project context");
  return { fileSystemPort, providerText: providerTexts.join("\n"), providerTexts };
}

/** D9 之后记忆文件写入也要审批；这里只放行确认弹窗，不改 read-state 语义。 */
const APPROVE_ALL_BROKER: AgentRuntimeDeps["permissionBroker"] = {
  requestPermission: async () => ({ decision: "allow", resolvedAt: new Date() }),
};

function completedModelReply() {  return {
    finishReason: "stop" as const,
    text: "done",
    usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
  };
}
