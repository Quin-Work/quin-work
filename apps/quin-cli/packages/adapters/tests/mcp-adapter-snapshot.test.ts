import type { McpServerConfig } from "@quin/contracts";
import { describe, expect, it } from "vitest";
import { createMcpAdapter } from "../src/mcp/index.js";

/**
 * 契约测试：adapter 的快照通知只表示「状态/工具目录可能变了」，不传内容。
 * pool 依赖它把共享连接的变化转发到每个租约；漏通知＝设置页与工具目录永远停在旧快照。
 *
 * 用 `enabled: false` 的 server 覆盖「记录写入」这条通知路径，不拉起任何子进程。
 */
const disabledConfig: McpServerConfig = {
  type: "stdio",
  command: "node",
  enabled: false,
};

describe("MCP adapter 快照通知", () => {
  it("连接状态变化时通知订阅者，取消订阅后不再通知", async () => {
    const adapter = createMcpAdapter();
    const seen: number[] = [];
    const off = adapter.onSnapshotChanged?.(() => seen.push(Date.now()));
    expect(off).toBeTypeOf("function");

    await adapter.connectServer("demo", disabledConfig);
    expect(seen.length).toBeGreaterThan(0);
    expect((await adapter.status()).demo?.status).toBe("disabled");

    const before = seen.length;
    off?.();
    await adapter.disconnectServer("demo");
    expect(seen.length).toBe(before);
  });

  it("单个订阅者抛错不影响其它订阅者，也不冒泡进连接流程", async () => {
    const adapter = createMcpAdapter();
    let healthy = 0;
    const offBad = adapter.onSnapshotChanged?.(() => {
      throw new Error("subscriber boom");
    });
    const offGood = adapter.onSnapshotChanged?.(() => {
      healthy += 1;
    });

    await expect(adapter.connectServer("demo", disabledConfig)).resolves.toBeDefined();
    expect(healthy).toBeGreaterThan(0);
    offBad?.();
    offGood?.();
  });
});
