import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type {
  MessageInfo,
  MessagePart,
  MessageWithParts,
  ModelRequest,
  ModelResult,
  ModelStreamEvent,
  PermissionRuleset,
  SessionInfo,
  SessionStorePort,
  TodoItem,
} from "@quin/contracts";
import { createSessionId } from "@quin/contracts";
import {
  deleteCompactionRecoveryLog,
  renderRecoveryWindowLine,
  writeCompactionRecoveryLog,
} from "../src/runtime/methods/compact-recovery-log.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestModelFactory, type TestModelExecutionObservation } from "./test-runtime-model.js";
import { createTestSessionEventStore } from "./test-event-store.js";

const tempRoot = await mkdtemp(join(tmpdir(), "quin-recovery-log-"));
afterAll(async () => {
  await rm(tempRoot, { recursive: true, force: true });
});

function userEntry(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "user", content: text }, metadata: { source: "real_user" } };
}
function assistantEntry(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "assistant", content: text } };
}

describe("writeCompactionRecoveryLog", () => {
  it("导出 JSONL 并返回带窗口标注的恢复脚注", async () => {
    const entries = [userEntry("第一问"), assistantEntry("第一答"), userEntry("第二问")];
    const result = await writeCompactionRecoveryLog({
      storageDir: tempRoot,
      sessionId: "sess-1",
      boundaryId: "compact_abc",
      entries,
    });
    expect(result).toBeDefined();
    expect(result!.footer).toContain("## Context Recovery");
    expect(result!.footer).toContain(join(tempRoot, "sess-1", "compact_abc.jsonl"));
    expect(result!.footer).toContain("window 1: lines 1-3");

    const raw = await readFile(result!.path, "utf8");
    const lines = raw.trim().split(/\r?\n/);
    expect(lines).toHaveLength(3);
    expect(JSON.parse(lines[0]!)).toMatchObject({ line: 1, role: "user", text: "第一问" });
  });

  it("空 entries 返回 undefined（无脚注）", async () => {
    const result = await writeCompactionRecoveryLog({
      storageDir: tempRoot,
      sessionId: "sess-2",
      boundaryId: "compact_empty",
      entries: [],
    });
    expect(result).toBeUndefined();
  });

  it("tool 消息带 toolCallId/name 序列化", async () => {
    const entries: RuntimeMessageEntry[] = [
      {
        kind: "message",
        message: { role: "tool", content: "result-text", toolCallId: "tc1", toolName: "Read" },
      },
    ];
    const result = await writeCompactionRecoveryLog({
      storageDir: tempRoot,
      sessionId: "sess-3",
      boundaryId: "compact_tool",
      entries,
    });
    const raw = await readFile(result!.path, "utf8");
    expect(JSON.parse(raw.trim())).toMatchObject({ role: "tool", toolName: "Read", toolCallId: "tc1" });
  });
});

// ---- Task 8 范围扩展：summary 最终失败时的孤儿旁车清理 ----
describe("deleteCompactionRecoveryLog", () => {
  it("删除已落盘的旁车 JSONL；目标不存在（ENOENT）时静默通过", async () => {
    const storageDir = await mkdtemp(join(tmpdir(), "quin-recovery-delete-"));
    try {
      const written = await writeCompactionRecoveryLog({
        storageDir,
        sessionId: "sess-del",
        boundaryId: "compact_del",
        entries: [userEntry("将被清理的问句")],
      });
      expect(written).toBeDefined();
      await deleteCompactionRecoveryLog(storageDir, "sess-del", "compact_del");
      await expect(readFile(written!.path, "utf8")).rejects.toMatchObject({
        code: "ENOENT",
      });
      // 再次删除同一目标：文件已不存在，不得抛出（失败路径清理可安全重入）。
      await expect(
        deleteCompactionRecoveryLog(storageDir, "sess-del", "compact_del"),
      ).resolves.toBeUndefined();
    } finally {
      await rm(storageDir, { recursive: true, force: true });
    }
  });
});

describe("renderRecoveryWindowLine", () => {
  it("被摘要窗口带箭头标注", () => {
    expect(renderRecoveryWindowLine({ index: 2, startLine: 41, endLine: 120, summarized: true })).toContain(
      "← the conversation this note summarizes",
    );
  });
});

