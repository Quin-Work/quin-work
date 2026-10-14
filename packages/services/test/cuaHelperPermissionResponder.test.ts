import assert from "node:assert/strict";
import test from "node:test";
import {
  buildHelperPermissionResponse,
  createCuaAppGrantPolicy,
  decideCuaAppGranted,
  defaultCuaHelperPermissionPolicy,
  parseHelperPermissionRequest,
} from "../src/cua-permission-broker/windowsCuaHelperHostSupport.js";

/**
 * 宿主侧的**权限应答**（PRD FR-7）：Helper 不自己判权限，这条回路断了它就只能在超时后一律拒绝
 * ——表现是"Computer Use 怎么点都不动"，而日志里只有一条 timeout。
 *
 * 这组用例盯解析、默认策略（写动作默认拒绝）与答复形状（拒绝**必须**带原因）。
 */

const request = (over: Record<string, unknown> = {}) => ({
  id: "perm-1",
  isReadOnly: false,
  method: "list_windows",
  params: {},
  protocol: "quin-cua-windows-dev/v1",
  type: "permission_request",
  ...over,
});

test("解析：字段提取；缺 id/method 当成坏消息；别的类型不归它管", () => {
  assert.deepEqual(parseHelperPermissionRequest(request({ params: { x: 1 } })), {
    id: "perm-1",
    isReadOnly: false,
    method: "list_windows",
    params: { x: 1 },
  });
  assert.equal(parseHelperPermissionRequest(request({ id: "" })), null);
  assert.equal(parseHelperPermissionRequest(request({ method: " " })), null);
  // ready / error 这些**必须**返回 "ignore"（不是 null）：上层靠它继续走 ready 分支，
  // 返回 null 会被当成坏消息把这一代判死——CUA 就永远起不来。
  for (const type of ["ready", "transport_ready", "error"]) {
    assert.equal(
      parseHelperPermissionRequest({ protocol: "quin-cua-windows-dev/v1", type }),
      "ignore",
      `${type} 不该被当成权限询问，也不该被当成坏消息`,
    );
  }
  assert.equal(parseHelperPermissionRequest(null), null);
  assert.equal(
    parseHelperPermissionRequest({ protocol: "别的协议", type: "permission_request" }),
    "ignore",
  );
});

test("默认策略：只读放行；写动作**默认拒绝**并说明为什么", async () => {
  const readOnly = await defaultCuaHelperPermissionPolicy({
    id: "p1",
    isReadOnly: true,
    method: "screenshot",
    params: {},
  });
  assert.deepEqual(readOnly, { allowed: true });

  const write = await defaultCuaHelperPermissionPolicy({
    id: "p2",
    isReadOnly: false,
    method: "click",
    params: {},
  });
  assert.equal(write.allowed, false);
  assert.match(write.reason ?? "", /逐应用授权/u);
});

test("授权策略工厂：读授权表决定；没有表时与默认策略同口径（全拒写）", async () => {
  const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "Editor", processId: 7 };
  const click = { id: "p", isReadOnly: false, method: "click", params: {}, targetApp: app };

  const granting = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [{ exePath: app.exePath }],
  });
  assert.deepEqual(await granting(click), { allowed: true });
  assert.deepEqual(await granting({ ...click, isReadOnly: true, method: "screenshot" }), {
    allowed: true,
  });

  const denying = createCuaAppGrantPolicy({ now: () => 1_000, readGrants: async () => [] });
  assert.equal((await denying(click)).allowed, false);
});

test("始终允许：确认回来带 rememberAlways 时写一条授权；只允许一次则不写", async () => {
  const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "Editor", processId: 7 };
  const click = { id: "p", isReadOnly: false, method: "click", params: {}, targetApp: app };
  const remembered: { exePath: string; name: string }[] = [];

  const allowAlways = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [],
    confirmUngranted: async () => ({ allowed: true, rememberAlways: true }),
    rememberGrant: async (input) => {
      remembered.push({ exePath: input.exePath, name: input.name });
    },
  });
  assert.deepEqual(await allowAlways(click), { allowed: true });
  assert.deepEqual(remembered, [{ exePath: app.exePath, name: app.name }]);

  const allowOnce = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [],
    confirmUngranted: async () => ({ allowed: true }),
    rememberGrant: async (input) => {
      remembered.push({ exePath: input.exePath, name: input.name });
    },
  });
  assert.deepEqual(await allowOnce(click), { allowed: true });
  assert.equal(remembered.length, 1, "只允许一次不该被记成长期授权");
});

test("写授权失败也要放行这次（人已经答应了），但必须留下 warn 让「下次还会再问」可查", async () => {
  const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "Editor", processId: 7 };
  const click = { id: "p", isReadOnly: false, method: "click", params: {}, targetApp: app };
  const warnings: string[] = [];

  const policy = createCuaAppGrantPolicy({
    now: () => 1_000,
    readGrants: async () => [],
    confirmUngranted: async () => ({ allowed: true, rememberAlways: true }),
    rememberGrant: async () => {
      throw new Error("磁盘满");
    },
    logger: {
      warn: (message) => {
        warnings.push(message);
      },
    },
  });

  assert.deepEqual(await policy(click), { allowed: true });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0] ?? "", /授权/u);
});

