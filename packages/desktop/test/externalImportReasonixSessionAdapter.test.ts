import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  extractReasonixConversation,
  listReasonixSessionFiles,
  resolveReasonixGlobalWorkspaceRoot,
} from "../src/main/externalImport/reasonixSessionAdapter.js";

const dirs: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-reasonix-session-"));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("Reasonix 会话解析", () => {
  it("跳过 local_only / system / tool 与推理内容，保留 user/assistant", () => {
    const conv = extractReasonixConversation(
      [
        { role: "system", content: "sys" },
        { role: "user", content: "你好", createdAt: 1700000000000 },
        { role: "user", content: "本地注入", local_only: true, createdAt: 1700000000001 },
        { role: "assistant", content: "回复 A", reasoning_content: "思考过程", createdAt: 1700000000002 },
        { role: "tool", content: "tool output" },
        { role: "assistant", raw_content: "raw 回复", createdAt: 1700000000003 },
      ],
      { id: "rs-1", workspace_root: "D:\\work", created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-02T00:00:00Z" },
      "/any/rs-1.jsonl",
      1700000000000,
    );
    expect(conv.sessionId).toBe("rs-1");
    expect(conv.workspacePath).toBe("D:\\work");
    expect(conv.messages.map((m) => [m.role, m.content])).toEqual([
      ["user", "你好"],
      ["assistant", "回复 A\n\nraw 回复"],
    ]);
  });

  it("标题优先级 custom_title > topic_title > preview", () => {
    const base = { id: "s", created_at: "2024-01-01T00:00:00Z" };
    const entries = [{ role: "user", content: "hi" }];
    expect(extractReasonixConversation(entries, { ...base, custom_title: "自定义", topic_title: "主题", preview: "预览" }, "/x.jsonl", 1).title).toBe("自定义");
    expect(extractReasonixConversation(entries, { ...base, topic_title: "主题", preview: "预览" }, "/x.jsonl", 1).title).toBe("主题");
    expect(extractReasonixConversation(entries, { ...base, preview: "预览" }, "/x.jsonl", 1).title).toBe("预览");
  });

  it("meta.updated_at 晚于消息时更新时间保持 meta 值，不会被更早的消息倒退", () => {
    const metaUpdatedAt = Date.parse("2024-01-02T00:00:00Z");
    const conv = extractReasonixConversation(
      [
        { role: "user", content: "你好", createdAt: 1700000000000 },
        { role: "assistant", content: "回复", createdAt: 1700000001000 },
      ],
      { id: "rs-1", updated_at: "2024-01-02T00:00:00Z" },
      "/any/rs-1.jsonl",
      1700000000000,
    );
    expect(conv.updatedAt).toBe(metaUpdatedAt);
  });

  it("用户消息优先取 raw_content；meta 缺 workspace_root 时从 <workspace> 注入块解析工作目录", () => {
    const injected = `<workspace>
Current workspace: "C:\\\\Users\\\\Aut-Design\\\\Desktop\\\\snow-shot".
</workspace>

<available-skills>
噪音
</available-skills>`;
    const conv = extractReasonixConversation(
      [
        { role: "user", content: injected, raw_content: "帮我分析一下这个项目", createdAt: 1766389500920 },
        { role: "assistant", content: "这是分析结果", createdAt: 1766389501000 },
      ],
      { id: "snow", preview: "帮我分析一下这个项目" },
      "C:/reasonix/projects/c--users-aut-design-desktop-snow-shot/sessions/snow.jsonl",
      1,
    );
    expect(conv.workspacePath).toBe("C:\\Users\\Aut-Design\\Desktop\\snow-shot");
    expect(conv.messages.map((m) => [m.role, m.content])).toEqual([
      ["user", "帮我分析一下这个项目"],
      ["assistant", "这是分析结果"],
    ]);
  });

  it("用户消息没有 raw_content 时剥掉注入块，整条是注入则丢弃", () => {
    const conv = extractReasonixConversation(
      [
        { role: "user", content: "<system-reminder>系统注入</system-reminder>" },
        { role: "user", content: `真问题
<system-reminder>注入</system-reminder>` },
        { role: "assistant", content: "回复" },
      ],
      { id: "rs-2" },
      "/any/rs-2.jsonl",
      1,
    );
    expect(conv.messages.map((m) => [m.role, m.content])).toEqual([
      ["user", "真问题"],
      ["assistant", "回复"],
    ]);
  });

  it("排除 Reasonix Studio 的旧 schema 新格式会话（meta 无 scope/topic_id）与空壳会话", async () => {
    const state = await tempDir();
    await mkdir(join(state, "sessions"), { recursive: true });
    await mkdir(join(state, "projects", "studio-slug", "sessions"), { recursive: true });
    const userLine = JSON.stringify({ role: "user", content: "hi" }) + "\n";
    await writeFile(join(state, "sessions", "app.jsonl"), userLine);
    await writeFile(
      join(state, "sessions", "app.jsonl.meta"),
      JSON.stringify({ id: "app", scope: "global", topic_id: "t1", schema_version: 1 }),
    );
    // 空壳（0 行）桌面端会话不计数
    await writeFile(join(state, "sessions", "empty.jsonl"), "");
    await writeFile(
      join(state, "sessions", "empty.jsonl.meta"),
      JSON.stringify({ id: "empty", scope: "global", topic_id: "t2", schema_version: 1 }),
    );
    // Reasonix Studio 会话：schema_version 2 但没有 scope/topic_id。
    await writeFile(join(state, "projects", "studio-slug", "sessions", "studio.jsonl"), userLine);
    await writeFile(
      join(state, "projects", "studio-slug", "sessions", "studio.jsonl.meta"),
      JSON.stringify({ id: "studio", preview: "Studio 会话", schema_version: 2 }),
    );
    const files = await listReasonixSessionFiles(state);
    expect(files.map((p) => p.replace(/\\/g, "/").split("/").pop())).toEqual(["app.jsonl"]);
  });

  it("Global 会话的工作目录从 workspace-state-v1.json 的 global 工作区解析", async () => {
    const state = await tempDir();
    const globalRoot = join(state, "global-workspace");
    await mkdir(join(state, "desktop"), { recursive: true });
    await mkdir(globalRoot, { recursive: true });
    await writeFile(
      join(state, "desktop", "workspace-state-v1.json"),
      JSON.stringify({ workspaces: { global: { root: globalRoot, title: "Global" } } }),
    );
    expect(await resolveReasonixGlobalWorkspaceRoot(state)).toBe(globalRoot);
  });

  it("目录列举只收主 jsonl，排除 sidecar 与 subagent-*", async () => {
    const state = await tempDir();
    await mkdir(join(state, "sessions"), { recursive: true });
    await mkdir(join(state, "projects", "proj", "sessions"), { recursive: true });
    const userLine = JSON.stringify({ role: "user", content: "hi" }) + "\n";
    await writeFile(join(state, "sessions", "a.jsonl"), userLine);
    await writeFile(join(state, "sessions", "a.jsonl.meta"), "{}");
    await writeFile(join(state, "sessions", "a.events.jsonl"), "");
    await writeFile(join(state, "sessions", "a.wire.jsonl"), "");
    await writeFile(join(state, "sessions", "a.execution.jsonl"), "");
    await writeFile(join(state, "sessions", "subagent-x.jsonl"), userLine);
    await writeFile(join(state, "projects", "proj", "sessions", "b.jsonl"), userLine);
    const files = (await listReasonixSessionFiles(state)).map((p) => p.replace(/\\/g, "/"));
    expect(files.map((p) => p.split("/").pop()).sort()).toEqual(["a.jsonl", "b.jsonl"]);
  });
});
