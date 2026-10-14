import assert from "node:assert/strict";
import test from "node:test";
import {
  CUA_HELPER_CONTROL_PROTOCOL,
  parseHelperActionAudit,
  parseHelperTargetApp,
} from "../src/cua-permission-broker/cuaHelperAuditMessages.js";
import { createWindowsDevHelper } from "../src/cua/windowsDevHelper.js";
import type { CuaHelperServerOptions } from "../src/cua/windowsCuaHelperServer.js";
import type { WindowsCuaCapabilities } from "../src/cua/windowsCuaCapabilities.js";

/**
 * 动作审计上行（PRD FR-7.9）：Helper 才知道"动作真的做了什么"（结果、截图哈希），
 * 落盘在宿主。这组用例盯三件事：字段映射、**截图只记哈希**、
 * 以及最要紧的一条——**坏消息不致命**（一条格式不对的审计行不该把正在干活的 Helper 判死）。
 */

test("解析：结果映射三态；目标应用与元素都带出来", () => {
  const allowed = parseHelperActionAudit({
    decision: "allowed",
    isReadOnly: false,
    method: "click",
    params: { x: 820, y: 460 },
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    screenshotSha256: "abc123",
    targetApp: { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本", processId: 42 },
    type: "action_audit",
  });
  assert.deepEqual(allowed, {
    element: "820,460",
    isReadOnly: false,
    method: "click",
    outcome: "succeeded",
    screenshotSha256: "abc123",
    targetExePath: String.raw`C:\Apps\Editor.exe`,
    targetName: "记事本",
  });

  const denied = parseHelperActionAudit({
    decision: "denied",
    isReadOnly: true,
    method: "screenshot",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "action_audit",
  });
  assert.equal(denied?.outcome, "denied");
  assert.equal(denied?.isReadOnly, true);

  const failed = parseHelperActionAudit({
    decision: "failed",
    detail: "元素不在前台",
    isReadOnly: false,
    method: "type",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "action_audit",
  });
  assert.equal(failed?.outcome, "failed");
  assert.deepEqual(failed?.detail, { reason: "元素不在前台" });

  // 有选择器时元素名优先于坐标（无障碍树寻址，FR-7.5）。
  const withSelector = parseHelperActionAudit({
    decision: "allowed",
    isReadOnly: false,
    method: "click",
    params: { selector: "保存按钮", x: 1, y: 2 },
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "action_audit",
  });
  assert.equal(withSelector?.element, "保存按钮");
});

test("坏消息不致命：非动作审计、字段漂移、半份目标应用都只是「不是这条」", () => {
  const cases: unknown[] = [
    { protocol: CUA_HELPER_CONTROL_PROTOCOL, type: "ready", socketPath: "s", pid: 1 },
    { decision: "allowed", method: "click", type: "action_audit" }, // 没有 protocol
    {
      decision: "maybe",
      method: "click",
      protocol: CUA_HELPER_CONTROL_PROTOCOL,
      type: "action_audit",
    },
    {
      decision: "allowed",
      method: "  ",
      protocol: CUA_HELPER_CONTROL_PROTOCOL,
      type: "action_audit",
    },
    null,
    "action_audit",
  ];
  for (const message of cases) {
    assert.equal(parseHelperActionAudit(message), undefined, JSON.stringify(message));
  }

  // 半份应用身份 = 没有身份（不返回半个，免得被拿去授权）。
  assert.equal(parseHelperTargetApp({ exePath: "  ", processId: 42 }), undefined);
  assert.equal(parseHelperTargetApp({ exePath: "C:\\a.exe", processId: 0 }), undefined);
  assert.equal(parseHelperTargetApp({ name: "记事本" }), undefined);
});

test("Helper 每做一次动作就上报一条动作审计（带只读标志与协议，宿主能解析）", async () => {
  const parent: Record<string, unknown>[] = [];
  let captured: CuaHelperServerOptions | undefined;
  const helper = createWindowsDevHelper({
    capabilities: {} as WindowsCuaCapabilities,
    sendToParent: (message) => {
      parent.push(message as Record<string, unknown>);
      return true;
    },
    // 不真起监听：只需要拿到服务端选项，再手动触发一次审计出口。
    serverFactory: (options) => {
      captured = options;
      return {
        async close() {},
        async listen(socketPath) {
          return { socketPath };
        },
      };
    },
  });
  await helper.start();

  assert.deepEqual(
    parent.map((message) => message.type),
    ["transport_ready", "ready"],
  );

  captured?.audit?.({
    atMs: 1,
    decision: "allowed",
    method: "screenshot",
    params: {},
    screenshotSha256: "h",
    targetApp: { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本" },
  });

  const auditMessage = parent.find((message) => message.type === "action_audit");
  assert.ok(auditMessage, "每次动作都要有一条上行");
  assert.equal(auditMessage.isReadOnly, true, "截图是只读动作，不能被当成写动作");
  assert.equal(auditMessage.protocol, CUA_HELPER_CONTROL_PROTOCOL);
  const parsed = parseHelperActionAudit(auditMessage);
  assert.equal(parsed?.outcome, "succeeded");
  assert.equal(parsed?.targetName, "记事本");
  assert.equal(parsed?.screenshotSha256, "h");
});

test("屏蔽数随审计上行走（FR-7.8）：宿主落盘时看得见", () => {
  const parsed = parseHelperActionAudit({
    decision: "allowed",
    isReadOnly: true,
    maskedRegions: 2,
    method: "screenshot",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "action_audit",
  });
  assert.equal(parsed?.maskedRegions, 2);

  const legacy = parseHelperActionAudit({
    decision: "allowed",
    isReadOnly: true,
    method: "screenshot",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "action_audit",
  });
  assert.equal(legacy?.maskedRegions, undefined, "老脚本不给这个字段就不写，不编 0");
});

test("规则号随审计上行走（FR-7.11）：宿主落盘后能按规则聚合拒绝", () => {
  const parsed = parseHelperActionAudit({
    decision: "denied",
    detail: "沙箱档位含只读",
    isReadOnly: false,
    method: "click",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    ruleId: "rule.sandbox.computer-use-read-only",
    type: "action_audit",
  });
  assert.equal(parsed?.ruleId, "rule.sandbox.computer-use-read-only");
  assert.deepEqual(parsed?.detail, { reason: "沙箱档位含只读" });
});

test("元素名随审计上行走（FR-7.5）：宿主落盘后能回答「点到了哪个元素」", () => {
  const parsed = parseHelperActionAudit({
    decision: "allowed",
    elementName: "保存",
    isReadOnly: false,
    method: "click_element",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "action_audit",
  });
  assert.equal(parsed?.elementName, "保存");
});
