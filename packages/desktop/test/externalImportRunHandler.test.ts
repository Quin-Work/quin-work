/**
 * 「从应用导入」IPC 契约单测。
 *
 * 这里锁的是 main 与 renderer 之间的**归属契约**：renderer 传进来的
 * `sessionTargets`（它已经按"原路径匹配优先、匹配不到用用户指定"解析好）必须被原样采信，
 * 而不是 main 自己再猜一次；解析不出来的会话要如实进 `skipped`。
 *
 * 入口只做会话记录：检测结果里没有别的类别，导入结果里也没有记忆/MCP 的位置。
 */
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExternalImportRunRequest, ExternalImportRunResult } from "@quin/shared";

const FIXTURES = fileURLToPath(new URL("./fixtures/externalImport", import.meta.url));
const FIXTURE_HOME = join(FIXTURES, "home");

type Handler = (event: unknown, payload: unknown) => Promise<unknown>;
const handlers = new Map<string, Handler>();

vi.mock("electron", () => ({
  ipcMain: {
    handle: (channel: string, handler: Handler) => {
      handlers.set(channel, handler);
    },
  },
}));

async function registerHandlers(): Promise<void> {
  handlers.clear();
  vi.resetModules();
  vi.doMock("node:os", async () => {
    const actual = await vi.importActual<typeof import("node:os")>("node:os");
    return { ...actual, homedir: () => FIXTURE_HOME };
  });
  const { registerDesktopExternalImportIpc } = await import(
    "../src/main/desktopExternalImport.js"
  );
  registerDesktopExternalImportIpc();
}

async function invokeRun(request: ExternalImportRunRequest): Promise<ExternalImportRunResult> {
  const handler = handlers.get("quin:external-import-run");
  if (!handler) {
    throw new Error("ExternalImportRun handler 未注册");
  }
  return (await handler({}, request)) as ExternalImportRunResult;
}

beforeEach(async () => {
  await registerHandlers();
});

afterEach(() => {
  vi.doUnmock("node:os");
  vi.resetModules();
  handlers.clear();
});

describe("从应用导入的会话 IPC", () => {
  it("按 renderer 给定的目标工作区解析正文，不自己再猜归属", async () => {
    const result = await invokeRun({
      sourceId: "qoder",
      workspacePath: "D:\\current-proj",
      sessionTargets: [{ sessionId: "demo-session", workspacePath: "D:\\fallback-proj" }],
    });

    expect(result.errors).toEqual([]);
    expect(result.skipped).toEqual([]);
    expect(result.sessionItems).toHaveLength(1);
    expect(result.sessionItems[0]).toMatchObject({
      sourceId: "qoder",
      sessionId: "demo-session",
      // 来源日志里的 cwd 是 D:\demo-proj，但 renderer 决定挂到 fallback——
      // main 必须采信这个决定，否则 taskId（含 workspacePath 哈希）会与 renderer 的预期漂移。
      workspacePath: "D:\\fallback-proj",
    });
    expect(result.sessionItems[0]?.messages.map((message) => message.content)).toEqual([
      "fixture 里的第一句用户输入",
      "fixture 里的第一条助手回复",
      "fixture 里的第二句用户输入",
      "fixture 里的第二条助手回复",
    ]);
  });

  it("导入结果只有会话一项：记忆与 MCP 不再是这个入口的产物", async () => {
    const result = await invokeRun({
      sourceId: "qoder",
      workspacePath: "D:\\current-proj",
      sessionTargets: [{ sessionId: "demo-session", workspacePath: "D:\\current-proj" }],
    });

    expect(Object.keys(result).sort()).toEqual(["errors", "sessionItems", "skipped"]);
  });

  it("来源侧已不存在的会话如实进 skipped，而不是静默少导一条", async () => {
    const result = await invokeRun({
      sourceId: "qoder",
      workspacePath: "D:\\current-proj",
      sessionTargets: [
        { sessionId: "demo-session", workspacePath: "D:\\current-proj" },
        { sessionId: "gone-session", workspacePath: "D:\\current-proj" },
      ],
    });

    expect(result.sessionItems).toHaveLength(1);
    expect(result.skipped).toContain("session gone-session");
  });

  it("不支持导入会话的来源如实报错，而不是返回空结果假装成功", async () => {
    const result = await invokeRun({
      sourceId: "trae",
      workspacePath: "D:\\current-proj",
      sessionTargets: [{ sessionId: "whatever", workspacePath: "D:\\current-proj" }],
    });

    expect(result.sessionItems).toEqual([]);
    expect(result.errors.some((error) => error.includes("不支持导入会话记录"))).toBe(true);
  });

  it("扫描接口按来源返回可导入会话与真实条数", async () => {
    const handler = handlers.get("quin:external-import-scan-sessions");
    expect(handler).toBeDefined();

    const qoder = (await handler?.({}, { sourceId: "qoder" })) as {
      candidates: Array<{ sessionId: string; messageCount: number; workspacePath?: string }>;
    };
    expect(qoder.candidates).toEqual([
      expect.objectContaining({
        sessionId: "demo-session",
        messageCount: 4,
        workspacePath: "D:\\demo-proj",
      }),
    ]);

    // Trae 只有记忆摘要：没有候选，而不是报一堆导不动的"会话"。
    const trae = (await handler?.({}, { sourceId: "trae" })) as { candidates: unknown[] };
    expect(trae.candidates).toEqual([]);
  });

  it("检测结果只有会话一个类别，计数来自解析器真正会读的文件集合", async () => {
    const handler = handlers.get("quin:external-import-inspect");
    const inspect = (await handler?.({}, undefined)) as {
      sources: Array<{
        id: string;
        sessions: { count: number; supported: boolean; reason?: string };
      }>;
    };

    // 状态里只有会话一个类别：定时任务/记忆/MCP 已经从这个入口移除。
    expect(Object.keys(inspect.sources[0] ?? {}).sort()).toEqual([
      "detected",
      "id",
      "sessions",
      "sourceDir",
    ]);

    const byId = new Map(inspect.sources.map((source) => [source.id, source.sessions]));
    expect(byId.get("qoder")).toEqual({ found: true, count: 1, supported: true });
    expect(byId.get("trae")).toEqual({
      found: false,
      count: 0,
      supported: false,
      reason: "memorySummaryOnly",
    });
  });
});
