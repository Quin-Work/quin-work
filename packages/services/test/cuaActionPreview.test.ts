import assert from "node:assert/strict";
import test from "node:test";
import { describeCuaAction } from "../src/cua-permission-broker/cuaActionPreview.js";
import { createCuaAppGrantPolicy } from "../src/cua-permission-broker/windowsCuaHelperHostSupport.js";

/**
 * 动作前预览（PRD FR-7.7）。
 *
 * Computer Use 的请求里只有 `{method, params}`（`click x=820 y=460`），直接抛给用户等于让他盲批。
 * 预览要回答"对谁做 / 做什么 / 大概在哪"，并且**绝不回显输入的文本**（可能是密码）。
 */

const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本", processId: 42 };
const request = (method: string, params: Record<string, unknown> = {}, withApp = true) => ({
  id: "p",
  isReadOnly: false,
  method,
  params,
  ...(withApp ? { targetApp: app } : {}),
});

test("点击/双击：说清是哪个应用、左键还是右键、大概在哪", () => {
  const single = describeCuaAction({ request: request("click", { x: 820, y: 460 }) });
  assert.equal(single?.kind, "click");
  assert.match(single?.summary ?? "", /记事本/u);
  assert.match(single?.summary ?? "", /单击左键/u);
  assert.match(single?.summary ?? "", /820/u);

  const double = describeCuaAction({ request: request("click", { double: true, x: 1, y: 2 }) });
  assert.match(double?.summary ?? "", /双击/u);
});

test("输入：**只说长度**，绝不回显内容（用户打的可能是密码）", () => {
  const preview = describeCuaAction({
    request: request("type", { text: "hunter2-密码" }),
  });
  assert.equal(preview?.kind, "type");
  assert.match(preview?.summary ?? "", /10 个字符/u);
  assert.doesNotMatch(preview?.summary ?? "", /hunter2/u, "预览里不能出现输入内容");
});

test("按键/滚动/拖拽/启动：各自的说法与顺序", () => {
  assert.match(
    describeCuaAction({ request: request("press_keys", { keys: ["Control_L", "s"] }) })?.summary ??
      "",
    /按下 Ctrl \+ S/u,
  );
  assert.match(
    describeCuaAction({ request: request("scroll", { amount: -3, x: 5, y: 6 }) })?.summary ?? "",
    /滚动 3 格向下/u,
  );
  assert.match(
    describeCuaAction({
      request: request("drag", { fromX: 1, fromY: 2, toX: 30, toY: 40 }),
    })?.summary ?? "",
    /从（1, 2）拖到（30, 40）/u,
  );
  assert.match(
    describeCuaAction({ request: request("launch_app", { target: "notepad.exe" }) })?.summary ?? "",
    /启动 notepad\.exe/u,
  );
});

test("拿不到应用身份：如实说「未知应用」，不编一个窗口标题", () => {
  const preview = describeCuaAction({ request: request("click", { x: 1, y: 1 }, false) });
  assert.match(preview?.summary ?? "", /未知应用/u);
  assert.equal(preview?.targetAppName, undefined);
});

test("未知方法：返回 undefined（调用方据此说「无法描述这次操作」）", () => {
  assert.equal(describeCuaAction({ request: request("teleport", {}) }), undefined);
});

test("确认钩子（FR-7.7）：没授权时问一次，用户允许就放行；钩子缺省仍然拒绝", async () => {
  const asks: string[] = [];
  const policy = createCuaAppGrantPolicy({
    readGrants: async () => [],
    confirmUngranted: async ({ preview }) => {
      asks.push(preview?.summary ?? "");
      return { allowed: true };
    },
  });

  const allowed = await policy(request("click", { x: 820, y: 460 }));
  assert.deepEqual(allowed, { allowed: true });
  assert.equal(asks.length, 1);
  assert.match(asks[0] ?? "", /记事本/u);

  const noHook = createCuaAppGrantPolicy({ readGrants: async () => [] });
  assert.equal((await noHook(request("click", { x: 1, y: 1 }))).allowed, false);
});

test("确认钩子：拿不到目标应用时不问（连对象都说不清的动作不该弹窗让人点允许）", async () => {
  let asked = 0;
  const policy = createCuaAppGrantPolicy({
    confirmUngranted: async () => {
      asked += 1;
      return { allowed: true };
    },
    readGrants: async () => [],
  });

  const decision = await policy(request("click", { x: 1, y: 1 }, false));
  assert.equal(decision.allowed, false);
  assert.equal(asked, 0);
});

test("确认钩子抛错：当成拒绝并说明原因（不把异常炸到 Helper 那一侧）", async () => {
  const policy = createCuaAppGrantPolicy({
    confirmUngranted: async () => {
      throw new Error("界面已关闭");
    },
    readGrants: async () => [],
  });

  const decision = await policy(request("click", { x: 1, y: 1 }));
  assert.equal(decision.allowed, false);
  assert.match(decision.reason ?? "", /界面已关闭/u);
});

test("已授权时不问用户（授权表命中就走，不打扰）", async () => {
  let asked = 0;
  const policy = createCuaAppGrantPolicy({
    confirmUngranted: async () => {
      asked += 1;
      return { allowed: true };
    },
    readGrants: async () => [{ exePath: app.exePath }],
  });

  assert.deepEqual(await policy(request("click", { x: 1, y: 1 })), { allowed: true });
  assert.equal(asked, 0);
});
