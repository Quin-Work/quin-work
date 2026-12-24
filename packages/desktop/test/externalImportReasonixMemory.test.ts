import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildReasonixSlugWorkspaceMap,
  parseReasonixMemoryFile,
  reasonixWorkspaceSlug,
  scanReasonixMemory,
} from "../src/main/externalImport/reasonixMemoryProvider.js";

const dirs: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-reasonix-memory-"));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Reasonix 记忆解析", () => {
  it("解析 frontmatter（含嵌套 metadata），正文保留", () => {
    const parsed = parseReasonixMemoryFile(
      [
        "---",
        "name: prefer-tabs",
        "description: 偏好制表符",
        "metadata:",
        "  type: feedback",
        "  scope: project",
        "---",
        "",
        "用户喜欢制表符缩进。",
      ].join("\n"),
      "fact-1.md",
    );
    expect(parsed).toMatchObject({
      title: "prefer-tabs",
      description: "偏好制表符",
      memoryType: "feedback",
      body: "用户喜欢制表符缩进。",
    });
  });

  it("没有 frontmatter 时返回 null；全局/项目记忆都输出 raw 内容并跳过 MEMORY.md", async () => {
    expect(parseReasonixMemoryFile("plain text", "x.md")).toBeNull();
    const state = await tempDir();
    const globalDir = join(state, "memory", "global");
    const projMemDir = join(state, "projects", "my-slug", "memory");
    await mkdir(globalDir, { recursive: true });
    await mkdir(projMemDir, { recursive: true });
    await writeFile(join(globalDir, "MEMORY.md"), "# index", "utf-8");
    const globalContent = "---\nname: g1\ndescription: 全局\ntype: user\n---\n\n全局事实";
    await writeFile(join(globalDir, "g1.md"), globalContent, "utf-8");
    const projContent = "---\nname: p1\ndescription: 项目\nmetadata:\n  type: project\n---\n\n项目事实";
    await writeFile(join(projMemDir, "p1.md"), projContent, "utf-8");

    const result = await scanReasonixMemory({
      state,
      resolveSlugWorkspacePath: (slug) => (slug === "my-slug" ? "D:/proj" : undefined),
      resolveWorkspaceId: () => "proj-0123456789abcdef",
    });
    expect(result.items.map((item) => item.key)).toEqual([
      "memory:global:g1.md",
      "memory:project:my-slug:p1.md",
    ]);
    expect(result.items[0]).toMatchObject({ scope: "global", fileName: "g1.md", content: globalContent, memoryType: "user" });
    expect(result.items[1]).toMatchObject({
      scope: "project",
      workspacePath: "D:/proj",
      workspaceId: "proj-0123456789abcdef",
      fileName: "p1.md",
      content: projContent,
    });
  });

  it("reasonixWorkspaceSlug 保留大小写，仅把 : \\ / 逐字符替换为 -", () => {
    // Windows 盘符 + 反斜杠：保留大小写，不因平台小写化
    expect(reasonixWorkspaceSlug("D:\\projects\\PaiClaw\\Demo")).toBe("D--projects-PaiClaw-Demo");
    // 混合正斜杠与盘符冒号
    expect(reasonixWorkspaceSlug("C:/Users/MiXed/RepoName")).toBe("C--Users-MiXed-RepoName");
    // POSIX 绝对路径：前导 / 也替换为 -
    expect(reasonixWorkspaceSlug("/home/User/MyProj")).toBe("-home-User-MyProj");
  });

  it("真实会话 meta 的 workspace_root 反查项目 slug，项目记忆正常产出且 workspacePath 正确", async () => {
    const state = await tempDir();
    const workspaceRoot = "D:\\projects\\PaiClaw\\Demo";
    // 真实 Reasonix 目录 slug 由 workspace_root 逐字符替换得来，保留大小写
    const slug = reasonixWorkspaceSlug(workspaceRoot);
    expect(slug).toBe("D--projects-PaiClaw-Demo");
    const sessionsDir = join(state, "sessions");
    await mkdir(sessionsDir, { recursive: true });
    await writeFile(
      join(sessionsDir, "s-1.jsonl.meta"),
      JSON.stringify({ id: "s-1", workspace_root: workspaceRoot }),
      "utf-8",
    );
    const projMemDir = join(state, "projects", slug, "memory");
    await mkdir(projMemDir, { recursive: true });
    const content = "---\nname: case-slug\ndescription: 项目记忆\nmetadata:\n  type: project\n---\n\n真实 slug 保留大小写。";
    await writeFile(join(projMemDir, "m1.md"), content, "utf-8");

    const map = await buildReasonixSlugWorkspaceMap(state);
    expect(map.get(slug)).toBe(workspaceRoot);

    // 不注入 resolveSlugWorkspacePath，走会话 meta 自动反查
    const result = await scanReasonixMemory({
      state,
      resolveWorkspaceId: () => "proj-fedcba9876543210",
    });
    expect(result.skipped).toBe(0);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      kind: "memory",
      key: `memory:project:${slug}:m1.md`,
      scope: "project",
      workspacePath: workspaceRoot,
      workspaceId: "proj-fedcba9876543210",
      fileName: "m1.md",
      content,
      memoryType: "project",
    });
  });

  it("项目 slug 无对应 workspace_root 时整目录记忆计入 skipped", async () => {
    const state = await tempDir();
    const orphanDir = join(state, "projects", "Orphan-Slug", "memory");
    await mkdir(orphanDir, { recursive: true });
    await writeFile(join(orphanDir, "a.md"), "---\nname: orphan-a\n---\n\n孤儿 A", "utf-8");
    await writeFile(join(orphanDir, "b.md"), "---\nname: orphan-b\n---\n\n孤儿 B", "utf-8");
    // 另一个项目的 meta 不应把孤儿 slug 误配走
    const sessionsDir = join(state, "sessions");
    await mkdir(sessionsDir, { recursive: true });
    await writeFile(
      join(sessionsDir, "s-1.jsonl.meta"),
      JSON.stringify({ id: "s-1", workspace_root: "D:\\projects\\Other" }),
      "utf-8",
    );

    const result = await scanReasonixMemory({
      state,
      resolveWorkspaceId: () => "proj-0123456789abcdef",
    });
    expect(result.items).toEqual([]);
    expect(result.skipped).toBe(2);
  });
});
