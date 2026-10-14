import assert from "node:assert/strict";
import test from "node:test";
import {
  CliChatBotSessionBridge,
  parseCliPromptStream,
  type CliPromptRunRequest,
} from "../src/bot-session-bridge.js";

/**
 * Bot 的会话桥（PRD-Luan-Work.md FR-16 接线层）。
 *
 * 这一层决定"bot 的消息到底怎么落到 Luan 会话上"，所以断言集中在四件容易出错的事：
 * 会话 id 的续用与清理、并发提问的拒止、`/stop` 的语义、以及从 CLI 流式输出里取值只认最后一条 result。
 */

function createBridge(options: { run?: (request: CliPromptRunRequest) => Promise<unknown> } = {}) {
  const sessions = new Map<string, string>();
  const calls: CliPromptRunRequest[] = [];
  const bridge = new CliChatBotSessionBridge({
    runPrompt: async (request) => {
      calls.push(request);
      const custom = options.run?.(request);
      if (custom) return (await custom) as never;
      return { sessionId: "sess_first", text: `echo:${request.prompt}` };
    },
    sessions: {
      clear: (scope) => sessions.delete(scope),
      read: (scope) => sessions.get(scope) ?? null,
      write: (scope, sessionId) => sessions.set(scope, sessionId),
    },
  });
  return { bridge, calls, sessions };
}

test("首次提问不带 resume；拿到会话 id 后第二次提问自动续用", async () => {
  const { bridge, calls } = createBridge({});
  await bridge.ask("telegram:direct:42", "第一条");
  await bridge.ask("telegram:direct:42", "第二条");

  assert.equal(calls[0]?.resumeSessionId, undefined);
  assert.equal(calls[1]?.resumeSessionId, "sess_first");
});

test("不同 scope 互不串会话", async () => {
  const { bridge, calls } = createBridge({});
  await bridge.ask("telegram:direct:1", "a");
  await bridge.ask("telegram:direct:2", "b");
  assert.equal(calls[3 - 1]?.resumeSessionId, undefined, "另一个会话不该继承第一个的 sessionId");
});

test("/new：清掉会话 id，并把初始需求作为新会话的第一句", async () => {
  const { bridge, calls, sessions } = createBridge({});
  await bridge.ask("telegram:direct:42", "旧对话");
  const status = await bridge.startNewSession("telegram:direct:42", "新任务");

  assert.equal(calls[1]?.resumeSessionId, undefined, "新会话不得续用旧 id");
  assert.equal(calls[1]?.prompt, "新任务");
  assert.equal(status.hasSession, true);
  assert.equal(sessions.get("telegram:direct:42"), "sess_first");
});

test("同一 scope 并发提问被拒：后一条会读到前一条的半截上下文", async () => {
  let release: (() => void) | undefined;
  const { bridge } = createBridge({
    run: async () =>
      new Promise((resolve) => {
        release = () => resolve({ sessionId: "sess_slow", text: "done" });
      }),
  });

  const first = bridge.ask("telegram:direct:42", "慢任务");
  await assert.rejects(() => bridge.ask("telegram:direct:42", "插队"), /已有任务在运行/u);
  release?.();
  await first;
});

test("/stop：正在跑时返回 true 并让运行中的提问以中止收场；空闲时返回 false", async () => {
  let sawAbort = false;
  const { bridge } = createBridge({
    run: async (request) =>
      new Promise((resolve) => {
        request.signal?.addEventListener("abort", () => {
          sawAbort = true;
          resolve({ error: "已中止", text: "" });
        });
      }),
  });

  assert.equal(await bridge.stopCurrent("telegram:direct:42"), false, "空闲时必须如实返回 false");
  const running = bridge.ask("telegram:direct:42", "长任务");
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(await bridge.stopCurrent("telegram:direct:42"), true);
  await assert.rejects(() => running, /已中止/u);
  assert.equal(sawAbort, true);
});

test("失败会被记进 status.lastError，并抛给运行时让用户看到原因", async () => {
  const { bridge } = createBridge({ run: async () => ({ error: "provider 未配置", text: "" }) });
  await assert.rejects(() => bridge.ask("telegram:direct:42", "在吗"), /provider 未配置/u);
  const status = await bridge.describe("telegram:direct:42");
  assert.equal(status.lastError, "provider 未配置");
  assert.equal(status.running, false, "失败后不得留下 running 状态");
});

test("解析 CLI 流式输出：取最后一条 result 的 response 与会话 id", () => {
  const lines = [
    JSON.stringify({ sessionId: "sess_1", type: "system" }),
    JSON.stringify({ text: "中间进展", type: "assistant" }),
    JSON.stringify({ sessionId: "sess_1", response: "第一回合", type: "result" }),
    JSON.stringify({ sessionId: "sess_1", response: "最终答案", type: "result" }),
  ];
  assert.deepEqual(parseCliPromptStream(lines), { sessionId: "sess_1", text: "最终答案" });
});

test("解析容错：坏行与非 JSON 行被跳过，不因此丢掉答案", () => {
  const lines = [
    "这不是 JSON",
    JSON.stringify({ response: "答案", type: "result" }),
    JSON.stringify({ noise: true }),
  ];
  assert.deepEqual(parseCliPromptStream(lines), { text: "答案" });
});
