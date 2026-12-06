import type { McpConnectionSnapshot, McpPort, McpServerStatus } from "@quin/contracts";
import { describe, expect, it, vi } from "vitest";
import {
  createBorrowedSubagentMcpAccess,
  isBorrowedMcpPort,
} from "../src/subagent/borrowed-mcp-port.js";

/**
 * 子代理的 MCP 所有权契约：借用端口只读父连接。
 * 这三条错了的后果分别是——子代理接管父连接（生命周期被 child 掐断）、
 * 父连接换源后仍按旧范围执行（打到另一个 server）、close 把父连接关掉。
 */
const status = (name: string): McpServerStatus => ({
  status: "connected",
  toolCount: 1,
  transport: "stdio",
  updatedAt: new Date(0).toISOString(),
});

function snapshot(names: string[]): McpConnectionSnapshot {
  return {
    statuses: Object.fromEntries(names.map((name) => [name, status(name)])),
    tools: names.map((name) => ({
      serverName: name,
      toolName: "run",
      inputSchema: { type: "object" },
    })),
  };
}

function parentPort(identityFor: (name: string) => string | null) {
  const close = vi.fn(async () => undefined);
  const callTool = vi.fn(async () => ({ content: [] }));
  const port = {
    appConnectionSnapshot: (name: string) =>
      identityFor(name) === null ? null : { identity: identityFor(name)!, generation: 1 },
    callTool,
    close,
    connectConfiguredServers: vi.fn(async () => ({ statuses: {}, tools: [] })),
    connectServer: vi.fn(async () => status("docs")),
    disconnectServer: vi.fn(async () => status("docs")),
    listTools: vi.fn(async () => []),
    status: vi.fn(async () => ({ docs: status("docs") })),
  } as unknown as McpPort;
  return { port, close, callTool };
}

describe("borrowed subagent MCP port", () => {
  it("借用端口可被识别，普通端口不算借用", () => {
    const { port: parent } = parentPort(() => "a");
    const { port } = createBorrowedSubagentMcpAccess(parent, snapshot(["docs"]));
    expect(isBorrowedMcpPort(port)).toBe(true);
    expect(isBorrowedMcpPort(parent)).toBe(false);
    expect(isBorrowedMcpPort(undefined)).toBe(false);
  });

  it("生命周期变更一律拒绝，close 不传播到父连接", async () => {
    const { port: parent, close } = parentPort(() => "a");
    const { port } = createBorrowedSubagentMcpAccess(parent, snapshot(["docs"]));
    await expect(port.connectServer("docs", { type: "stdio", command: "node" })).rejects.toThrow(
      "cannot mutate parent connection lifecycle",
    );
    await expect(port.disconnectServer("docs")).rejects.toThrow("cannot mutate parent");
    await port.close();
    expect(close).not.toHaveBeenCalled();
  });

  it("父连接换源后旧范围不可执行，同源时正常转发", async () => {
    let identity = "a";
    const { port: parent, callTool } = parentPort(() => identity);
    const { port } = createBorrowedSubagentMcpAccess(parent, snapshot(["docs"]));

    await expect(port.callTool({ serverName: "docs", toolName: "run", arguments: {} })).resolves.toBeDefined();
    expect(callTool).toHaveBeenCalledOnce();

    identity = "b";
    await expect(
      port.callTool({ serverName: "docs", toolName: "run", arguments: {} }),
    ).rejects.toThrow("Subagent MCP connection changed");
    // appConnectionSnapshot 也不再暴露换了源的连接
    expect(port.appConnectionSnapshot?.("docs")).toBeNull();
  });

  it("作用域外的 server 与拒绝名单都不转发", async () => {
    const { port: parent, callTool } = parentPort(() => "a");
    const { port } = createBorrowedSubagentMcpAccess(parent, snapshot(["docs", "cua"]), ["docs"], new Set(["cua"]));
    await expect(
      port.callTool({ serverName: "other", toolName: "run", arguments: {} }),
    ).rejects.toThrow("outside visible scope");
    // 拒绝名单（官方 CUA）走专用文案：子代理里 Computer Use 明确不可用。
    await expect(
      port.callTool({ serverName: "cua", toolName: "run", arguments: {} }),
    ).rejects.toThrow("Computer Use is not available in subagent");
    expect(callTool).not.toHaveBeenCalled();
  });
});