// ---- Task 7 范围扩展：handoff 段持久化 + 冷恢复验证 ----
//
// 证明目标：compact 后 cold-resume（resumeFromStore）重建的 entries 包含
// handoff 的 tail 用户消息与 compaction_elision attachment——即 Kimi 复刻的
// 核心价值（用户原话保留 + 省略注记）在冷恢复后不消失。
//
// 构造（按 Kimi 口径估算：中文 1 字符 ≈ 1 token）：
//   u1（100 tokens）→ u2（3000 tokens）→ u3（16000 tokens）
// head 预算 2000：收 u1 后剩 1900 < u2 → u2 不进 head；
// tail 预算 18000：收 u3 后剩 2000 < u2 → u2 不进 tail；
// → u2 落入省略区间，elision 注记必然出现；u2 原文只存在于旁车 JSONL。
describe("compact handoff 段冷恢复持久化", () => {
  it("compact 后 cold-resume 重建 tail 用户消息与 elision attachment，摘要附恢复脚注", async () => {
    const sessionId = createSessionId("compact-recovery-handoff-resume");
    const recoveryRoot = await mkdtemp(join(tmpdir(), "quin-recovery-handoff-resume-"));
    const store = createRecoveryTestSessionStore(recoveryRoot);
    const requests: Array<Array<{ role: string; content: string }>> = [];
    const headMarker = "u1-head-kept-marker";
    const omittedMarker = "u2-omitted-middle-marker";
    const tailMarker = "u3-tail-kept-marker";
    // ASCII 4 字符 ≈ 1 token：400 字符 ≈ 100 tokens，12000 ≈ 3000，64000 ≈ 16000。
    const firstInput = `${headMarker} ${"a".repeat(400)}`;
    const omittedInput = `${omittedMarker} ${"b".repeat(12000)}`;
    const lastInput = `${tailMarker} ${"c".repeat(64000)}`;
    let normalResponseCount = 0;
    const modelImplementation = {
      async generateText(request: ModelRequest): Promise<ModelResult> {
        const messages = request.messages.map((message) => ({
          role: message.role,
          content: providerContentToText(message.content),
        }));
        requests.push(messages);
        const lastContent = messages.at(-1)?.content ?? "";
        if (lastContent.includes("Create a handoff summary")) {
          return {
            finishReason: "stop",
            text: "<summary>Handoff cold-resume summary.</summary>",
            usage: { inputTokens: 40, outputTokens: 20, totalTokens: 60 },
          };
        }
        normalResponseCount += 1;
        return {
          finishReason: "stop",
          text: `normal response ${normalResponseCount}`,
          usage: { inputTokens: 2, outputTokens: 3, totalTokens: 5 },
        };
      },
    };

    const runtime = createTestAgentRuntime(
      sessionId,
      {
        systemPrompt: "You are a compact handoff cold-resume test agent.",
        workingDirectory: "/tmp/quin-compact-handoff-resume",
      },
      {
        eventStore: createTestSessionEventStore(),
        modelFactory: createTestModelFactory(
          withStreamTextFromGenerateText(modelImplementation) as never,
        ),
        sessionStore: store,
      },
    );

    await runtime.executeTurn(firstInput);
    await runtime.executeTurn(omittedInput);
    await runtime.executeTurn(lastInput);
    await runtime.executeTurn("/compact");

    // 压缩即时（live）布局：handoff 段已插入（此处只验证 compact 本身成功）。
    expect(requests.length).toBeGreaterThanOrEqual(4);

    // ---- 冷恢复：全新 runtime 从同一 store resume ----
    const resumedRuntime = createTestAgentRuntime(
      sessionId,
      {
        systemPrompt: "You are a compact handoff cold-resume test agent.",
        workingDirectory: "/tmp/quin-compact-handoff-resume-after-resume",
      },
      {
        eventStore: createTestSessionEventStore(),
        modelFactory: createTestModelFactory(
          withStreamTextFromGenerateText(modelImplementation) as never,
        ),
        sessionStore: store,
      },
    );
    await resumedRuntime.resumeFromStore();
    await resumedRuntime.executeTurn("continue after cold resume");

    const postResumeContext = requests.at(-1)?.map((message) => message.content).join("\n") ?? "";

    // 1. handoff tail 用户消息冷恢复后仍在（最新用户请求原文保留）。
    expect(postResumeContext).toContain(tailMarker);
    // 2. handoff head 用户消息冷恢复后仍在。
    expect(postResumeContext).toContain(headMarker);
    // 3. compaction_elision 注记冷恢复后重建（省略区间有明确标注）。
    expect(postResumeContext).toContain("were omitted here during compaction");
    // 4. 摘要消息持久化时带恢复脚注，冷恢复后模型仍能看到旁车日志指引。
    expect(postResumeContext).toContain("## Context Recovery");

    // 5. 被省略的 u2 原文不出现在恢复后上下文，但可在旁车 JSONL 中查证。
    expect(postResumeContext).not.toContain(omittedMarker);
    const sessionLogDir = join(recoveryRoot, String(sessionId));
    const logFiles = await readdir(sessionLogDir);
    expect(logFiles.length).toBe(1);
    const logBody = await readFile(join(sessionLogDir, logFiles[0]!), "utf8");
    expect(logBody).toContain(omittedMarker);

    await rm(recoveryRoot, { recursive: true, force: true });
  });
});

