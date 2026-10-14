import assert from "node:assert/strict";
import test from "node:test";
import {
  CUA_SANDBOX_RULE_NO_PROCESS,
  CUA_SANDBOX_RULE_READ_ONLY,
  resolveCuaSandboxRestriction,
} from "../src/cua-permission-broker/cuaSandboxPolicy.js";
import { createCuaAppGrantPolicy } from "../src/cua-permission-broker/windowsCuaHelperHostSupport.js";
import { DEFAULT_SANDBOX_PRESETS } from "@quin/shared";

/**
 * Computer Use 与沙箱档位联动（PRD FR-7.11）。
 *
 * 这一层的价值全在"谁说了算"：档位是**会话级硬边界**（FR-6.6：用户只能收紧不能放松），
 * 所以用例盯的是——只读档下写动作被拒、**授权表不能把档位顶开**、**确认框也不弹**
 * （连问都不该问，用户答"始终允许"就等于把档位放松了）。
 */

const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本", processId: 42 };
const click = { id: "p", isReadOnly: false, method: "click", params: { x: 1, y: 2 }, targetApp: app };
const screenshot = { id: "s", isReadOnly: true, method: "screenshot", params: {} };
const launch = { id: "l", isReadOnly: false, method: "launch_app", params: {} };

test("档位判定：只读档拒写动作；只读动作照常；none/workspace-write 不额外限制", () => {
  assert.equal(resolveCuaSandboxRestriction({ presets: ["workspace-write"], request: click }), undefined);
  assert.equal(resolveCuaSandboxRestriction({ presets: ["network-deny"], request: click }), undefined);
  assert.equal(
    resolveCuaSandboxRestriction({ presets: ["read-only"], request: screenshot }),
    undefined,
    "看一眼不算动作",
  );

  const denied = resolveCuaSandboxRestriction({ presets: ["read-only", "network-deny"], request: click });
  assert.equal(denied?.allowed, false);
  assert.equal(denied?.ruleId, CUA_SANDBOX_RULE_READ_ONLY);
  assert.match(denied?.reason ?? "", /只读/u);
  assert.match(denied?.reason ?? "", /rule\.sandbox/u, "原因里要带规则号，便于按规则聚合");
});

test("strict 的禁进程：启动新应用单独一条规则（原因比「只读」说得更准）", () => {
  const restricted = resolveCuaSandboxRestriction({ presets: ["strict"], request: launch });
  assert.equal(restricted?.ruleId, CUA_SANDBOX_RULE_NO_PROCESS);
  assert.match(restricted?.reason ?? "", /禁进程/u);
});

test("授权表顶不开档位：read-only 下即使该应用已被授权、也**不弹确认框**", async () => {
  let prompts = 0;
  const policy = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [{ exePath: app.exePath }],
    readSandboxPresets: async () => ["read-only"],
    confirmUngranted: async () => {
      prompts += 1;
      return { allowed: true, rememberAlways: true };
    },
  });

  const decision = await policy(click);
  assert.equal(decision.allowed, false);
  assert.equal(decision.ruleId, CUA_SANDBOX_RULE_READ_ONLY);
  assert.equal(prompts, 0, "档位已拒绝时不该再问用户——问了就等于把档位交给他放松");
});

test("默认档位（workspace-write + network-deny）行为不变：授权命中就放行", async () => {
  const policy = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [{ exePath: app.exePath }],
    readSandboxPresets: async () => DEFAULT_SANDBOX_PRESETS,
  });
  assert.deepEqual(await policy(click), { allowed: true });
});

test("不注入档位读取端口 = 没有档位约束（纯 CLI 装配与以前一致）", async () => {
  const policy = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [{ exePath: app.exePath }],
  });
  assert.deepEqual(await policy(click), { allowed: true });
});
