import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { spawnSandboxChildProcess } from "../src/sandbox/sandbox-child-process.js";
import { createWindowsSandboxSpawner } from "../src/sandbox/windows-sandbox-process.js";
import { buildWindowsCommandLine } from "../src/sandbox/windows-command-line.js";

/**
 * Windows 命令行拼装（PRD-Quin-Work.md FR-6.2 接线的关键一环）。
 *
 * 为什么用**差分测试**：引号规则对不对，自己写一组期望值只是在验证自己的理解。
 * 真正的参照物是 Node 自己——`child_process.spawn(file, args)` 在 Windows 上由 libuv 拼命令行。
 * 于是做法是：同一个 argv 走两条路，子进程打印 `JSON.stringify(process.argv.slice(1))`，
 * **两份输出必须逐字节相同**。argv 里带上空格、引号、结尾反斜杠、中文、空串等"引号杀手"。
 */

const spawner = createWindowsSandboxSpawner();
const runnable = process.platform === "win32" && spawner.available;

/** 让子进程把自己的 argv 打成 JSON（这是比字符串更可靠的比较对象）。 */
const PRINT_ARGV = 'process.stdout.write(JSON.stringify(process.argv.slice(1)))';

function collect(stream: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

/** 经 Node 自身（libuv 拼命令行）跑一次，拿到子进程看到的 argv。 */
async function argvViaNode(args: readonly string[], cwd: string): Promise<string> {
  return await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["-e", PRINT_ARGV, ...args], { cwd });
    let out = "";
    child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString("utf8")));
    child.once("error", reject);
    child.once("close", () => resolve(out));
  });
}

/** 经本模块拼出的命令行 + 沙箱 spawner 跑一次，拿到同样的东西。 */
async function argvViaSandbox(args: readonly string[], cwd: string): Promise<string> {
  const child = spawnSandboxChildProcess(spawner, {
    commandLine: buildWindowsCommandLine(process.execPath, ["-e", PRINT_ARGV, ...args]),
    cwd,
    pollIntervalMs: 20,
    timeoutMs: 30_000,
  });
  const [stdout] = await Promise.all([collect(child.stdout), new Promise((r) => child.once("close", r))]);
  return stdout;
}

/** 引号杀手：空格、制表符、双引号、结尾反斜杠、反斜杠+引号、中文、空串、单引号。 */
const TRICKY_ARGUMENTS: readonly (readonly string[])[] = [
  [],
  ["plain"],
  ["with space"],
  ["tab\there"],
  ['double"quote'],
  ["trailing\\"],
  ["trailing\\\\"],
  ['quote"then\\'],
  ["\\\"escaped\\\""],
  ["中文参数 带空格"],
  [""],
  ["a", "b c", "d"],
  ["--flag=value with = and spaces"],
  ["C:\\Program Files\\thing\\"],
  ['say "hi" \\ please\\'],
];

test("差分：每个棘手 argv 在沙箱路径下看到的参数与 Node 自身完全一致", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-cmdline-"));
  try {
    for (const args of TRICKY_ARGUMENTS) {
      const expected = await argvViaNode(args, cwd);
      const actual = await argvViaSandbox(args, cwd);
      assert.equal(
        actual,
        expected,
        `argv 不一致：${JSON.stringify(args)}\n  Node:    ${expected}\n  沙箱路径: ${actual}`,
      );
    }
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});

test("拼装规则：只在必要时加引号（可读性，便于排障时人肉核对）", () => {
  assert.equal(buildWindowsCommandLine("cmd.exe", ["/c", "echo", "hi"]), "cmd.exe /c echo hi");
  assert.equal(buildWindowsCommandLine("C:\\a b\\x.exe", ["plain"]), '"C:\\a b\\x.exe" plain');
  assert.equal(buildWindowsCommandLine("x", ["a b"]), 'x "a b"');
  // 结尾反斜杠要加倍，否则会转义收尾引号。
  assert.equal(buildWindowsCommandLine("x", ["a\\"]), "x a\\");
  assert.equal(buildWindowsCommandLine("x", ["a b\\"]), 'x "a b\\\\"');
  // 引号本身要转义。
  assert.equal(buildWindowsCommandLine("x", ['a"b']), 'x "a\\"b"');
});
