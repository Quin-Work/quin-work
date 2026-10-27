import assert from "node:assert/strict";
import { connect } from "node:net";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  CUA_HELPER_CONTROL_PROTOCOL,
  buildErrorControlMessage,
  buildReadyControlMessage,
  createWindowsCuaHelperServer,
  isReadOnlyCuaMethod,
  redactCuaParams,
  type CuaHelperAuditEntry,
} from "../src/cua/windowsCuaHelperServer.js";
import type { WindowsCuaCapabilities } from "../src/cua/windowsCuaCapabilities.js";
import { cuaScreenshotSha256 } from "../src/audit/cuaActionAudit.js";

/**
 * Computer Use Helper 的**服务端内核**（PRD FR-7）。
 *
 * 这组用例盯四件事（都是安全语义，不是功能演示）：
 * ① **fail-closed**：没配权限判定时一律拒绝——Computer Use 最不该"默认允许"；
 * ② **先问再做**：拒绝时能力函数**一次都不该被调用**；
 * ③ **审计脱敏**：`type` / `write_clipboard` 的参数只记长度，绝不落用户输入原文；
 * ④ **未知方法如实拒绝**，不猜、不静默成功。
 */

function fakeCapabilities() {
  const calls: string[] = [];
  const capabilities = {
    async click() {
      calls.push("click");
    },
    async drag() {
      calls.push("drag");
    },
    async launchApp() {
      calls.push("launchApp");
    },
    async listWindows() {
      calls.push("listWindows");
      return [
        { handle: 1, processId: 2, rect: { height: 10, width: 20, x: 0, y: 0 }, title: "示例窗口" },
      ];
    },
    async moveMouse() {
      calls.push("moveMouse");
    },
    async pressKeys() {
      calls.push("pressKeys");
    },
    async readClipboard() {
      calls.push("readClipboard");
      return "剪贴板";
    },
    async screenshot() {
      calls.push("screenshot");
      return { base64: "AAAA", byteLength: 3, format: "png" as const };
    },
    async scroll() {
      calls.push("scroll");
    },
    async typeText() {
      calls.push("typeText");
    },
    async writeClipboard() {
      calls.push("writeClipboard");
    },
  } as unknown as WindowsCuaCapabilities;
  return { calls, capabilities };
}

/** 起一个真的本地监听、连上去、发一行请求、收一行响应。 */
async function requestOnce(socketPath: string, request: unknown): Promise<Record<string, unknown>> {
  return await new Promise((resolve, reject) => {
    const socket = connect(socketPath);
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("connect", () => socket.write(`${JSON.stringify(request)}\n`));
    socket.on("data", (chunk: string) => {
      buffer += chunk;
      const index = buffer.indexOf("\n");
      if (index === -1) return;
      const line = buffer.slice(0, index);
      socket.destroy();
      try {
        resolve(JSON.parse(line) as Record<string, unknown>);
      } catch (error) {
        reject(error);
      }
    });
    socket.on("error", reject);
    socket.setTimeout(5_000, () => {
      socket.destroy();
      reject(new Error("请求超时"));
    });
  });
}

/** Windows 命名管道前缀（用数组拼出来，避免多层反斜杠转义把源码读成一团乱码）。 */
const PIPE_PREFIX = ["", "", ".", "pipe", ""].join("\\");

async function socketPathFor(name: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-cua-helper-"));
  // Windows 命名管道；posix 下就是普通 socket 文件。
  return process.platform === "win32" ? `${PIPE_PREFIX}${name}-${process.pid}` : join(dir, name);
}

