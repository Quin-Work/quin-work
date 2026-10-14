import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWindowsLowIntegritySandbox } from "../src/sandbox/windows-sandbox.js";

/**
 * Windows 低完整性沙箱后端（PRD-Luan-Work.md FR-6.2）。
 *
 * 这是**真机用例**：只有 Windows + koffi 可用时才会真正跑；其它环境跳过（不静默当通过，
 * 而是明确返回）。它钉的是三件事——每一件都在本机实测过、也都是"看起来沙箱了"最容易漏的：
 *
 *   ① 低 IL 子进程**写不了工作区之外**（强制完整性控制真的生效）；
 *   ② 给目录打标签之后，它能**写工作区内**（否则沙箱把工具全废了）；
 *   ③ 它的 **stdout 能被捕获**（否则工具拿不到结果）。
 *
 * 用例自己造目录、自己清理；"没打标签时连工作区也写不了"保留为一个断言，因为那条是 ② 的**对照**：
 * 没有它，② 通过可能只是"文件本来就写得进去"。
 */

const sandbox = createWindowsLowIntegritySandbox();
const runnable = process.platform === "win32" && sandbox.available;

function writeCommand(path: string): string {
  const comspec = process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";
  return `"${comspec}" /c echo marker > "${path}"`;
}

test("后端可用性如实报告（不可用时给出原因，而不是假装能用）", () => {
  if (process.platform !== "win32") {
    assert.equal(sandbox.available, false);
    assert.ok(sandbox.unavailableReason);
    return;
  }
  // Windows 上本仓库声明了 koffi，所以这里期望可用；不可用时把原因打出来。
  assert.equal(sandbox.available, true, sandbox.unavailableReason ?? "");
});

test("低 IL 子进程：工作区外写不了、打了标签的工作区内能写", async () => {
  if (!runnable) return;
  const workspace = mkdtempSync(join(tmpdir(), "luan-sbx-ws-"));
  const outsideDir = mkdtempSync(join(tmpdir(), "luan-sbx-out-"));
  const insidePath = join(workspace, "inside.txt");
  const outsidePath = join(outsideDir, "outside.txt");
  try {
    // 对照组：**没打标签**时工作区也是中 IL，低 IL 进程同样写不了。
    const before = await sandbox.run({ commandLine: writeCommand(insidePath), cwd: workspace });
    assert.equal(existsSync(insidePath), false, "没打标签时不该写得进去（否则下面的用例证明不了什么）");

    assert.equal(sandbox.labelDirectoryLow(workspace), true, "给工作区打低完整性标签应当成功");

    const inside = await sandbox.run({ commandLine: writeCommand(insidePath), cwd: workspace });
    assert.equal(inside.exitCode, 0, `工作区内应当可写；stderr=${inside.stderr}`);
    assert.equal(existsSync(insidePath), true);

    const outside = await sandbox.run({ commandLine: writeCommand(outsidePath), cwd: workspace });
    assert.notEqual(outside.exitCode, 0, "工作区外必须被拒");
    assert.equal(existsSync(outsidePath), false, "工作区外一个字节都不该落盘");

    // 对照组也解释了一遍：打标签**只**放宽了那个目录，不是放宽了整台机器。
    assert.notEqual(before.exitCode, 0);
  } finally {
    rmSync(workspace, { force: true, recursive: true });
    rmSync(outsideDir, { force: true, recursive: true });
  }
});

test("低 IL 子进程：stdout 能被捕获（工具侧拿得到结果）", async () => {
  if (!runnable) return;
  const workspace = mkdtempSync(join(tmpdir(), "luan-sbx-out-"));
  try {
    assert.equal(sandbox.labelDirectoryLow(workspace), true);
    const comspec = process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";
    const result = await sandbox.run({
      commandLine: `"${comspec}" /c echo hello-from-sandbox`,
      cwd: workspace,
    });
    assert.equal(result.exitCode, 0);
    assert.match(result.stdout, /hello-from-sandbox/);
  } finally {
    rmSync(workspace, { force: true, recursive: true });
  }
});
