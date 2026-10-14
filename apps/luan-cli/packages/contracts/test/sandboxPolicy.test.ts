import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_SANDBOX_PROFILE,
  SANDBOX_PROFILE_PRESETS,
  deriveSandboxDemand,
  evaluateSandboxAdmission,
  isSandboxAxisEnforced,
  tightenProfile,
} from "../src/tools/sandbox-policy.js";

/**
 * 沙箱档位模型（PRD-Luan-Work.md FR-6.5 / FR-6.6）。
 *
 * 四条要钉住的判断：
 *   ① 需求从**工具声明**推导（与权限系统同源），不是按入参猜；
 *   ② **只收紧不放松**：任何人（工作区、插件）都只能把档位调得更严；
 *   ③ 只对**今天真拦得住**的轴说不，拦不住的必须如实写进 `unenforced`；
 *   ④ 默认档位是 `workspace-write + network-deny`，不是 `strict`——收紧是用户的动作。
 */

test("默认档位是 workspace-write + network-deny（不是 strict）", () => {
  assert.deepEqual(DEFAULT_SANDBOX_PROFILE, {
    filesystem: "workspace-write",
    network: "deny",
    process: "allow",
  });
});

test("需求推导：只读工具不需要写，跑命令的工具既可能写外网也可能起进程", () => {
  assert.deepEqual(
    deriveSandboxDemand({ readOnly: true, sideEffectScope: "none" }),
    { filesystem: "none", network: false, process: false },
  );
  assert.deepEqual(
    deriveSandboxDemand({ sideEffectScope: "workspace" }),
    { filesystem: "workspace", network: false, process: false },
  );
  // system = 跑任意命令：可以写到工作区外、可以 curl、必然起进程。
  assert.deepEqual(
    deriveSandboxDemand({ sideEffectScope: "system" }),
    { filesystem: "anywhere", network: true, process: true },
  );
  // 网络档只声称需要网络，不声称需要写。
  assert.deepEqual(
    deriveSandboxDemand({ sideEffectScope: "network" }),
    { filesystem: "none", network: true, process: false },
  );
});

test("需求推导：未声明范围按最宽处理（未声明即不可信）", () => {
  assert.deepEqual(
    deriveSandboxDemand({}),
    { filesystem: "anywhere", network: true, process: true },
  );
});

test("需求推导：readOnly 优先于 destructive 之外的一切——它不因为声明只读就免掉网络", () => {
  // 只读 + network：仍然需要网络。只读 ≠ 不出网，这条错了会让 network-deny 形同虚设。
  assert.equal(
    deriveSandboxDemand({ readOnly: true, sideEffectScope: "network" }).network,
    true,
  );
});

test("只收紧不放松：逐轴取更严的一个", () => {
  assert.deepEqual(
    tightenProfile(SANDBOX_PROFILE_PRESETS["workspace-write"], SANDBOX_PROFILE_PRESETS.strict),
    { filesystem: "read-only", network: "deny", process: "deny" },
  );
  // 反向不成立：宽的那个不能把严的顶掉。
  assert.deepEqual(
    tightenProfile(SANDBOX_PROFILE_PRESETS.strict, SANDBOX_PROFILE_PRESETS.none),
    { filesystem: "read-only", network: "deny", process: "deny" },
  );
  // 逐轴独立：宽的文件系统 + 严的网络也要各自生效。
  assert.deepEqual(
    tightenProfile(SANDBOX_PROFILE_PRESETS.none, {
      filesystem: "unrestricted",
      network: "deny",
      process: "allow",
    }),
    { filesystem: "unrestricted", network: "deny", process: "allow" },
  );
});

test("只读档：声明会写工作区的工具被拒，理由指名文件系统轴", () => {
  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "workspace" },
    profile: SANDBOX_PROFILE_PRESETS["read-only"],
  });
  assert.equal(admission.allowed, false);
  assert.equal(admission.reason, "filesystem-read-only");
});

test("只读档：只读工具照常运行", () => {
  const admission = evaluateSandboxAdmission({
    capability: { readOnly: true, sideEffectScope: "none" },
    profile: SANDBOX_PROFILE_PRESETS["read-only"],
  });
  assert.equal(admission.allowed, true);
  assert.equal(admission.reason, undefined);
});

test("只读档：跑命令的工具被拒（它可能写到任何地方，无法在工具级证明只读）", () => {
  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "system" },
    profile: SANDBOX_PROFILE_PRESETS["read-only"],
  });
  assert.equal(admission.allowed, false);
});

test("默认档位下会写的工具照常运行：默认不等于收紧", () => {
  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "workspace" },
    profile: DEFAULT_SANDBOX_PROFILE,
  });
  assert.equal(admission.allowed, true);
});

test("今天拦不住的轴如实上报：network-deny 明确标成未强制", () => {
  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "system" },
    profile: DEFAULT_SANDBOX_PROFILE,
  });
  assert.equal(admission.allowed, true);
  assert.deepEqual(
    admission.unenforced,
    ["network"],
    "声明需要网络而档位是 deny，但今天没有 OS 级网络隔离——必须报出来",
  );
  assert.equal(isSandboxAxisEnforced("network"), false);
  assert.equal(isSandboxAxisEnforced("process"), false);
  assert.equal(isSandboxAxisEnforced("filesystem"), true);
});

test("不声称需要网络的工具不会被标成未强制（不给用户报无意义的警告）", () => {
  const admission = evaluateSandboxAdmission({
    capability: { sideEffectScope: "workspace" },
    profile: DEFAULT_SANDBOX_PROFILE,
  });
  assert.deepEqual(admission.unenforced, []);
});