test("控制消息：宿主 parseReadyMessage 认的三个形状逐字段对上", () => {
  const pipePath = `${PIPE_PREFIX}quin-test`;
  const ready = buildReadyControlMessage({ socketPath: pipePath });
  assert.equal(ready.protocol, CUA_HELPER_CONTROL_PROTOCOL);
  assert.equal(ready.type, "ready");
  assert.equal(ready.socketPath, pipePath);
  assert.equal(typeof (ready as { pid?: number }).pid, "number");
  assert.deepEqual(
    buildReadyControlMessage({ socketPath: "p", type: "transport_ready" }).type,
    "transport_ready",
  );

  const error = buildErrorControlMessage("socket 起不来");
  assert.deepEqual(error, {
    message: "socket 起不来",
    protocol: CUA_HELPER_CONTROL_PROTOCOL,
    type: "error",
  });
});

test("只读方法表：看一眼的动作不该被当成写操作", () => {
  assert.equal(isReadOnlyCuaMethod("screenshot"), true);
  assert.equal(isReadOnlyCuaMethod("get_app_state"), true);
  assert.equal(isReadOnlyCuaMethod("click"), false);
  assert.equal(isReadOnlyCuaMethod("type"), false);
});

test("审计脱敏：输入的文本只记长度（用户可能在里面打密码）", () => {
  assert.deepEqual(redactCuaParams("type", { text: "hunter2" }), { textLength: 7 });
  assert.deepEqual(redactCuaParams("write_clipboard", { text: "secret" }), { textLength: 6 });
  assert.deepEqual(redactCuaParams("click", { x: 1, y: 2 }), { x: 1, y: 2 });
});

test("fail-closed：没配权限判定时一律拒绝，且能力函数一次都不被调用", async () => {
  const { calls, capabilities } = fakeCapabilities();
  const server = createWindowsCuaHelperServer({ capabilities });
  const socketPath = await socketPathFor("quin-cua-deny");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { method: "list_windows" });
  await server.close();

  assert.equal(response.ok, false);
  assert.equal((response.error as { code?: string }).code, "denied");
  assert.deepEqual(calls, [], "被拒绝的调用不该碰能力层");
});

test("先问再做：允许时正常应答，审计里能看到这次调用", async () => {
  const { calls, capabilities } = fakeCapabilities();
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-allow");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { id: "r1", method: "list_windows" });
  const typed = await requestOnce(socketPath, { method: "type", params: { text: "我的密码" } });
  await server.close();

  assert.equal(response.ok, true);
  assert.equal((response.result as unknown[]).length, 1);
  assert.equal(response.id, "r1", "响应要带回来请求 id（并发调用靠它对上）");
  assert.equal(typed.ok, true);
  assert.deepEqual(calls, ["listWindows", "typeText"]);
  assert.equal(audit.length, 2);
  assert.deepEqual(audit[1]?.params, { textLength: 4 }, "审计里不能出现用户输入的原文");
  assert.equal(audit[1]?.decision, "allowed");
});

test("未知方法如实拒绝（不猜一个相近的方法去做）", async () => {
  const { calls, capabilities } = fakeCapabilities();
  const server = createWindowsCuaHelperServer({
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-unknown");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { method: "click_anywhere" });
  await server.close();

  assert.equal(response.ok, false);
  assert.equal((response.error as { code?: string }).code, "unknown_method");
  assert.deepEqual(calls, []);
});

test("截图结果：审计里记的是**哈希**，不是图；目标应用也带回审计行", async () => {
  const { capabilities } = fakeCapabilities();
  const audit: CuaHelperAuditEntry[] = [];
  const targetApp = { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本" };
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: true, targetApp }),
  });
  const socketPath = await socketPathFor("quin-cua-shot");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { method: "screenshot" });
  await server.close();

  assert.equal(response.ok, true, "图照常回给调用方，只是审计里不放图");
  assert.equal(audit.length, 1);
  assert.equal(
    audit[0]?.screenshotSha256,
    cuaScreenshotSha256("AAAA"),
    "哈希要能对上（这就是「与那张图是不是同一张」的凭据）",
  );
  assert.deepEqual(audit[0]?.targetApp, targetApp);
  assert.equal(JSON.stringify(audit[0]).includes("AAAA"), false, "审计行里不该出现图像数据本身");
});