test("答复形状：允许时不带 reason；拒绝时必须带原因（用户不该靠“没动”猜）", () => {
  assert.deepEqual(buildHelperPermissionResponse({ allowed: true, id: "p1" }), {
    allowed: true,
    id: "p1",
    protocol: "quin-cua-windows-dev/v1",
    type: "permission_response",
  });
  const denied = buildHelperPermissionResponse({ allowed: false, id: "p2", reason: "没有授权" });
  assert.equal(denied.reason, "没有授权");
  assert.equal(denied.allowed, false);
});

test("回归：ready 消息必须继续走 ready 分支（曾经差点把它当坏消息判死这一代）", () => {
  // 三种合法控制消息都返回 "ignore"，只有真正的 permission_request 才被拦下来回答。
  const ready = parseHelperPermissionRequest({
    pid: 1,
    protocol: "quin-cua-windows-dev/v1",
    socketPath: "s",
    type: "ready",
  });
  assert.equal(ready, "ignore");
  // 而坏掉的 permission_request（缺 id）返回 null —— 这才是"坏消息"。
  assert.equal(
    parseHelperPermissionRequest({
      protocol: "quin-cua-windows-dev/v1",
      type: "permission_request",
    }),
    null,
  );
});

test("逐应用授权（FR-7.6）：只读放行；写动作必须有匹配的应用授权", () => {
  const base = { id: "p", isReadOnly: false, method: "click", params: {} };
  const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "Editor", processId: 42 };

  // 没授权 → 拒绝，并指名是哪个应用（用户要知道去允许谁）。
  const noGrant = decideCuaAppGranted({
    grants: [],
    nowMs: 1_000,
    request: { ...base, targetApp: app },
  });
  assert.equal(noGrant.allowed, false);
  assert.match(noGrant.reason ?? "", /尚未授权/u);
  assert.match(noGrant.reason ?? "", /Editor/u);

  // 拿不到目标应用 → 拒绝（"授权了一个说不清的对象"比拒绝更危险）。
  const noTarget = decideCuaAppGranted({ grants: [], nowMs: 1_000, request: base });
  assert.equal(noTarget.allowed, false);
  assert.match(noTarget.reason ?? "", /目标应用/u);

  // 有授权（路径大小写不敏感、Windows 路径就是这个脾气）→ 放行。
  const granted = decideCuaAppGranted({
    grants: [{ exePath: String.raw`c:\apps\editor.exe` }],
    nowMs: 1_000,
    request: { ...base, targetApp: app },
  });
  assert.deepEqual(granted, { allowed: true });

  // 过期即失效（与审批编号同一条道理）。
  const expired = decideCuaAppGranted({
    grants: [{ exePath: app.exePath, expiresAtMs: 999 }],
    nowMs: 1_000,
    request: { ...base, targetApp: app },
  });
  assert.equal(expired.allowed, false);
  assert.match(expired.reason ?? "", /过期/u);

  // 只读不看授权表：看一眼不改变系统状态。
  assert.deepEqual(
    decideCuaAppGranted({
      grants: [],
      nowMs: 1_000,
      request: { ...base, isReadOnly: true, method: "screenshot" },
    }),
    { allowed: true },
  );
});

test("带 targetApp 的询问能被解析出来（Helper → 宿主这一跳的字段不能丢）", () => {
  const parsed = parseHelperPermissionRequest({
    id: "p1",
    isReadOnly: false,
    method: "click",
    params: { x: 1, y: 2 },
    protocol: "quin-cua-windows-dev/v1",
    targetApp: { exePath: String.raw`C:\Apps\Editor.exe`, name: "Editor", processId: 42 },
    type: "permission_request",
  });
  assert.deepEqual(parsed, {
    id: "p1",
    isReadOnly: false,
    method: "click",
    params: { x: 1, y: 2 },
    targetApp: { exePath: String.raw`C:\Apps\Editor.exe`, name: "Editor", processId: 42 },
  });
  // 身份不完整（缺路径或 pid 非法）→ 当作没带，策略会因此拒绝写动作。
  const incomplete = parseHelperPermissionRequest({
    id: "p2",
    isReadOnly: false,
    method: "click",
    protocol: "quin-cua-windows-dev/v1",
    targetApp: { exePath: "", name: "x", processId: 0 },
    type: "permission_request",
  });
  assert.equal((incomplete as { targetApp?: unknown }).targetApp, undefined);
});

test("规则号随权限响应回去（FR-7.11）：拒绝要给可聚合的规则号，而不是一段只能读的文本", () => {
  const denied = buildHelperPermissionResponse({
    allowed: false,
    id: "p1",
    reason: "沙箱档位只读",
    ruleId: "rule.sandbox.computer-use-read-only",
  });
  assert.equal(denied.ruleId, "rule.sandbox.computer-use-read-only");

  const allowed = buildHelperPermissionResponse({
    allowed: true,
    id: "p2",
    ruleId: "rule.sandbox.computer-use-read-only",
  });
  assert.equal(allowed.ruleId, undefined, "放行不该带规则号（那是拒绝的凭据）");
});
