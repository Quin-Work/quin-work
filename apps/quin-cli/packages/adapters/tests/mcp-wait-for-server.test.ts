import { describe, expect, it, vi } from "vitest";
import type { McpServerConfig } from "@quin/contracts";
import { createMcpAdapter } from "../src/mcp/index.js";

/**
 * `McpPort.waitForServer` 的契约：只等「已有的启动任务」，超时只结束本次等待。
 *
 * 这条错了的后果是执行准入与 WaitForMcpServers 会把「正在连」误判成「连不上」，
 * 或者更糟——等待把共享连接取消掉，同一 server 的其他会话一起断。
 */
const stdio = (extra: Partial<McpServerConfig> = {}): McpServerConfig =>
  ({ type: "stdio", command: process.execPath, args: ["-e", "setInterval(() => {}, 1000)"], ...extra }) as McpServerConfig;

describe("McpAdapter.waitForServer", () => {
  it("没有连接记录时立即返回，不建连", async () => {
    const adapter = createMcpAdapter();
    try {
      await expect(
        adapter.waitForServer("missing", { timeoutMs: 100 }),
      ).resolves.toEqual({ timedOut: false });
    } finally {
      await adapter.close();
    }
  });

  it("启动任务仍未完成时超时返回，且不取消共享连接", async () => {
    const adapter = createMcpAdapter();
    try {
      // 子进程永远不回应 initialize：连接任务一直处于进行中。
      const connecting = adapter.connectServer("slow", stdio()).catch(() => undefined);
      // connectServer 的 await 前还没登记记录；等它真正进入 connecting 再等。
      await vi.waitFor(async () => {
        expect((await adapter.status()).slow?.status).toBe("connecting");
      });
      await expect(
        adapter.waitForServer("slow", { timeoutMs: 50, reconnect: true, reauthorize: true }),
      ).resolves.toEqual({ timedOut: true });

      // 等待结束后连接任务仍在（等待不拥有它）：它自己的超时走完才会落 failed。
      const statuses = await adapter.status();
      expect(statuses.slow?.status).toBe("connecting");
      await adapter.close();
      await connecting;
    } finally {
      await adapter.close();
    }
  }, 60_000);
});