test("拒绝：审计记 denied 且没有哈希（没做的事不该有结果）", async () => {
  const { calls, capabilities } = fakeCapabilities();
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: false, reason: "应用尚未授权" }),
  });
  const socketPath = await socketPathFor("quin-cua-denied");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { method: "screenshot" });
  await server.close();

  assert.equal(response.ok, false);
  assert.deepEqual(calls, []);
  assert.equal(audit[0]?.decision, "denied");
  assert.equal(audit[0]?.screenshotSha256, undefined);
});

test("能力抛错：如实回 failed 并记审计，不把异常炸穿连接", async () => {
  const capabilities = {
    ...fakeCapabilities().capabilities,
    async screenshot() {
      throw new Error("没有屏幕访问权限");
    },
  } as WindowsCuaCapabilities;
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-fail");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { method: "screenshot" });
  await server.close();

  assert.equal(response.ok, false);
  assert.equal((response.error as { code?: string }).code, "failed");
  assert.match(String((response.error as { message?: string }).message), /屏幕访问权限/u);
  assert.equal(audit[0]?.decision, "failed");
});

test("截图屏蔽数进审计（FR-7.8）：挡掉几处密码框是可复核的事实", async () => {
  const capabilities = {
    ...fakeCapabilities().capabilities,
    async screenshot() {
      return { base64: "AAAA", byteLength: 3, format: "png" as const, maskedRegions: 1 };
    },
  } as WindowsCuaCapabilities;
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-mask");
  await server.listen(socketPath);

  await requestOnce(socketPath, { method: "screenshot" });
  await server.close();

  assert.equal(audit[0]?.maskedRegions, 1);
});

test("档位拒绝（FR-7.11）：审计行带规则号，且能力函数一次都没被调用", async () => {
  const { calls, capabilities } = fakeCapabilities();
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({
      allowed: false,
      reason: "沙箱档位含只读，写动作被拒",
      ruleId: "rule.sandbox.computer-use-read-only",
    }),
  });
  const socketPath = await socketPathFor("quin-cua-sandbox");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, { method: "click", params: { x: 1, y: 2 } });
  await server.close();

  assert.equal(response.ok, false);
  assert.deepEqual(calls, [], "档位拒绝时不该真动手");
  assert.equal(audit[0]?.decision, "denied");
  assert.equal(audit[0]?.ruleId, "rule.sandbox.computer-use-read-only");
});

test("元素寻址（FR-7.5）：find/wait 是只读，click_element 是写动作", () => {
  const write = ["click_element", "click", "type"];
  for (const method of write) {
    assert.equal(isReadOnlyCuaMethod(method), false, `${method} 是动作，不是看一眼`);
  }
  for (const method of ["find_element", "wait_for_element", "get_app_state"]) {
    assert.equal(isReadOnlyCuaMethod(method), true, `${method} 看一眼不算动作`);
  }
});

test("元素寻址：找到就回元素与中心点；找不到回 found:false 而不是报错", async () => {
  const capabilities = {
    ...fakeCapabilities().capabilities,
    async findElement(selector: { autoId?: string }) {
      if (selector.autoId !== "save") return undefined;
      return {
        autoId: "save",
        center: { x: 310, y: 265 },
        controlType: "ControlType.Button",
        name: "保存",
        rect: { height: 30, width: 120, x: 250, y: 250 },
      };
    },
  } as unknown as WindowsCuaCapabilities;
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-find");
  await server.listen(socketPath);

  const found = await requestOnce(socketPath, {
    method: "find_element",
    params: { selector: "autoId=save" },
  });
  const missing = await requestOnce(socketPath, {
    method: "find_element",
    params: { selector: "autoId=nope" },
  });
  await server.close();

  assert.equal(found.ok, true);
  assert.equal((found.result as { found?: boolean }).found, true);
  assert.deepEqual((found.result as { element?: { center?: unknown } }).element?.center, {
    x: 310,
    y: 265,
  });
  assert.equal((missing.result as { found?: boolean }).found, false);
  assert.equal(missing.ok, true, "找不到不是调用失败");
  // 查找也会记下命中的元素：审计要能回答"它当时在找什么/找到了什么"。
  assert.equal(audit[0]?.elementName, "保存");
  assert.equal(audit[0]?.decision, "allowed");
});

