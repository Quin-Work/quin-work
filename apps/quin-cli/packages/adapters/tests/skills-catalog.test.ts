import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCatalogSkillPort, createSkillCatalogSource } from "../src/skills/catalog.js";

/**
 * 实时目录的接线：首载即快照、loadSkill 读快照命中项的正文、未命中 flush 后重判。
 *
 * watcher 由全局 setup 的 chokidar mock 顶掉（Windows 上真实 watcher 会打崩 worker），
 * 所以这里只验「读盘 + 快照 + 端口语义」，事件驱动的重读由 `watched-source` 的契约用例覆盖。
 */
async function withCatalog(
  run: (input: { root: string; home: string; workspace: string }) => Promise<void>,
): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "quin-skill-catalog-"));
  const home = join(root, "home");
  const workspace = join(root, "workspace");
  try {
    await mkdir(workspace, { recursive: true });
    await run({ root, home, workspace });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function writeSkill(home: string, name: string, description: string): Promise<void> {
  const directory = join(home, ".quin", "skills", name);
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "SKILL.md"),
    ["---", `name: ${name}`, `description: ${description}`, "---", "", "正文"].join("\n"),
  );
}

describe("Skill 实时目录", () => {
  it("首载即快照；端口读快照命中项的正文", async () => {
    await withCatalog(async ({ root, home, workspace }) => {
      await writeSkill(home, "alpha", "第一个技能");
      const source = await createSkillCatalogSource({
        homeDirectory: home,
        workingDirectory: workspace,
        configPaths: [],
        pluginStorageRoot: join(root, "plugins"),
        pluginRoots: [],
        bundledRoots: [],
      });
      try {
        expect(source.getSnapshot().skills.map((skill) => skill.name)).toContain("alpha");
        const port = createCatalogSkillPort(source);
        const loaded = await port.loadSkill({ name: "alpha", workingDirectory: workspace });
        expect(loaded.metadata.name).toBe("alpha");
        expect(loaded.content).toContain("正文");
        expect(port.currentCatalog().skills.length).toBe(source.getSnapshot().skills.length);
      } finally {
        source.close();
      }
    });
  });

  it("未命中的名字 flush 之后仍然没有就抛 SkillNotFoundError", async () => {
    await withCatalog(async ({ root, home, workspace }) => {
      const source = await createSkillCatalogSource({
        homeDirectory: home,
        workingDirectory: workspace,
        configPaths: [],
        pluginStorageRoot: join(root, "plugins"),
        pluginRoots: [],
        bundledRoots: [],
      });
      try {
        const port = createCatalogSkillPort(source);
        await expect(
          port.loadSkill({ name: "missing", workingDirectory: workspace }),
        ).rejects.toThrow(/Skill not found/);
      } finally {
        source.close();
      }
    });
  });

  it("close 幂等，关闭后 flush 不再重读", async () => {
    await withCatalog(async ({ root, home, workspace }) => {
      await writeSkill(home, "alpha", "第一个技能");
      const source = await createSkillCatalogSource({
        homeDirectory: home,
        workingDirectory: workspace,
        configPaths: [],
        pluginStorageRoot: join(root, "plugins"),
        pluginRoots: [],
        bundledRoots: [],
      });
      const before = source.getSnapshot();
      source.close();
      source.close();
      await source.flush();
      expect(source.getSnapshot()).toBe(before);
    });
  });
});
