import assert from "node:assert/strict";
import test from "node:test";
import {
  enforcedSandboxAxesOf,
  evaluateSandboxAdmission,
  probeSandboxCapabilities,
} from "../src/tools/index.js";

/**
 * 沙箱后端能力探测（PRD-Quin-Work.md FR-6.1）。
 *
 * 探测结果决定"判定层敢不敢拒绝"，所以这里钉的是**如实**两字：
 *   ① 今天没有任何 OS 级强制：网络轴在三个平台都是 `none`；
 *   ② Windows 的进程轴只有在 koffi 真的可加载时才算 `job-object`，否则 `none`；
 *   ③ **Job Object 不算"拦得住进程轴"**——它管的是清理，不是"不许起进程"。
 *      把清理能力说成限制能力，是这一层最容易犯的错，也是最危险的一种"安全声明"。
 */

test("三个平台都没有 OS 级文件系统限制：只有工具级门禁", () => {
  for (const platform of ["win32", "darwin", "linux"]) {
    const caps = probeSandboxCapabilities({ platform });
    assert.equal(caps.filesystem.mechanism, "tool-gate");
    assert.match(caps.filesystem.note, /未实现|尚未实现/);
  }
});

test("网络轴在三个平台都是 none：今天没有任何按进程禁网手段", () => {
  for (const platform of ["win32", "darwin", "linux"]) {
    const caps = probeSandboxCapabilities({ platform });
    assert.equal(caps.network.mechanism, "none");
    assert.match(caps.network.note, /防火墙|未实现/);
  }
});

test("Windows 进程轴：koffi 可加载才有 Job Object，否则连它也没有", () => {
  const withKoffi = probeSandboxCapabilities({ koffiAvailable: true, platform: "win32" });
  assert.equal(withKoffi.process.mechanism, "job-object");
  const without = probeSandboxCapabilities({ koffiAvailable: false, platform: "win32" });
  assert.equal(without.process.mechanism, "none");
  assert.match(without.process.note, /koffi/);
});

test("Job Object 不算拦得住进程轴：process=deny 仍标未强制", () => {
  const caps = probeSandboxCapabilities({ koffiAvailable: true, platform: "win32" });
  const axes = enforcedSandboxAxesOf(caps);
  assert.deepEqual([...axes], ["filesystem"]);
  assert.ok(!axes.includes("process"));

  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "system" },
    enforcedAxes: axes,
    profile: { filesystem: "workspace-write", network: "deny", process: "deny" },
  });
  assert.equal(admission.allowed, true);
  assert.deepEqual([...admission.unenforced].sort(), ["network", "process"]);
});

test("未支持的平台一律 none：不在陌生平台上声称任何保护", () => {
  const caps = probeSandboxCapabilities({ platform: "aix" });
  assert.equal(caps.filesystem.mechanism, "none");
  assert.equal(caps.network.mechanism, "none");
  assert.equal(caps.process.mechanism, "none");
  assert.deepEqual([...enforcedSandboxAxesOf(caps)], []);
});

test("判定入口接受注入的轴集合：换个后端就换结论，逻辑不动", () => {
  // 假想一个"三轴都能强制"的后端：同样的档位与需求，这次要拒绝。
  const strictBackend = ["filesystem", "network", "process"] as const;
  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "system" },
    enforcedAxes: strictBackend,
    profile: { filesystem: "read-only", network: "deny", process: "deny" },
  });
  assert.equal(admission.allowed, false);
  assert.equal(admission.reason, "filesystem-read-only");
  assert.deepEqual(admission.unenforced, []);
});
