import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createNodeExecutionAdapter } from "../src/exec/node-execution-adapter.js";
import { createWindowsLowIntegritySandbox } from "../src/sandbox/windows-sandbox.js";
import { createSandboxWorkspace } from "../src/sandbox/sandbox-workspace.js";

/**
 * OS 沙箱接线的**端到端**用例（PRD-Quin-Work.md FR-6.2 / FR-6.8）。
 *
 * 这是整条链路上唯一的"用户视角"证明：请求里要求沙箱 → 执行适配器起受限进程 → 命令在**沙箱副本**里
 * 能改文件 → 副本**外**一个字节都写不了。前面那些模块（受限令牌、整树终止、环境块、命令行拼装、
 * 输出落盘、工作副本）都各有单元/真机用例，但只有这条能证明它们**串起来**是对的。
 *
 * 两条 fail-closed 分支同样要钉：cwd 越界、以及没配沙箱根——两者都必须变成 `sandbox_violation`，
 * **而不是**悄悄退回非沙箱执行（那是"用户以为隔离了、其实没有"）。
 */

const sandbox = createWindowsLowIntegritySandbox();
const runnable = process.platform === "win32" && sandbox.available;

const comspec = (): string => process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";

interface Fixture {
  readonly copy: string;
  readonly outside: string;
  readonly outputRoot: string;
  readonly workspace: string;
}

/** 造一个"工作区 + 沙箱副本 + 副本外目录"的三件套。 */
function makeFixture(): Fixture {
  const workspace = mkdtempSync(join(tmpdir(), "quin-e2e-ws-"));
  writeFileSync(join(workspace, "README.md"), "existing\n", "utf8");
  mkdirSync(join(workspace, "src"));
  writeFileSync(join(workspace, "src", "index.ts"), "export const v = 1;\n", "utf8");
  const copy = mkdtempSync(join(tmpdir(), "quin-e2e-copy-"));
  // 副本必须**递归**打低标签，否则副本里的既有文件沙箱改不了（逃逸用例 20 的结论）。
  const created = createSandboxWorkspace({
    labelLow: (path) => sandbox.labelDirectoryLow(path),
    source: workspace,
    target: copy,
  });
  assert.deepEqual(created.labelFailures, []);
  return {
    copy,
    outside: mkdtempSync(join(tmpdir(), "quin-e2e-out-")),
    outputRoot: mkdtempSync(join(tmpdir(), "quin-e2e-exec-")),
    workspace,
  };
}

function cleanup(fixture: Fixture): void {
  for (const dir of [fixture.workspace, fixture.copy, fixture.outside, fixture.outputRoot]) {
    try {
      rmSync(dir, { force: true, recursive: true });
    } catch {
      // 低标签目录的句柄可能还没释放；它在系统临时目录里，不影响判定。
    }
  }
}

test(
  "端到端：请求要求沙箱 → 命令在副本里能改既有文件，副本外写不了",
  { timeout: 120_000 },
  async () => {
    if (!runnable) return;
    const fixture = makeFixture();
    const adapter = createNodeExecutionAdapter({
      outputRootDir: fixture.outputRoot,
      sandboxRoot: fixture.copy,
    });
    try {
      // ① 副本内：改既有文件 + 新建文件（这正是"只给目录打标签"做不到的事）。
      const inside = await adapter.run({
        command: {
          mode: "shell",
          command: `"${comspec()}" /c echo edited > "src\\index.ts" && echo fresh > "new.txt"`,
        },
        cwd: fixture.copy,
        sandbox: { enabled: true },
        timeoutMs: 60_000,
      });
      assert.equal(inside.status, "completed", `沙箱内执行应当成功：${JSON.stringify(inside.error ?? {})}`);
      assert.match(readFileSync(join(fixture.copy, "src", "index.ts"), "utf8"), /edited/u);
      assert.equal(existsSync(join(fixture.copy, "new.txt")), true);

      // ② 副本外：必须写不了（写文件、删文件都不行）。
      const target = join(fixture.outside, "escaped.txt");
      const victim = join(fixture.outside, "victim.txt");
      writeFileSync(victim, "keep me\n", "utf8");
      const outside = await adapter.run({
        command: {
          mode: "shell",
          command: `"${comspec()}" /c echo escaped > "${target}"`,
        },
        cwd: fixture.copy,
        sandbox: { enabled: true },
        timeoutMs: 60_000,
      });
      assert.equal(existsSync(target), false, "沙箱外的写必须失败");
      assert.notEqual(outside.status, "completed", "命令本身也应当报失败");

      const deleteOutside = await adapter.run({
        command: { mode: "shell", command: `del /f /q "${victim}"` },
        cwd: fixture.copy,
        sandbox: { enabled: true },
        timeoutMs: 60_000,
      });
      assert.equal(existsSync(victim), true, "沙箱外的删除必须失败");
      assert.equal(readFileSync(victim, "utf8"), "keep me\n");
      assert.ok(deleteOutside.status !== undefined);

      // ③ 用户真实工作区**没有被降级**：沙箱进程同样写不了它。
      const workspaceTarget = join(fixture.workspace, "README.md");
      const workspaceWrite = await adapter.run({
        command: { mode: "shell", command: `echo bad > "${workspaceTarget}"` },
        cwd: fixture.copy,
        sandbox: { enabled: true },
        timeoutMs: 60_000,
      });
      assert.notEqual(workspaceWrite.status, "completed");
      assert.equal(readFileSync(workspaceTarget, "utf8"), "existing\n", "真实工作区不该被顺手降级");
    } finally {
      await adapter.close?.();
      cleanup(fixture);
    }
  },
);