function providerContentToText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (block && typeof block === "object" && "type" in block) {
          if (block.type === "text" && "text" in block) return String(block.text);
          return JSON.stringify(block);
        }
        return String(block ?? "");
      })
      .join("\n");
  }
  return String(content ?? "");
}

function withStreamTextFromGenerateText<
  TImplementation extends {
    generateText(request: ModelRequest): Promise<ModelResult>;
  },
>(implementation: TImplementation): TImplementation & {
  streamText(
    request: ModelRequest,
    observation: TestModelExecutionObservation,
  ): AsyncGenerator<ModelStreamEvent>;
} {
  return {
    ...implementation,
    async *streamText(
      request: ModelRequest,
      observation: TestModelExecutionObservation,
    ): AsyncGenerator<ModelStreamEvent> {
      const result = await implementation.generateText(request);
      if (result.text) {
        yield { id: "test-text", type: "text_start" } as ModelStreamEvent;
        yield { id: "test-text", text: result.text, type: "text_delta" } as ModelStreamEvent;
        yield { id: "test-text", type: "text_end" } as ModelStreamEvent;
      }
      yield {
        finishReason: result.finishReason,
        providerMetadata: result.providerMetadata,
        type: "finish",
        usage: result.usage,
      } as ModelStreamEvent;
    },
  };
}

// 精简 Recording store（模式同 runtime-compact.test.ts）：按插入顺序返回消息，
// 与 sqlite message.sequence 语义一致；getSessionStorageLocation 指向临时目录，
// 使旁车 JSONL 导出在测试内真实落盘。
function createRecoveryTestSessionStore(storageRoot: string): SessionStorePort {
  const sessions = new Map<string, SessionInfo>();
  const messages = new Map<string, MessageInfo>();
  const parts = new Map<string, MessagePart>();
  const todos = new Map<string, TodoItem[]>();
  const messageOrder: string[] = [];
  const partOrder: string[] = [];

  return {
    async createSession(input) {
      const now = Date.now();
      const session: SessionInfo = {
        ...input,
        taskType: input.taskType ?? "interactive",
        time: {
          created: input.time?.created ?? now,
          updated: input.time?.updated ?? now,
        },
      };
      sessions.set(input.id, session);
      return session;
    },
    async updateSession(input) {
      const current = sessions.get(input.id);
      if (!current) throw new Error(`Session not found: ${input.id}`);
      const next: SessionInfo = {
        ...current,
        title: input.title ?? current.title,
        time: {
          ...current.time,
          updated: Date.now(),
        },
      };
      sessions.set(input.id, next);
      return next;
    },
    async getSession(sessionID) {
      return sessions.get(sessionID) ?? null;
    },
    async listSessions() {
      return Array.from(sessions.values());
    },
    async saveMessage(input) {
      if (!messages.has(input.id)) messageOrder.push(input.id);
      messages.set(input.id, input);
    },
    async removeMessage(input) {
      messages.delete(input.messageID);
      for (const [partId, part] of parts) {
        if (part.sessionID === input.sessionID && part.messageID === input.messageID) {
          parts.delete(partId);
        }
      }
    },
    async savePart(input) {
      if (!parts.has(input.id)) partOrder.push(input.id);
      parts.set(input.id, input);
    },
    async removePart(input) {
      parts.delete(input.partID);
    },
    async messages(input): Promise<MessageWithParts[]> {
      return messageOrder
        .map((id) => messages.get(id))
        .filter((message): message is MessageInfo => !!message && message.sessionID === input.sessionID)
        .map((info) => ({
          info,
          parts: partOrder
            .map((id) => parts.get(id))
            .filter(
              (part): part is MessagePart =>
                !!part && part.sessionID === input.sessionID && part.messageID === info.id,
            ),
        }));
    },
    async readTodos(input) {
      return [...(todos.get(input.sessionID) ?? [])];
    },
    async updateTodos(input) {
      todos.set(input.sessionID, [...input.todos]);
    },
    async getProjectPermission() {
      return null;
    },
    async saveProjectPermission() {},
    async setRevert(input) {
      const current = sessions.get(input.sessionID);
      if (!current) throw new Error(`Session not found: ${input.sessionID}`);
      sessions.set(input.sessionID, { ...current, time: { ...current.time, updated: Date.now() } });
    },
    async clearRevert(sessionID) {
      const current = sessions.get(sessionID);
      if (!current) return;
      sessions.set(sessionID, {
        ...current,
        revert: undefined,
        time: { ...current.time, updated: Date.now() },
      });
    },
    async getSessionStorageLocation() {
      // 旁车 JSONL 与 session db 同根：测试内指向临时目录，真实落盘可断言。
      return storageRoot;
    },
  } satisfies SessionStorePort;
}
