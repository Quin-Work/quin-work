import assert from "node:assert/strict";
import test from "node:test";
import type { CuaHelperServerOptions } from "../src/cua/windowsCuaHelperServer.js";
import type { WindowsCuaCapabilities } from "../src/cua/windowsCuaCapabilities.js";
import { createWindowsDevHelper } from "../src/cua/windowsDevHelper.js";

/**
 * Helper 进程的内部行为（PRD FR-7）。
 *
 * 这一层没有别的调用方，所以用例直接对着"它给宿主的消息"断言——
 * 尤其是元素寻址（FR-7.5）带来的新问题：**授权该问哪个应用**。
 * 坐标点击的坐标是调用方给的；元素点击的坐标要先把元素解出来才有，
 * 而解出来的那一刻元素在哪，就决定了这次动作会落在哪个应用上。
 */

function harness(capabilities: unknown) {
  const parents: Record<string, unknown>[] = [];
  let captured: CuaHelperServerOptions | undefined;
  const helper = createWindowsDevHelper({
    capabilities: capabilities as WindowsCuaCapabilities,
    sendToParent: (message) => {
      parents.push(message as Record<string, unknown>);
      return true;
    },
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
  return {
    helper,
    parents,
    options: () => captured,
  };
}

test("click_element：先解出元素中心，再按那个坐标问「这属于哪个应用」（FR-7.5 + FR-7.6）", async () => {
  const describedAt: unknown[] = [];
  const h = harness({
    async describeApp(input?: { x?: number; y?: number }) {
      describedAt.push(input ?? {});
      return { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本", processId: 7 };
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
  });
  await h.helper.start();

  const decision = h.options()?.isAllowed?.({
    isReadOnly: false,
    method: "click_element",
    params: { selector: "autoId=save" },
  });
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.deepEqual(describedAt, [{ x: 310, y: 265 }], "问的是元素中心那个坐标");
  const request = h.parents.find((message) => message.type === "permission_request");
  assert.equal(request?.method, "click_element");
  assert.deepEqual(request?.targetApp, {
    exePath: String.raw`C:\Apps\Editor.exe`,
    name: "记事本",
    processId: 7,
  });

  // 收尾：给一个答复，别把这次询问挂在超时上（用例不该等 10 秒）。
  await h.helper.handleParentMessage({
    allowed: false,
    id: request?.id,
    reason: "用例收尾",
    type: "permission_response",
  });
  assert.equal((await decision)?.allowed, false);
});

test("元素解不出来：仍然如实问一次，只是**不带**目标应用（由宿主拒绝写动作）", async () => {
  const h = harness({
    async describeApp() {
      return { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本", processId: 7 };
    },
    async findElement() {
      return undefined;
    },
  });
  await h.helper.start();

  void h.options()?.isAllowed?.({
    isReadOnly: false,
    method: "click_element",
    params: { selector: "autoId=nope" },
  });
  await new Promise((resolve) => setTimeout(resolve, 0));

  const request = h.parents.find((message) => message.type === "permission_request");
  assert.equal(request?.targetApp, undefined, "解不出元素就没有坐标，也就没有身份——不猜一个");
});
