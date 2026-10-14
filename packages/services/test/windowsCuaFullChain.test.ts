import assert from "node:assert/strict";
import { fork } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { callBrokerMethod } from "@luan/cua/broker";
import { resolveWindowsCuaRuntime } from "../src/cua-permission-broker/windowsCuaDevRuntime.js";

/**
 * Computer Use 的**整条链**（PRD FR-7）：产线契约解析 → fork 工件 → 握手 → 命名管道 → 权限代理 → 能力层。
 *
 * 这条用例是我把手工探针固化成回归：host 侧解析、工件存在、握手顺序、真实能力调用与权限拒绝，
 * 任何一环断掉它都会红。**只在 Windows 上跑**（其它平台 resolver 本来就会拒绝）。
 *
 * 注意它会真的 fork 子进程并跑一次 PowerShell（~1 秒）；这是刻意的：
 * 用一个"不启动任何东西"的假断言守住 CUA，等于没守。
 */

const PIPE_PREFIX = ["", "", ".", "pipe", ""].join("\\");

test("整条链：解析工件 → fork → 握手 → 查窗口 → 写动作被拒", async (t) => {
  if (process.platform !== "win32") {
    t.skip("Computer Use 的 Windows 实现只在 win32 上有意义");
    return;
  }

  const pkgRoot = path.resolve(import.meta.dirname, "..", "..", "luan-cua");
  const runtime = await resolveWindowsCuaRuntime({
    env: { LUAN_CUA_DEV_ROOT: pkgRoot, ELECTRON_RUN_AS_NODE: "1" },
    platform: "win32",
  });
  assert.match(runtime.entryPath, /helper-entry\.cjs$/u, "契约要指向打包出来的入口");

  const socketPath = `${PIPE_PREFIX}luan-cua-chain-${process.pid}`;
  const child = fork(
    runtime.entryPath,
    ["--socket", socketPath, "--parent-pid", String(process.pid)],
    { env: { ...process.env, ...runtime.commandEnv }, stdio: ["ignore", "pipe", "pipe", "ipc"] },
  );

  try {
    const controlTypes: string[] = [];
    const readySeen = new Promise<void>((resolve) => {
      child.on("message", (message) => {
        const value = message as {
          id?: string;
          isReadOnly?: boolean;
          method?: string;
          type?: string;
        };
        if (value.type !== undefined) controlTypes.push(value.type);
        if (value.type === "permission_request") {
          // 宿主侧默认策略的等价物：**只读放行、写动作拒绝**。
          const allowed = value.isReadOnly === true;
          child.send({
            allowed,
            id: value.id,
            ...(allowed ? {} : { reason: "写动作默认拒绝" }),
            protocol: "luan-cua-windows-dev/v1",
            type: "permission_response",
          });
        }
        if (value.type === "ready") resolve();
      });
    });
    await readySeen;

    assert.deepEqual(controlTypes.slice(0, 2), ["transport_ready", "ready"], "握手顺序不能反");

    const windows = (await callBrokerMethod({ method: "list_windows", socketPath })) as unknown[];
    assert.equal(Array.isArray(windows), true);
    assert.equal(windows.length > 0, true, "真机上至少要能列出当前会话的窗口");

    await assert.rejects(
      () => callBrokerMethod({ method: "click", params: { x: 1, y: 1 }, socketPath }),
      (error: unknown) => {
        assert.equal((error as { code?: string }).code, "denied");
        return true;
      },
    );
  } finally {
    child.send({ protocol: "luan-cua-windows-dev/v1", type: "shutdown" });
    await new Promise((resolve) => setTimeout(resolve, 200));
    child.kill();
  }
});