test("点击元素：审计里记下「真的点到了谁」（选择器之外的实命中名字）", async () => {
  const clicks: { x: number; y: number }[] = [];
  const capabilities = {
    ...fakeCapabilities().capabilities,
    async click(input: { x: number; y: number }) {
      clicks.push({ x: input.x, y: input.y });
    },
    async findElement() {
      return {
        autoId: "save",
        center: { x: 310, y: 265 },
        controlType: "ControlType.Button",
        name: "保存",
        rect: { height: 30, width: 120, x: 250, y: 250 },
      };
    },
  } as unknown as WindowsCuaCapabilities;
  const audit: CuaHelperAuditEntry[] = [];
  const server = createWindowsCuaHelperServer({
    audit: (entry) => audit.push(entry),
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-click-el");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, {
    method: "click_element",
    params: { selector: "autoId=save" },
  });
  await server.close();

  assert.equal(response.ok, true);
  assert.deepEqual(clicks, [{ x: 310, y: 265 }], "点的是元素中心");
  assert.equal(audit[0]?.elementName, "保存");
});

test("get_app_state：include_screenshot=false 时不抓图（树够用就别多抓一屏）", async () => {
  const { calls, capabilities } = fakeCapabilities();
  const server = createWindowsCuaHelperServer({
    capabilities,
    isAllowed: async () => ({ allowed: true }),
  });
  const socketPath = await socketPathFor("quin-cua-state-noshot");
  await server.listen(socketPath);

  const response = await requestOnce(socketPath, {
    method: "get_app_state",
    params: { include_screenshot: false },
  });
  await server.close();

  assert.equal(response.ok, true);
  assert.deepEqual(calls, ["listWindows"], "没要像素就不该调用 screenshot");
  assert.equal((response.result as { screenshot: unknown }).screenshot, null);
});

test("最小化窗口：只有显式要截图的观察才会 SW_RESTORE（默认路径不动用户桌面）", async () => {
  const restored: number[] = [];
  const base = fakeCapabilities();
  const capabilities = {
    ...base.capabilities,
    async listWindows() {
      return [
        {
          handle: 77,
          processId: 88,
          rect: { height: 500, width: 700, x: 0, y: 0 },
          title: "画图",
          cloaked: false,
          iconic: true,
        },
      ];
    },
    async restoreWindow(handle: number) {
      restored.push(handle);
    },
  } as unknown as WindowsCuaCapabilities;
  const logs: string[] = [];
  const server = createWindowsCuaHelperServer({
    capabilities,
    isAllowed: async () => ({ allowed: true }),
    logger: { info: (message) => logs.push(message), warn: () => {} },
  });
  const socketPath = await socketPathFor("quin-cua-state-restore");
  await server.listen(socketPath);

  const withoutShot = await requestOnce(socketPath, {
    method: "get_app_state",
    params: { handle: 77, include_screenshot: false },
  });
  assert.deepEqual(restored, [], "不要像素时不该恢复窗口");
  assert.equal(withoutShot.ok, true);

  const implicitShot = await requestOnce(socketPath, {
    method: "get_app_state",
    params: { handle: 77 },
  });
  assert.deepEqual(restored, [], "缺省值不算「显式要像素」：恢复必须由调用方明说");

  const withShot = await requestOnce(socketPath, {
    method: "get_app_state",
    params: { handle: 77, include_screenshot: true },
  });
  await server.close();

  assert.equal(implicitShot.ok, true);
  assert.equal(withShot.ok, true);
  assert.deepEqual(restored, [77], "显式要像素且窗口最小化时才恢复");
  assert.equal(logs.some((line) => line.includes("[cua-captureapp-restore]")), true, "恢复要留痕");
});
