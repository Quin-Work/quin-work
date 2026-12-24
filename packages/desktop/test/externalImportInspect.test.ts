/**
 * 数据导入 inspect / scanCategory 的 main 侧契约测试：
 * - inspect 带 workspacePath 时统计工作区级能力（project-scope Skill / Command / Plugin / MCP）；
 * - detected 综合多路证据（目录 / 会话读数 / 类目条目），Qoder 国内版与 Reasonix state-only 不被误判未检测；
 * - provider 抛错不得伪装成「0 条」：inspect 返回 reason=scanFailed，scanCategory 通过 IPC 拒绝。
 */
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExternalImportInspectResult } from "@quin/shared";

type Handler = (event: unknown, payload: unknown) => Promise<unknown>;
const handlers = new Map<string, Handler>();

vi.mock("electron", () => ({
  ipcMain: {
    handle: (channel: string, handler: Handler) => {
      handlers.set(channel, handler);
    },
  },
}));

/** 需要隔离的环境变量：逐项记录原值，用例结束后还原（未定义用 delete）。 */
const ENV_KEYS = [
  "HOME",
  "USERPROFILE",
  "APPDATA",
  "REASONIX_HOME",
  "REASONIX_STATE_HOME",
  "QUIN_DATA_BASE_DIR",
] as const;
const originalEnv = new Map<string, string | undefined>(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);
const dirs: string[] = [];

async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

/** 以指定 home 充当节点 homedir 重新注册全部 external-import IPC handler。 */
async function registerWithHome(home: string): Promise<void> {
  handlers.clear();
  vi.resetModules();
  vi.doMock("node:os", async () => {
    const actual = await vi.importActual<typeof import("node:os")>("node:os");
    return { ...actual, homedir: () => home };
  });
  const { registerDesktopExternalImportIpc } = await import(
    "../src/main/desktopExternalImport.js"
  );
  registerDesktopExternalImportIpc();
}

/** 隔离所有 home / 数据目录相关环境变量，并注册 handler；返回临时 home。 */
async function prepareIsolatedHome(): Promise<string> {
  const home = await tempDir("quin-import-home-");
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  process.env.APPDATA = join(home, "AppData", "Roaming");
  process.env.REASONIX_HOME = join(home, ".reasonix");
  delete process.env.REASONIX_STATE_HOME;
  // 让台账落在临时目录，避免读写本机真实配置。
  process.env.QUIN_DATA_BASE_DIR = home;
  await registerWithHome(home);
  return home;
}

async function invokeInspect(request?: unknown): Promise<ExternalImportInspectResult> {
  const handler = handlers.get("quin:external-import-inspect");
  if (!handler) {
    throw new Error("ExternalImportInspect handler 未注册");
  }
  return (await handler({}, request)) as ExternalImportInspectResult;
}

async function invokeScanCategory(request: unknown): Promise<unknown> {
  const handler = handlers.get("quin:external-import-scan-category");
  if (!handler) {
    throw new Error("ExternalImportScanCategory handler 未注册");
  }
  return handler({}, request);
}

beforeEach(() => {
  handlers.clear();
});

