import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeProjectCandidateKey } from "../src/main/externalImport/projectCategory.js";

const dirs: string[] = [];
async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.doUnmock("node:os");
  vi.resetModules();
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("项目候选", () => {
  it("路径键折叠斜杠、尾斜杠与 Windows 大小写", () => {
    expect(normalizeProjectCandidateKey("D:\\Work\\Proj\\", "win32")).toBe("d:/work/proj");
    expect(normalizeProjectCandidateKey("d:/work/./proj", "win32")).toBe("d:/work/proj");
    expect(normalizeProjectCandidateKey("/Users/Me/Proj/", "darwin")).toBe("/Users/Me/Proj");
  });

  it("Codex state_5.sqlite 的 threads.cwd 与项目表都会成为候选，且只保留存在的目录", async () => {
    const home = await tempDir("quin-proj-home-");
    const existing = join(home, "proj-a");
    await mkdir(existing, { recursive: true });
    await mkdir(join(home, ".codex"), { recursive: true });
    const db = new DatabaseSync(join(home, ".codex", "state_5.sqlite"));
    db.exec("CREATE TABLE threads (id TEXT PRIMARY KEY, cwd TEXT)");
    db.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t1", existing);
    db.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t2", join(home, "missing"));
    db.close();
    // 会话适配器（如 Codex）按 homedir 扫会话工作区；固定到临时 home，避免读到本机真实数据。
    vi.doMock("node:os", async () => {
      const actual = await vi.importActual<typeof import("node:os")>("node:os");
      return { ...actual, homedir: () => home };
    });
    const { scanProjectCandidates } = await import("../src/main/externalImport/projectCategory.js");
    const items = await scanProjectCandidates({ sourceId: "codex", home, env: {}, platform: process.platform });
    expect(items.map((item) => item.path)).toEqual([existing]);
    expect(items[0]?.name).toBe("proj-a");
    expect(items[0]?.exists).toBe(true);
  });

  it("Reasonix desktop-projects.json 取自 home，serve-workspaces.json 支持裸数组形态", async () => {
    const tempHome = await tempDir("quin-proj-reasonix-home-");
    const reasonixHome = join(tempHome, "reasonix-home");
    const reasonixState = join(tempHome, "reasonix-state");
    const desktopProject = join(tempHome, "desktop-proj");
    const serveWorkspace = join(tempHome, "serve-proj");
    const stateWorkspace = join(tempHome, "state-proj");
    await Promise.all([
      mkdir(reasonixHome, { recursive: true }),
      mkdir(reasonixState, { recursive: true }),
      mkdir(desktopProject, { recursive: true }),
      mkdir(serveWorkspace, { recursive: true }),
      mkdir(stateWorkspace, { recursive: true }),
      mkdir(join(reasonixState, "desktop"), { recursive: true }),
    ]);
    // Reasonix 桌面端工作区清单：Global 等项目的真实 root 在 desktop/workspace-state-v1.json。
    await writeFile(
      join(reasonixState, "desktop", "workspace-state-v1.json"),
      JSON.stringify({ workspaces: { global: { root: stateWorkspace, title: "Global" } } }),
      "utf8",
    );
    // 桌面项目清单放在 home（<HOME>/desktop-projects.json），而不是 state 目录。
    await writeFile(
      join(reasonixHome, "desktop-projects.json"),
      JSON.stringify({ projects: [{ root: desktopProject }] }),
      "utf8",
    );
    // serve-workspaces.json 用裸数组形态（非对象）放在 state 目录。
    await writeFile(
      join(reasonixState, "serve-workspaces.json"),
      JSON.stringify([serveWorkspace]),
      "utf8",
    );
    // 隔离本机真实会话数据：会话适配器按 homedir 与 REASONIX_* 环境变量扫描。
    vi.stubEnv("REASONIX_HOME", reasonixHome);
    vi.stubEnv("REASONIX_STATE_HOME", reasonixState);
    vi.doMock("node:os", async () => {
      const actual = await vi.importActual<typeof import("node:os")>("node:os");
      return { ...actual, homedir: () => tempHome };
    });
    const { scanProjectCandidates } = await import("../src/main/externalImport/projectCategory.js");
    const items = await scanProjectCandidates({
      sourceId: "reasonix",
      home: tempHome,
      env: {
        REASONIX_HOME: reasonixHome,
        REASONIX_STATE_HOME: reasonixState,
      },
      platform: process.platform,
    });
    expect(items.map((item) => item.path).sort()).toEqual(
      [desktopProject, serveWorkspace, stateWorkspace].sort(),
    );
    expect(items.map((item) => item.name).sort()).toEqual(["desktop-proj", "serve-proj", "state-proj"]);
    expect(items.every((item) => item.exists)).toBe(true);
  });

  it("Reasonix 桌面端的 Global 工作区（workspace-state-v1.json）也能成为项目候选", async () => {
    const tempHome = await tempDir("quin-proj-reasonix-global-");
    const reasonixState = join(tempHome, "reasonix-state");
    const globalRoot = join(tempHome, "global-workspace");
    await Promise.all([
      mkdir(join(reasonixState, "desktop"), { recursive: true }),
      mkdir(globalRoot, { recursive: true }),
    ]);
    await writeFile(
      join(reasonixState, "desktop", "workspace-state-v1.json"),
      JSON.stringify({ workspaces: { global: { root: globalRoot, title: "Global" } } }),
      "utf8",
    );
    vi.stubEnv("REASONIX_HOME", join(tempHome, "reasonix-home"));
    vi.stubEnv("REASONIX_STATE_HOME", reasonixState);
    vi.doMock("node:os", async () => {
      const actual = await vi.importActual<typeof import("node:os")>("node:os");
      return { ...actual, homedir: () => tempHome };
    });
    const { scanProjectCandidates } = await import("../src/main/externalImport/projectCategory.js");
    const items = await scanProjectCandidates({
      sourceId: "reasonix",
      home: tempHome,
      env: { REASONIX_HOME: join(tempHome, "reasonix-home"), REASONIX_STATE_HOME: reasonixState },
      platform: process.platform,
    });
    expect(items.map((item) => item.path)).toContain(globalRoot);
  });

  it("Trae 不提供项目类目（注册表缺省原因 workspacePathUnavailable）", async () => {
    const { resolveExternalImportCategoryProvider, resolveUnsupportedCategoryReason } = await import(
      "../src/main/externalImport/categoryRegistry.js"
    );
    expect(resolveExternalImportCategoryProvider("trae", "projects")).toBeNull();
    expect(resolveUnsupportedCategoryReason("trae", "projects")).toBe("workspacePathUnavailable");
  });
});
