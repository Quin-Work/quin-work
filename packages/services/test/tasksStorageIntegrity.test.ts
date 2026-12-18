/**
 * 启动期任务库完整性：先读 WAL 证据再开库，只允许「缺失的二级索引条目」这一种可重建损坏。
 * 这些规则决定了「SQLite 自己恢复出来半个库」会不会被当成健康库继续写。
 */

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getTasksIndexDatabasePath, setDataBaseDir } from "#src/paths.js";
import {
  prepareTasksIndexStorage,
  verifyTasksIndexStorageIntegrity,
} from "#src/session/tasksDatabase/startup.js";
import {
  checkTasksIndexIntegrity,
  hasTasksIndexWalFrames,
  isNativeTasksStorageCorruption,
} from "#src/project-storage/startup-integrity.js";

const WAL_HEADER_BYTES = 32;
const WAL_FRAME_HEADER_BYTES = 24;
const PAGE_SIZE = 4096;

let tempDir: string;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "quin-tasks-integrity-"));
  setDataBaseDir(tempDir);
});

afterEach(async () => {
  setDataBaseDir(null);
  // Windows 需要等待 SQLite 释放文件句柄，避免临时目录清理出现 EPERM。
  await new Promise((resolve) => setTimeout(resolve, 50));
  rmSync(tempDir, { recursive: true, force: true });
});

function walHeader(pageSize: number): Buffer {
  const header = Buffer.alloc(WAL_HEADER_BYTES);
  header.writeUInt32BE(pageSize, 8);
  return header;
}

function mainDatabaseFile(name = "tasks-index.sqlite"): string {
  const path = join(tempDir, name);
  writeFileSync(path, Buffer.alloc(PAGE_SIZE));
  return path;
}

describe("hasTasksIndexWalFrames", () => {
  it("没有 WAL 时返回 false", async () => {
    expect(await hasTasksIndexWalFrames(mainDatabaseFile())).toBe(false);
  });

  it("只有 WAL 头部时返回 false", async () => {
    const path = mainDatabaseFile();
    writeFileSync(`${path}-wal`, walHeader(PAGE_SIZE));
    expect(await hasTasksIndexWalFrames(path)).toBe(false);
  });

  it("WAL 里有一整帧时返回 true", async () => {
    const path = mainDatabaseFile();
    writeFileSync(
      `${path}-wal`,
      Buffer.concat([
        walHeader(PAGE_SIZE),
        Buffer.alloc(WAL_FRAME_HEADER_BYTES + PAGE_SIZE),
      ]),
    );
    expect(await hasTasksIndexWalFrames(path)).toBe(true);
  });

  it("WAL 头部页大小非法且后面还有数据时按「有帧」处理", async () => {
    const path = mainDatabaseFile();
    writeFileSync(
      `${path}-wal`,
      Buffer.concat([walHeader(12345), Buffer.alloc(WAL_FRAME_HEADER_BYTES + PAGE_SIZE)]),
    );
    expect(await hasTasksIndexWalFrames(path)).toBe(true);
  });

  it("只有 WAL 没有主库时上抛 open_failed，不能把侧车接到新库", async () => {
    const path = join(tempDir, "orphan.sqlite");
    writeFileSync(`${path}-wal`, Buffer.concat([walHeader(PAGE_SIZE), Buffer.alloc(64)]));
    await expect(hasTasksIndexWalFrames(path)).rejects.toMatchObject({ kind: "open_failed" });
  });

  it("WAL 存在但主库是空文件时按损坏处理", async () => {
    const path = join(tempDir, "empty-main.sqlite");
    writeFileSync(path, Buffer.alloc(0));
    writeFileSync(`${path}-wal`, Buffer.concat([walHeader(PAGE_SIZE), Buffer.alloc(64)]));
    await expect(hasTasksIndexWalFrames(path)).rejects.toMatchObject({ kind: "corrupt" });
  });
});

describe("isNativeTasksStorageCorruption", () => {
  it("识别 SQLITE_CORRUPT(11) 与 SQLITE_NOTADB(26)", () => {
    expect(isNativeTasksStorageCorruption({ errcode: 11 })).toBe(true);
    expect(isNativeTasksStorageCorruption({ errcode: 0x0b | 0x100 })).toBe(true);
    expect(isNativeTasksStorageCorruption({ errcode: 26 })).toBe(true);
  });

  it("沿 cause 链识别嵌套错误", () => {
    expect(
      isNativeTasksStorageCorruption(new Error("outer", { cause: { errcode: 11 } })),
    ).toBe(true);
  });

  it("其他错误码与非法输入不算损坏", () => {
    expect(isNativeTasksStorageCorruption({ errcode: 5 })).toBe(false);
    expect(isNativeTasksStorageCorruption(new Error("boom"))).toBe(false);
    expect(isNativeTasksStorageCorruption(null)).toBe(false);
    expect(isNativeTasksStorageCorruption("corrupt")).toBe(false);
  });
});

describe("verifyTasksIndexStorageIntegrity", () => {
  it("健康任务库不需要重建", async () => {
    await prepareTasksIndexStorage(getTasksIndexDatabasePath(), () => undefined);
    const phases: string[] = [];
    const repaired = await verifyTasksIndexStorageIntegrity(getTasksIndexDatabasePath(), (phase) =>
      phases.push(phase),
    );
    expect(repaired).toBe(false);
    // 校验会先发布 checking，再由调用方继续后续阶段。
    expect(phases[0]).toBe("checking");
  });

  it("零页库不能当作可校验的任务库（由 checkTasksIndexIntegrity 把关）", () => {
    const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import(
      "node:sqlite"
    );
    const db = new DatabaseSync(":memory:");
    try {
      expect(() => checkTasksIndexIntegrity(db)).toThrow(/cannot verify an empty database/);
    } finally {
      db.close();
    }
  });

  it("空文件是尚未初始化的新库：开写事务后 SQLite 自己补出首页并校验通过", async () => {
    // 真正的「侧车有帧但主库是空文件」会被 hasTasksIndexWalFrames 判成 corrupt（上一组用例），
    // 这里只锁定「开库校验本身不会把新库当坏库」这一条，避免首次启动被误判。
    const path = join(tempDir, "placeholder.sqlite");
    writeFileSync(path, Buffer.alloc(0));
    await expect(verifyTasksIndexStorageIntegrity(path, () => undefined)).resolves.toBe(false);
  });

  it("主库不存在时不上抛静默新建空库", async () => {
    await expect(
      verifyTasksIndexStorageIntegrity(join(tempDir, "missing.sqlite"), () => undefined),
    ).rejects.toThrow();
  });
});