afterEach(async () => {
  for (const key of ENV_KEYS) {
    const value = originalEnv.get(key);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  vi.doUnmock("node:os");
  vi.resetModules();
  handlers.clear();
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("数据导入 inspect 工作区级能力与检测判定", () => {
  it("inspect 带 workspacePath 时把工作区级能力计入 capabilities", async () => {
    await prepareIsolatedHome();
    const workspace = await tempDir("quin-import-ws-");
    const skillDir = join(workspace, ".claude", "skills", "ws-skill");
    await mkdir(skillDir, { recursive: true });
    await writeFile(
      join(skillDir, "SKILL.md"),
      "---\nname: ws-skill\ndescription: demo\n---\n# ws-skill\n",
      "utf-8",
    );

    // 不带 workspacePath：工作区级能力不计入，total 为 0。
    const withoutWorkspace = await invokeInspect(undefined);
    const claudeWithout = withoutWorkspace.sources.find((source) => source.id === "claude-code");
    expect(claudeWithout?.categories.capabilities).toMatchObject({
      supported: true,
      total: 0,
      breakdown: { skills: 0, mcp: 0, plugins: 0, commands: 0 },
    });

    // 带 workspacePath：工作区级 skill 被统计，且因有可导入条目判定为 detected。
    const withWorkspace = await invokeInspect({ workspacePath: workspace });
    const claudeWith = withWorkspace.sources.find((source) => source.id === "claude-code");
    expect(claudeWith?.categories.capabilities).toMatchObject({
      supported: true,
      total: 1,
      breakdown: { skills: 1, mcp: 0, plugins: 0, commands: 0 },
    });
    expect(claudeWith?.detected).toBe(true);
  });

  it("只有 ~/.qoder-cn 会话的 Qoder 国内版用户仍判定为已检测", async () => {
    const home = await prepareIsolatedHome();
    const projectsDir = join(home, ".qoder-cn", "projects", "C--demo");
    await mkdir(projectsDir, { recursive: true });
    await writeFile(join(projectsDir, "cn-1.jsonl"), "", "utf-8");

    const result = await invokeInspect(undefined);
    const qoder = result.sources.find((source) => source.id === "qoder");
    expect(qoder?.sessions).toMatchObject({ found: true, count: 1, supported: true });
    // ~/.qoder 不存在，但会话解析器实际读到 ~/.qoder-cn 的数据 → 已检测。
    expect(qoder?.detected).toBe(true);
  });

  it("只配置 REASONIX_STATE_HOME 的 Reasonix 用户仍判定为已检测", async () => {
    await prepareIsolatedHome();
    const state = await tempDir("quin-import-reasonix-state-");
    await mkdir(join(state, "sessions"), { recursive: true });
    await writeFile(
      join(state, "sessions", "rs-9.jsonl"),
      JSON.stringify({ role: "user", content: "hello" }) + "\n",
      "utf-8",
    );
    process.env.REASONIX_STATE_HOME = state;

    const result = await invokeInspect(undefined);
    const reasonix = result.sources.find((source) => source.id === "reasonix");
    expect(reasonix?.sessions).toMatchObject({ found: true, count: 1, supported: true });
    // 默认 home 不存在，但 state 里有会话文件 → 已检测。
    expect(reasonix?.detected).toBe(true);
  });

  it("provider 抛错：inspect 标 reason=scanFailed 而非假 0 条，scanCategory 直接拒绝", async () => {
    await prepareIsolatedHome();
    const registry = await import("../src/main/externalImport/categoryRegistry.js");
    const throwingProvider = {
      sourceId: "kimi-code" as const,
      category: "memory" as const,
      async scan(): Promise<{ items: []; skipped: number }> {
        throw new Error("provider boom");
      },
    };
    registry.EXTERNAL_IMPORT_CATEGORY_PROVIDERS.push(throwingProvider);
    try {
      const result = await invokeInspect(undefined);
      const kimi = result.sources.find((source) => source.id === "kimi-code");
      expect(kimi?.categories.memory).toMatchObject({
        supported: true,
        total: 0,
        reason: "scanFailed",
      });

      // UI 的 scanCategory 调用需要捕获拒绝后进入 scanFailed 错误态，不能收到假成功。
      await expect(
        invokeScanCategory({ sourceId: "kimi-code", category: "memory" }),
      ).rejects.toThrow("provider boom");
    } finally {
      const index = registry.EXTERNAL_IMPORT_CATEGORY_PROVIDERS.indexOf(throwingProvider);
      if (index >= 0) {
        registry.EXTERNAL_IMPORT_CATEGORY_PROVIDERS.splice(index, 1);
      }
    }
  });
});
