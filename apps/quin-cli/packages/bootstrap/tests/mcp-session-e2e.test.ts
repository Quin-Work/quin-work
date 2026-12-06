import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMcpAdapter } from "@quin/adapters/mcp";
import { createMcpSession, createToolRegistry, registerMcpTools } from "@quin/core";
import type {
  McpConfigurationSnapshot,
  McpConfigurationSource,
  McpServerConfig,
  McpToolDescriptor,
} from "@quin/contracts";

/**
 * 3.3 三段端到端验收（真实适配器 + 真实 stdio MCP 子进程 + 脚本化配置源）：
 *
 *   ① 配置快照变化 → 会话对账（`McpSession` 是唯一 owner，reconcile 走适配器连接）
 *   ② 工具目录变化 → 注册表增删（`initializeMcp` 的签名投影是同一个 `read()` 视图）
 *   ③ 执行期准入 → live 解析 / 不可用原因 / 真实 `tools/call` 往返
 *
 * 不覆盖「磁盘文件 → watcher 事件」那一段：它由 adapters 的 `mcp-config-source` 契约
 * 用例覆盖（Windows 上真实 watcher 会打崩 worker，见 handoff §四-19）。这里刻意用脚本化
 * 配置源，验证的是 watcher 之后的整条链路。
 */
const ECHO_SERVER = "echo";

function echoConfig(extra: Partial<McpServerConfig> = {}): McpServerConfig {
  return {
    type: "stdio",
    command: process.execPath,
    args: [],
    ...extra,
  } as McpServerConfig;
}

function createScriptedSource(initial: McpConfigurationSnapshot) {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  const source: McpConfigurationSource = {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    close: () => undefined,
  };
  return {
    source,
    publish(next: McpConfigurationSnapshot) {
      snapshot = next;
      for (const listener of [...listeners]) listener();
    },
  };
}

function textOf(result: { content?: unknown }): string {
  const blocks = Array.isArray(result.content) ? result.content : [];
  return blocks
    .map((block) => (block && typeof block === "object" ? (block as { text?: string }).text : ""))
    .filter(Boolean)
    .join("");
}

async function writeEchoServer(root: string): Promise<string> {
  const serverModule = import.meta.resolve("@modelcontextprotocol/server");
  const stdioModule = import.meta.resolve("@modelcontextprotocol/server/stdio");
  const serverPath = join(root, "echo-server.mjs");
  await writeFile(
    serverPath,
    [
      `import { McpServer } from ${JSON.stringify(serverModule)};`,
      `import { StdioServerTransport } from ${JSON.stringify(stdioModule)};`,
      "const server = new McpServer({ name: 'e2e-echo', version: '1.0.0' });",
      "server.registerTool('ping', { description: 'ping', inputSchema: {} }, async () => ({",
      "  content: [{ type: 'text', text: 'pong' }],",
      "}));",
      "await server.connect(new StdioServerTransport());",
    ].join("\n"),
  );
  return serverPath;
}

describe("McpSession 端到端（真实 adapter + 脚本化配置源）", () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  });

  it("配置快照 → 工具目录 → 执行准入三段串起来", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-mcp-e2e-"));
    const serverPath = await writeEchoServer(root);
    const port = createMcpAdapter();
    const scripted = createScriptedSource({
      enabled: true,
      servers: { [ECHO_SERVER]: echoConfig({ args: [serverPath] }) },
    });
    const session = createMcpSession({
      port,
      source: scripted.source,
      connectOptions: { workingDirectory: root },
      trackStartup: (promise) => promise,
    });
    cleanups.push(async () => {
      session.close();
      await port.close();
      await rm(root, { recursive: true, force: true });
    });

    await session.start();

    // ② 工具目录：会话视图里出现真实 server 报出来的工具。
    const descriptor = await vi.waitFor(
      () => {
        const ping = session
          .read()
          .tools.find((entry) => entry.serverName === ECHO_SERVER && entry.toolName === "ping");
        expect(ping).toBeDefined();
        return ping as McpToolDescriptor;
      },
      { timeout: 20_000 },
    );
    expect(descriptor.inputSchema).toBeDefined();

    // 注册表投影：与 runtime 用的是同一个函数与同一份视图。
    const registry = createToolRegistry();
    const registered = registerMcpTools(registry, port, session.read().tools, {
      resolveLiveDescriptor: (entry, signal) => session.resolve(entry, signal),
    });
    expect(registered).toContain("mcp__echo__ping");

    // ③ 执行期准入：live 解析给出真实定义，checkTarget 无原因。
    const resolved = await session.resolve(descriptor);
    if ("unavailableReason" in resolved) throw new Error(resolved.unavailableReason);
    expect(resolved.descriptor.toolName).toBe("ping");
    expect(resolved.checkTarget()).toBeUndefined();

    // 真实 tools/call 往返。
    const result = await port.callTool({
      serverName: ECHO_SERVER,
      toolName: "ping",
      arguments: {},
    });
    expect(textOf(result)).toBe("pong");

    // ① 配置快照变化：关掉这个 server → 会话对账 → 工具离开视图。
    scripted.publish({
      enabled: true,
      servers: { [ECHO_SERVER]: echoConfig({ args: [serverPath], enabled: false }) },
    });
    await vi.waitFor(() => expect(session.read().tools).toHaveLength(0), { timeout: 20_000 });

    // 视图变化后按 runtime 的同一顺序重投影：先注销旧集合，再注册新视图。
    for (const name of registered) registry.unregister(name);
    const afterDisable = registerMcpTools(registry, port, session.read().tools, {
      resolveLiveDescriptor: (entry, signal) => session.resolve(entry, signal),
    });
    expect(afterDisable).toHaveLength(0);
    expect(registry.get("mcp__echo__ping")).toBeUndefined();

    // 执行期准入拒绝旧描述符，并给出「被用户关闭」这条固定原因。
    const rejected = await session.resolve(descriptor);
    expect("unavailableReason" in rejected && rejected.unavailableReason).toContain(
      "was disabled by the user",
    );
  });

  it("server 从未配置时不报工具，也不发起连接", async () => {
    const port = createMcpAdapter();
    const scripted = createScriptedSource({ enabled: true, servers: {} });
    const session = createMcpSession({
      port,
      source: scripted.source,
      connectOptions: {},
      trackStartup: (promise) => promise,
    });
    cleanups.push(async () => {
      session.close();
      await port.close();
    });

    await session.start();
    expect(session.read().tools).toHaveLength(0);

    const resolved = await session.resolve({
      serverName: "missing",
      toolName: "ping",
      inputSchema: { type: "object" },
    });
    expect("unavailableReason" in resolved && resolved.unavailableReason).toContain(
      "No MCP server in this session provides it",
    );
  });
});
