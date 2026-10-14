import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWindowsLowIntegritySandbox } from "@quin/adapters";
import { resolveSandboxSessionWorkspace } from "../src/app/sandbox-session-workspace.js";

/**
 * 会话级沙箱工作区（PRD-Quin-Work.md FR-6.2 / FR-6.8）。
 *
 * 这是把 `sandbox.osEnabled` 落到"会话在哪个目录里干活"的那一步，也是最容易出**静默错**的一步：
 * 如果只把命令塞进沙箱、文件工具仍看真实工作区，agent 会用 Read 看一份文件、用 Bash 改另一份。
 * 所以这里钉两件事：**开启时两者是同一个副本**、关闭时**行为零变化**。
 */

const sandbox = createWindowsLowIntegritySandbox();
const runnable = process.platform === "win32" && sandbox.available;
const comspec = (): string => process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";

function makeWorkspace(): string {
  const root = mkdtempSync(join(tmpdir(), "quin-sessws-"));
  writeFileSync(join(root, "README.md"), "existing\n", "utf8");
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "index.ts"), "export const v = 1;\n", "utf8");
  return root;
}

test("关闭（默认）：原样返回工作区，不造副本、不给沙箱根", () => {
  const workspace = makeWorkspace();
  const sandboxRootDir = mkdtempSync(join(tmpdir(), "quin-sessws-root-"));
  try {
    const resolved = resolveSandboxSessionWorkspace({
      backend: { available: false, labelDirectoryLow: () => false, unavailableReason: "不该被用到" },
      osEnabled: false,
      sandboxRootDir,
      workspacePath: workspace,
    });
    assert.deepEqual(resolved, { workspacePath: workspace });
    assert.equal(
      existsSync(sandboxRootDir) && readFileSync(join(workspace, "README.md"), "utf8") === "existing\n",
      true,
    );
  } finally {
    rmSync(workspace, { force: true, recursive: true });
    rmSync(sandboxRootDir, { force: true, recursive: true });
  }
});

test("开启但后端不可用：**拒绝**（不悄悄退回非沙箱执行）", () => {
  const workspace = makeWorkspace();
  try {
    assert.throws(
      () =>
        resolveSandboxSessionWorkspace({
          backend: {
            available: false,
            labelDirectoryLow: () => false,
            unavailableReason: "koffi 不可用（原生桥缺失）",
          },
          osEnabled: true,
          sandboxRootDir: mkdtempSync(join(tmpdir(), "quin-sessws-root2-")),
          workspacePath: workspace,
        }),
      /无法开启 OS 沙箱.*koffi 不可用/u,
    );
  } finally {
    rmSync(workspace, { force: true, recursive: true });
  }
});

test(
  "开启：会话工作目录与沙箱根是同一个副本，且副本内可写、原工作区不受影响",
  { timeout: 120_000 },
  async () => {
    if (!runnable) return;
    const workspace = makeWorkspace();
    const sandboxRootDir = mkdtempSync(join(tmpdir(), "quin-sessws-root3-"));
    try {
      const resolved = resolveSandboxSessionWorkspace({
        backend: sandbox,
        osEnabled: true,
        sandboxRootDir,
        workspacePath: workspace,
      });

      assert.notEqual(resolved.workspacePath, workspace, "会话目录应当是副本，不是原工作区");
      assert.equal(resolved.sandboxRoot, resolved.workspacePath, "文件工具与命令必须看同一棵树");
      assert.equal(existsSync(join(resolved.workspacePath, "README.md")), true, "副本应当先复制一份");

      // 真机：副本内既能改既有文件、也能新建；原工作区不被降级。
      const inside = await sandbox.run({
        commandLine: `"${comspec()}" /c echo edited > "src\\index.ts" && echo fresh > "new.txt"`,
        cwd: resolved.workspacePath,
        timeoutMs: 30_000,
      });
      assert.equal(inside.exitCode, 0, `副本内应当可写；stderr=${inside.stderr}`);
      assert.match(readFileSync(join(resolved.workspacePath, "src", "index.ts"), "utf8"), /edited/u);

      const sourceWrite = await sandbox.run({
        commandLine: `"${comspec()}" /c echo bad > "${join(workspace, "README.md")}"`,
        cwd: resolved.workspacePath,
        timeoutMs: 30_000,
      });
      assert.notEqual(sourceWrite.exitCode, 0, "原工作区不该被这次开启顺手降级");
      assert.equal(readFileSync(join(workspace, "README.md"), "utf8"), "existing\n");

      // 再解析一次：默认复用同一个副本（沙箱里的改动不能每次开会话就没了）。
      const again = resolveSandboxSessionWorkspace({
        backend: sandbox,
        osEnabled: true,
        sandboxRootDir,
        workspacePath: workspace,
      });
      assert.equal(again.workspacePath, resolved.workspacePath, "同一工作区应当复用同一个副本");
      assert.equal(existsSync(join(again.workspacePath, "new.txt")), true, "复用要保住沙箱里的改动");
    } finally {
      for (const dir of [workspace, sandboxRootDir]) {
        try {
          rmSync(dir, { force: true, recursive: true });
        } catch {
          // 低标签目录句柄可能还在；它在临时目录里。
        }
      }
    }
  },
);