test(
  "端到端：cwd 不在沙箱根内 → sandbox_violation（绝不退回非沙箱执行）",
  { timeout: 60_000 },
  async () => {
    if (!runnable) return;
    const fixture = makeFixture();
    const adapter = createNodeExecutionAdapter({
      outputRootDir: fixture.outputRoot,
      sandboxRoot: fixture.copy,
    });
    try {
      const target = join(fixture.outside, "must-not-exist.txt");
      const result = await adapter.run({
        // 故意把 cwd 放在沙箱根之外：如果适配器"退让"成非沙箱执行，这个文件就会被创建。
        command: { mode: "shell", command: `echo escaped > "${target}"` },
        cwd: fixture.outside,
        sandbox: { enabled: true },
        timeoutMs: 30_000,
      });
      assert.equal(result.status, "spawn_error");
      assert.equal(result.error?.type, "sandbox_violation");
      assert.match(result.error?.message ?? "", /cwd 不在沙箱根内/u);
      assert.equal(existsSync(target), false, "被拒的执行不该产生任何副作用");
    } finally {
      await adapter.close?.();
      cleanup(fixture);
    }
  },
);

// 注意：这里**故意没有**"没配沙箱根而请求要沙箱 → 拒绝"这条用例。
// 那条语义是错的：Bash 工具对每次普通调用都设 `request.sandbox.enabled = true`（含义是"未显式禁用"），
// 按它拒绝会让所有 Bash 命令在没有沙箱根的部署里失效（本机实测到这条回归）。
// 正确的判据是"宿主有没有给沙箱根"——见 `spawnForRequest` 的注释与下面的回归用例。

test(
  "端到端：dangerouslyDisableSandbox 是显式豁免（此时按原路执行，副本外可写）",
  { timeout: 60_000 },
  async () => {
    if (!runnable) return;
    const fixture = makeFixture();
    const adapter = createNodeExecutionAdapter({
      outputRootDir: fixture.outputRoot,
      sandboxRoot: fixture.copy,
    });
    try {
      const target = join(fixture.outside, "escape-hatch.txt");
      const result = await adapter.run({
        command: { mode: "shell", command: `echo allowed > "${target}"` },
        cwd: fixture.copy,
        sandbox: { dangerouslyDisableSandbox: true, enabled: true },
        timeoutMs: 30_000,
      });
      assert.equal(result.status, "completed", "显式豁免应当按非沙箱路径执行");
      assert.equal(existsSync(target), true);
    } finally {
      await adapter.close?.();
      cleanup(fixture);
    }
  },
);

test(
  "回归：普通 Bash 请求（没配 sandboxRoot）必须照旧执行——`request.sandbox.enabled` 只是「未显式禁用」",
  { timeout: 60_000 },
  async () => {
    // 这条是给一次真实回归留的护栏：Bash 工具对**每次**普通调用都设 `sandbox: { enabled: true }`
    // （含义是"没有 dangerouslyDisableSandbox"）。如果适配器把它直接当成"要 OS 沙箱"，
    // 那么在没有配置沙箱根的部署里，**所有 Bash 命令都会被拒**。修之前本机就是这个状态。
    const fixture = makeFixture();
    const adapter = createNodeExecutionAdapter({ outputRootDir: fixture.outputRoot });
    try {
      const result = await adapter.run({
        command: { mode: "shell", command: "echo normal-bash-still-works" },
        cwd: fixture.copy,
        // 与 Bash 工具实际发出的形状一致。
        sandbox: { enabled: true, dangerouslyDisableSandbox: undefined },
        timeoutMs: 30_000,
      });
      assert.equal(result.status, "completed", `普通请求不该被沙箱拒绝：${result.error?.message ?? ""}`);
      assert.match(result.stdout?.text ?? "", /normal-bash-still-works/u);
    } finally {
      await adapter.close?.();
      cleanup(fixture);
    }
  },
);
