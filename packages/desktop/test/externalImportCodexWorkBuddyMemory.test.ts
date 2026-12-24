import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { scanCodexMemory } from "../src/main/externalImport/codexMemoryProvider.js";
import { scanWorkBuddyMemory } from "../src/main/externalImport/workbuddyMemoryProvider.js";

const dirs: string[] = [];
async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Codex / WorkBuddy 记忆", () => {
  it("Codex：thread 有存在的 cwd → 项目记忆；无 cwd → 全局记忆；空正文跳过", async () => {
    const home = await tempDir("quin-codex-mem-");
    const workspacePath = join(home, "project");
    await mkdir(join(home, ".codex"), { recursive: true });
    await mkdir(workspacePath, { recursive: true });
    const stateDb = new DatabaseSync(join(home, ".codex", "state_5.sqlite"));
    stateDb.exec("CREATE TABLE threads (id TEXT PRIMARY KEY, cwd TEXT)");
    stateDb.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t1", workspacePath);
    stateDb.prepare("INSERT INTO threads (id, cwd) VALUES (?, ?)").run("t2", "");
    stateDb.close();
    const memDb = new DatabaseSync(join(home, ".codex", "memories_1.sqlite"));
    memDb.exec(
      "CREATE TABLE stage1_outputs (thread_id TEXT PRIMARY KEY, raw_memory TEXT, rollout_summary TEXT, rollout_slug TEXT)",
    );
    const insert = memDb.prepare(
      "INSERT INTO stage1_outputs (thread_id, raw_memory, rollout_summary, rollout_slug) VALUES (?, ?, ?, ?)",
    );
    insert.run("t1", "项目事实正文", "项目摘要", "project-fact");
    insert.run("t2", "全局事实正文", "", "global-fact");
    insert.run("t3", "", "", "empty");
    memDb.close();
    const result = await scanCodexMemory({ home });
    expect(result.items).toHaveLength(2);
    expect(result.items.find((item) => item.key === "codex-memory:t1")).toMatchObject({
      scope: "project",
      workspacePath,
      fileName: "project-fact.md",
      title: "项目摘要",
    });
    expect(result.items.find((item) => item.key === "codex-memory:t1")?.workspaceId).toMatch(
      /^project-/u,
    );
    expect(result.items.find((item) => item.key === "codex-memory:t2")).toMatchObject({
      scope: "global",
      fileName: "global-fact.md",
      content: "## global-fact\n\n全局事实正文",
    });
    expect(result.skipped).toBe(1);
  });

  it("WorkBuddy：memory/*.md 变成全局记忆，忽略 .bak", async () => {
    const home = await tempDir("quin-wb-mem-");
    const dir = join(home, ".workbuddy", "memory");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "u1_memory.md"), "用户偏好中文", "utf-8");
    await writeFile(join(dir, "u1_memory.md.bak"), "旧内容", "utf-8");
    const result = await scanWorkBuddyMemory({ home });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: "memory",
      key: "workbuddy-memory:u1_memory.md",
      scope: "global",
      fileName: "u1_memory.md",
      content: "## u1_memory\n\n用户偏好中文",
    });
  });
});
