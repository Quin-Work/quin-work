// cli-session-data-files 的 Node 实现：路径边界、清单、按保留清单删除。
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createNodeSessionDataFiles } from "../src/storage/session-data-files/index.js";
import type { SessionDataFilesPort } from "../src/storage/session-data-files/contract.js";

const SESSION = "sess_alpha";

describe("session-data-files（Node 实现）", () => {
  let root: string;
  let files: SessionDataFilesPort;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "quin-session-data-files-"));
    files = createNodeSessionDataFiles({
      cliStorageRoot: root,
      memoryRoot: ({ workspacePath }) =>
        join(root, "memories", "projects", `${workspacePath.replaceAll("/", "-")}-hash`, "memory"),
    });
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  async function seedSession() {
    await mkdir(join(root, "artifacts", SESSION), { recursive: true });
    await writeFile(join(root, "artifacts", SESSION, "report-7.txt"), "12345");
    await mkdir(join(root, "sessions", SESSION), { recursive: true });
    await writeFile(join(root, "sessions", SESSION, "transcript.json"), "1234567890");
    await mkdir(join(root, "debug"), { recursive: true });
    await writeFile(join(root, "debug", `model-io-${SESSION}.jsonl`), "123");
  }

  it("列出该会话的 artifact 与 record 文件，按路径排序", async () => {
    await seedSession();
    const manifest = await files.listSessionFiles!(SESSION);
    expect(manifest.map((file) => [file.kind, file.name, file.bytes])).toEqual([
      ["artifact", "report-7.txt", 5],
      ["record", `model-io-${SESSION}.jsonl`, 3],
      ["record", "transcript.json", 10],
    ]);
    expect(await files.measureSession(SESSION)).toBe(18);
  });

  it("没有保留清单时整棵删掉，返回删除前的字节数", async () => {
    await seedSession();
    expect(await files.removeSession(SESSION)).toBe(18);
    expect(await files.listSessionFiles!(SESSION)).toEqual([]);
    // 重复删除幂等。
    expect(await files.removeSession(SESSION)).toBe(0);
  });

  it("带保留清单时只留命中的附件，正文与执行日志照删", async () => {
    await seedSession();
    const removed = await files.removeSession(SESSION, ["report-7"]);
    expect(removed).toBe(13);
    const left = await files.listSessionFiles!(SESSION);
    expect(left.map((file) => file.name)).toEqual(["report-7.txt"]);
  });

  it("拒绝把非法会话 ID 拼进路径", async () => {
    await expect(files.listSessionFiles!("../escape")).rejects.toThrow(
      /session-data\.invalid-session-id/,
    );
    await expect(files.measureSession("a/b")).rejects.toThrow(
      /session-data\.invalid-session-id/,
    );
  });

  it("记忆目录必须落在 memories/projects 下", async () => {
    await expect(files.measureMemory({ workspacePath: "/outside" })).resolves.toBe(0);
    // memoryRoot 解析到别处时必须拒绝，而不是照删。
    const looseFiles = createNodeSessionDataFiles({
      cliStorageRoot: root,
      memoryRoot: () => join(root, "elsewhere", "memory"),
    });
    await expect(looseFiles.removeMemory({ workspacePath: "/w" })).rejects.toThrow(
      /session-data\.memory-outside-storage/,
    );
  });
});
