import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { spawnSandboxChildProcess } from "../src/sandbox/sandbox-child-process.js";
import { createWindowsSandboxSpawner } from "../src/sandbox/windows-sandbox-process.js";

/**
 * 沙箱进程的 `ChildProcess` 形状适配（PRD-Quin-Work.md FR-6.2 的接线前置件）。
 *
 * 存在的理由：工具执行适配器是照着 `child_process.ChildProcess` 写的（`pid`/`stdout`/`stderr`/
 * `kill()` + `once("exit"|"error"|"close")`）。要对齐的语义有三条最容易错：
 *   ① **`exit` 先于 `close`**（上层常等 close 再读完整输出）；
 *   ② **创建阶段失败同步抛出**（"命令根本没跑起来"要吵，不能伪装成异步 error）；
 *   ③ **`kill()` 幂等**，返回值表示"请求是否被接受"。
 */

const spawner = createWindowsSandboxSpawner();
const runnable = process.platform === "win32" && spawner.available;
const comspec = (): string => process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";

function collect(stream: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

const CASE_TIMEOUT_MS = 30_000;

test("事件顺序：exit 先于 close，且 close 之后输出已完整", { timeout: CASE_TIMEOUT_MS }, async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-facade-"));
  try {
    const child = spawnSandboxChildProcess(spawner, {
      commandLine: `"${comspec()}" /c echo facade-output`,
      cwd,
    });
    const order: string[] = [];
    const stdoutPromise = collect(child.stdout);
    await new Promise<void>((resolve) => {
      child.once("exit", (code: number | null) => {
        order.push(`exit:${code}`);
      });
      child.once("close", () => {
        order.push("close");
        resolve();
      });
    });

    assert.deepEqual(order, ["exit:0", "close"], "Node 的语义是 exit 先于 close");
    assert.equal(child.exitCode, 0, "close 之后 exitCode 必须已就绪");
    assert.match(await stdoutPromise, /facade-output/u, "close 之后输出必须已经完整");
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});

test("kill()：返回 true 表示请求被接受，进程随即结束；重复 kill 返回 false", { timeout: CASE_TIMEOUT_MS }, async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-facade-kill-"));
  try {
    const child = spawnSandboxChildProcess(spawner, {
      commandLine: `"${comspec()}" /c ping -n 30 -w 903 127.0.0.1 >nul`,
      cwd,
      pollIntervalMs: 20,
    });
    const exitPromise = new Promise<number | null>((resolve) => child.once("exit", resolve));
    assert.equal(child.kill(), true);
    assert.equal(child.kill(), false, "重复 kill 不该再返回 true（请求已被接受过）");
    assert.equal(child.killed, true);
    assert.notEqual(await exitPromise, 0, "被终止的进程退出码应当非零");
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});

test("创建阶段失败同步抛出（不是发 error 事件伪装成异步失败）", () => {
  const unavailable = {
    available: false,
    spawn: () => {
      throw new Error("沙箱后端不可用");
    },
    unavailableReason: "沙箱后端不可用",
  };
  assert.throws(
    () => spawnSandboxChildProcess(unavailable, { commandLine: "x", cwd: "." }),
    /沙箱后端不可用/u,
  );
});

test("exitCode 在结束前是 null（与 Node 一致）", { timeout: CASE_TIMEOUT_MS }, async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-facade-pending-"));
  try {
    const child = spawnSandboxChildProcess(spawner, {
      commandLine: `"${comspec()}" /c ping -n 2 -w 500 127.0.0.1 >nul`,
      cwd,
      pollIntervalMs: 20,
    });
    assert.equal(child.exitCode, null, "还没结束就该是 null");
    await new Promise<void>((resolve) => child.once("close", () => resolve()));
    assert.notEqual(child.exitCode, null);
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});

test("close 不依赖调用方读流（不读 stderr 也必须发 close）", { timeout: CASE_TIMEOUT_MS }, async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-facade-noread-"));
  try {
    const child = spawnSandboxChildProcess(spawner, {
      commandLine: `"${comspec()}" /c echo only-stdout`,
      cwd,
      pollIntervalMs: 20,
    });
    // **故意**不碰 stderr：第一版实现会因此永远不发 close，上层等它收尾就挂死。
    const closed = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), 10_000);
      child.once("close", () => {
        clearTimeout(timer);
        resolve(true);
      });
    });
    assert.equal(closed, true, "不读 stderr 时 close 也必须发出来");
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});

test("文件输出：close 之后文件内容完整（工具适配器就是等 close 再读文件）", { timeout: CASE_TIMEOUT_MS }, async () => {
  if (!runnable) return;
  const { readFileSync } = await import("node:fs");
  const cwd = mkdtempSync(join(tmpdir(), "quin-facade-file-"));
  const outPath = join(cwd, "merged.txt");
  try {
    const child = spawnSandboxChildProcess(spawner, {
      commandLine: `"${comspec()}" /c echo facade-file-ok`,
      cwd,
      output: { mergedPath: outPath },
      pollIntervalMs: 20,
    });
    assert.equal(child.stdout, null, "重定向到文件时没有可读流");
    await new Promise<void>((resolve) => child.once("close", () => resolve()));
    assert.match(readFileSync(outPath, "utf8"), /facade-file-ok/u, "close 之后内容必须已经落盘");
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});
