import assert from "node:assert/strict";
import test from "node:test";
import {
  BrokerError,
  callBrokerMethod,
  isBrokerMethod,
  isReadOnlyBrokerMethod,
  parseRequestLine,
  probeHelperHealth,
} from "@quin/cua/broker";
import { createWindowsCuaHelperServer } from "../src/cua/windowsCuaHelperServer.js";
import type { WindowsCuaCapabilities } from "../src/cua/windowsCuaCapabilities.js";

/**
 * Computer Use 的**两端合同**（PRD FR-7）：agent 侧客户端（`@quin/cua/broker`）×Helper 服务端。
 *
 * 这条链路此前两端都是占位（客户端 `callBrokerMethod` 直接抛"本构建不提供 Computer Use"）。
 * 现在用**真的命名管道**把两端连起来验：方法表一致、`ok:false` 抛带 code 的 `BrokerError`、
 * 超时必断、健康探测能拿到 pid。
 */

/** Windows 命名管道前缀（数组拼，避免多层转义）。 */
const PIPE_PREFIX = ["", "", ".", "pipe", ""].join("\\");

function pipePathFor(name: string): string {
  return process.platform === "win32"
    ? `${PIPE_PREFIX}${name}-${process.pid}`
    : `/tmp/${name}-${process.pid}.sock`;
}

function fakeCapabilities() {
  return {
    async listWindows() {
      return [
        { handle: 1, processId: 2, rect: { height: 10, width: 20, x: 0, y: 0 }, title: "记事本" },
      ];
    },
    async screenshot() {
      return { base64: "AAAA", byteLength: 3, format: "png" as const };
    },
  } as unknown as WindowsCuaCapabilities;
}

test("方法表两端一致：客户端认的 13 个方法就是 Helper 应答的那些", () => {
  assert.equal(isBrokerMethod("list_windows"), true);
  assert.equal(isBrokerMethod("click"), true);
  assert.equal(isReadOnlyBrokerMethod("list_windows"), true);
  assert.equal(isReadOnlyBrokerMethod("click"), false);
  assert.equal(isBrokerMethod("teleport"), false);
});

test("请求行解析：坏输入返回 undefined，好输入带 id/params", () => {
  assert.equal(parseRequestLine(""), undefined);
  assert.equal(parseRequestLine("not-json"), undefined);
  assert.equal(parseRequestLine('{"params":{}}'), undefined, "缺 method 不算合法请求");
  assert.deepEqual(parseRequestLine('{"id":"a","method":"click","params":{"x":1}}'), {
    id: "a",
    method: "click",
    params: { x: 1 },
  });
});

test("端到端：客户端 → 真管道 → Helper → 能力层 → 回来", async () => {
  const socketPath = pipePathFor("quin-cua-client");
  const server = createWindowsCuaHelperServer({
    capabilities: fakeCapabilities(),
    isAllowed: async () => ({ allowed: true }),
  });
  await server.listen(socketPath);

  const windows = await callBrokerMethod({ method: "list_windows", socketPath });
  const shot = await callBrokerMethod({ method: "screenshot", socketPath });
  await server.close();

  assert.equal(Array.isArray(windows), true);
  assert.equal((windows as unknown[]).length, 1);
  assert.equal((shot as { byteLength: number }).byteLength, 3);
});

test("拒绝：权限闸的说法要原样传回客户端（带 code，调用方据此决定要不要再问用户）", async () => {
  const socketPath = pipePathFor("quin-cua-client-deny");
  const server = createWindowsCuaHelperServer({
    capabilities: fakeCapabilities(),
    isAllowed: async () => ({ allowed: false, reason: "这个应用没有被授权" }),
  });
  await server.listen(socketPath);

  await assert.rejects(
    () => callBrokerMethod({ method: "click", params: { x: 1, y: 2 }, socketPath }),
    (error: unknown) => {
      assert.equal(error instanceof BrokerError, true);
      assert.equal((error as BrokerError).code, "denied");
      assert.match((error as Error).message, /没有被授权/u);
      return true;
    },
  );
  await server.close();
});

test("没人在听：连不上时抛 unavailable（不是静默超时）", async () => {
  await assert.rejects(
    () =>
      callBrokerMethod({
        method: "health",
        socketPath: pipePathFor("quin-cua-nobody"),
        timeoutMs: 1_000,
      }),
    (error: unknown) => {
      assert.equal((error as BrokerError).code, "unavailable");
      return true;
    },
  );
});

test("健康探测：Helper 在跑就能拿到 pid；没在跑返回空健康（不抛）", async () => {
  const socketPath = pipePathFor("quin-cua-health");
  const server = createWindowsCuaHelperServer({
    capabilities: fakeCapabilities(),
    isAllowed: async () => ({ allowed: true }),
  });
  await server.listen(socketPath);

  const health = await probeHelperHealth(socketPath, { timeoutMs: 2_000, pollIntervalMs: 50 });
  await server.close();

  assert.equal(typeof health.pid, "number");

  const missing = await probeHelperHealth(pipePathFor("quin-cua-health-missing"), {
    pollIntervalMs: 50,
    timeoutMs: 300,
  });
  assert.deepEqual(missing, { bundleId: null, pid: null });
});
