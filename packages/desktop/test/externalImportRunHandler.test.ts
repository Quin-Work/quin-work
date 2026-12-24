/**
 * 「从应用导入」IPC 契约单测。
 *
 * 这里锁的是 main 与 renderer 之间的**归属契约**：renderer 传进来的
 * `sessionTargets`（它已经按"原路径匹配优先、匹配不到用用户指定"解析好）必须被原样采信，
 * 而不是 main 自己再猜一次；解析不出来的会话要如实进 `skipped`。
 *
 * 入口的会话记录仍走专属链路；检测结果新增 categories 后旧的 sessions 字段保留为
 * 过渡投影，本文件同时锁定两者的一致性。非会话类目由注册表决定（本阶段尚无 provider）。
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

const ORIGINAL_REASONIX_HOME = process.env.REASONIX_HOME;
const ORIGINAL_REASONIX_STATE_HOME = process.env.REASONIX_STATE_HOME;

beforeEach(async () => {
  // 固定 Reasonix 根到 fixture 的 .reasonix 目录，并清空 state 覆盖，避免读到本机真实应用数据。
  process.env.REASONIX_HOME = join(FIXTURE_HOME, ".reasonix");
  delete process.env.REASONIX_STATE_HOME;
  await registerHandlers();
});

afterEach(() => {
  if (ORIGINAL_REASONIX_HOME === undefined) {
    delete process.env.REASONIX_HOME;
  } else {
    process.env.REASONIX_HOME = ORIGINAL_REASONIX_HOME;
  }
  if (ORIGINAL_REASONIX_STATE_HOME === undefined) {
    delete process.env.REASONIX_STATE_HOME;
  } else {
    process.env.REASONIX_STATE_HOME = ORIGINAL_REASONIX_STATE_HOME;
  }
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

  it("检测结果按类目返回，会话计数来自解析器真正会读的文件集合", async () => {
    const handler = handlers.get("quin:external-import-inspect");
    const inspect = (await handler?.({}, undefined)) as {
      sources: Array<{
        id: string;
        detected: boolean;
        sessions: { count: number; supported: boolean; reason?: string };
        categories: Record<
          string,
          { supported: boolean; total: number; reason?: string }
        >;
      }>;
    };

    // 状态里固定带 categories：会话 + 四个非会话类目（本任务尚无 provider，均如实报不支持）。
    expect(Object.keys(inspect.sources[0] ?? {}).sort()).toEqual([
      "categories",
      "detected",
      "id",
      "sessions",
      "sourceDir",
    ]);
    expect(inspect.sources[0]?.categories.sessions).toEqual(
      inspect.sources[0]?.sessions.supported
        ? { supported: true, total: inspect.sources[0]?.sessions.count }
        : {
            supported: false,
            reason: inspect.sources[0]?.sessions.reason,
            total: inspect.sources[0]?.sessions.count,
          },
    );

    const byId = new Map(inspect.sources.map((source) => [source.id, source.sessions]));
    expect(byId.get("qoder")).toEqual({ found: true, count: 1, supported: true });
    expect(byId.get("trae")).toEqual({
      found: false,
      count: 0,
      supported: false,
      reason: "memorySummaryOnly",
    });

    // Reasonix 来源已注册：fixture 里存在 `.reasonix/sessions/rs-1.jsonl`，
    // 计数只认主会话文件（sidecar `rs-1.events.jsonl` 不计入）。
    const reasonix = inspect.sources.find((source) => source.id === "reasonix");
    expect(reasonix).toMatchObject({ id: "reasonix", detected: true });
    expect(reasonix?.categories.sessions).toEqual({
      supported: true,
      total: 1,
    });
  });

  it("Reasonix 会话按 renderer 指定的目标工作区导入，标题取 meta 的 custom_title", async () => {
    const result = await invokeRun({
      sourceId: "reasonix",
      workspacePath: "D:\\target",
      sessionTargets: [{ sessionId: "rs-1", workspacePath: "D:\\target" }],
    });

    expect(result.errors).toEqual([]);
    expect(result.skipped).toEqual([]);
    expect(result.sessionItems).toHaveLength(1);
    expect(result.sessionItems[0]).toMatchObject({
      sourceId: "reasonix",
      sessionId: "rs-1",
      workspacePath: "D:\\target",
      title: "Reasonix 会话",
    });
    expect(result.sessionItems[0]?.messages.map((message) => [message.role, message.content])).toEqual([
      ["user", "reasonix 第一条用户输入"],
      ["assistant", "reasonix 第一条助手回复"],
    ]);
  });
});
