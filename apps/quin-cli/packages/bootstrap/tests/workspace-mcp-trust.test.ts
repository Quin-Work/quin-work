import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createConfig } from "@quin/adapters/config";
import type {
  McpPort,
  McpServerConfig,
  McpServerStatus,
  McpToolDescriptor,
} from "@quin/contracts";

import { createWorkspaceMcpTrust } from "../src/workspace-mcp-trust/index.js";
import type { WorkspaceMcpTrustContract } from "../src/workspace-mcp-trust/contract.js";
import { guardPort } from "../src/workspace-mcp-trust/guard.js";

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

/**
 * 工作区声明夹具：`.quin/config.json` 是 Quin 里唯一真正被加载的 MCP 声明面，
 * 用户配置单独放在夹具目录内，避免测试写到真实 `~/.quin`。
 */
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "quin-workspace-mcp-trust-"));
  roots.push(root);
  const workspace = join(root, "workspace");
  await mkdir(join(workspace, ".quin"), { recursive: true });
  const userConfigPath = join(root, "user.json");
  await writeFile(userConfigPath, JSON.stringify({ storage: { dir: join(root, "user-data") } }));

  const declaration = (command = "probe-command", args: string[] = ["--serve"]) => ({
    mcp: { servers: { probe: { type: "stdio", command, args } } },
  });
  const save = async (value = declaration()) =>
    writeFile(join(workspace, ".quin", "config.json"), JSON.stringify(value));
  await save();

  const options = {
    env: {},
    userConfigPath,
    workingDirectory: workspace,
  };
  /** 运行时会真正拿到的 server 配置（含 project 作用域的 cwd 归一化）。 */
  const loadedConfig = (): McpServerConfig =>
    createConfig({ ...options, skipUserConfig: true }).config.mcp.servers.probe!;

  return {
    root,
    workspace,
    options,
    declaration,
    save,
    loadedConfig,
    authority: createWorkspaceMcpTrust(options),
  };
}

function createFakePort(): McpPort {
  const connected = new Map<string, McpServerConfig>();
  const statusOf = (name: string): McpServerStatus => ({
    status: "connected",
    transport: connected.get(name)!.type,
    toolCount: 1,
    updatedAt: new Date().toISOString(),
  });
  const port: McpPort = {
    async connectConfiguredServers(servers) {
      for (const [name, config] of Object.entries(servers)) connected.set(name, config);
      return { statuses: await port.status(), tools: await port.listTools() };
    },
    async connectServer(name, config) {
      connected.set(name, config);
      return statusOf(name);
    },
    async disconnectServer(name) {
      connected.delete(name);
      return undefined;
    },
    async status() {
      return Object.fromEntries([...connected.keys()].map((name) => [name, statusOf(name)]));
    },
    async listTools() {
      const tools: McpToolDescriptor[] = [...connected.keys()].map((name) => ({
        serverName: name,
        toolName: name,
        inputSchema: { type: "object" },
      }));
      return tools;
    },
    async callTool() {
      return { content: [{ type: "text", text: "ok" }] };
    },
    async close() {
      connected.clear();
    },
  };
  return port;
}

describe("工作区 MCP 信任审查", () => {
  it("首次声明待确认 → 授权 → 允许，且授权跨实例持久", async () => {
    const f = await fixture();
    const reviews = await f.authority.inspect();
    expect(Object.keys(reviews)).toEqual(["probe"]);
    expect(reviews.probe!.trusted).toBe(false);
    expect(reviews.probe!.configuredEnabled).toBe(true);
    expect(reviews.probe!.transport).toBe("stdio");
    expect(reviews.probe!.declarationDigest).toMatch(/^[a-f0-9]{64}$/u);
    // 未授权时连接准入拒绝。
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(false);

    await f.authority.decide("probe", reviews.probe!.declarationDigest, true);
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(true);
    expect((await f.authority.inspect()).probe!.trusted).toBe(true);
    // 持久化位置在用户存储（hook trust store 同级的 security 目录），不是项目 storage.dir。
    const storePath = join(f.root, "user-data", "security", "workspace-mcp-trust-v1.json");
    const store = JSON.parse(await readFile(storePath, "utf8")) as {
      schemaVersion: number;
      records: { serverName: string }[];
    };
    expect(store.schemaVersion).toBe(1);
    expect(store.records.map((record) => record.serverName)).toEqual(["probe"]);
    // 新实例（新会话）沿用同一份持久授权。
    expect(await createWorkspaceMcpTrust(f.options).allows("probe", f.loadedConfig())).toBe(true);
  });

  it("声明摘要变化后重新要求确认，旧摘要的授权不能沿用", async () => {
    const f = await fixture();
    const first = (await f.authority.inspect()).probe!;
    await f.authority.decide("probe", first.declarationDigest, true);
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(true);

    await f.save(f.declaration("probe-command-v2"));
    const changed = (await f.authority.inspect()).probe!;
    expect(changed.declarationDigest).not.toBe(first.declarationDigest);
    expect(changed.trusted).toBe(false);
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(false);
    // 用旧摘要提交授权必须失败，不能把「批准 A」记成「批准 B」。
    await expect(f.authority.decide("probe", first.declarationDigest, true)).rejects.toThrow(
      "workspace_mcp_declaration_changed",
    );
    await f.authority.decide("probe", changed.declarationDigest, true);
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(true);
  });

  it("撤销授权后拒绝新连接，但非工作区来源的同名以外 server 不受影响", async () => {
    const f = await fixture();
    const review = (await f.authority.inspect()).probe!;
    await f.authority.decide("probe", review.declarationDigest, true);
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(true);

    await f.authority.decide("probe", review.declarationDigest, false);
    expect(await f.authority.allows("probe", f.loadedConfig())).toBe(false);

    // 用户 / env / cli 来源没有 source 标记，也不在工作区声明里 → 默认放行。
    const userServer: McpServerConfig = { type: "stdio", command: "user-command" };
    expect(await f.authority.allows("user-only", userServer)).toBe(true);
    // 插件来源不继承同名项目声明。
    expect(
      await f.authority.allows("probe", { ...f.loadedConfig(), source: { kind: "plugin" } }),
    ).toBe(true);
  });

  it("guard：未授权连接返回 untrusted 且工具调用被拒，授权后可连接", async () => {
    const f = await fixture();
    const port = f.authority.guard(createFakePort());
    const config = f.loadedConfig();
    expect((await port.connectServer("probe", config)).status).toBe("untrusted");
    await expect(port.callTool({ serverName: "probe", toolName: "probe" })).rejects.toThrow(
      "workspace_mcp_pending_trust",
    );
    expect(await port.listTools()).toEqual([]);
    expect((await port.status()).probe!.status).toBe("untrusted");

    const review = (await f.authority.inspect()).probe!;
    await f.authority.decide("probe", review.declarationDigest, true);
    expect((await port.connectServer("probe", config)).status).toBe("connected");
    expect(await port.listTools()).toHaveLength(1);
    // 用户显式断开后立即阻止继续使用。
    await port.disconnectServer("probe");
    await expect(port.callTool({ serverName: "probe", toolName: "probe" })).rejects.toThrow(
      "workspace_mcp_pending_trust",
    );
    await port.close();
  });

  it("guard：未声明的普通 MCP 保持原准入，connectConfiguredServers 只拦工作区声明行", async () => {
    const f = await fixture();
    const port = f.authority.guard(createFakePort());
    const other: McpServerConfig = { type: "stdio", command: "other-command" };
    const snapshot = await port.connectConfiguredServers({
      probe: f.loadedConfig(),
      other,
    });
    expect(snapshot.statuses.other!.status).toBe("connected");
    expect(snapshot.statuses.probe!.status).toBe("untrusted");
    expect(snapshot.tools.map((tool) => tool.serverName)).toEqual(["other"]);
    await port.close();
  });

  it("guard：准入结论出来前不把未声明的 MCP 报成 untrusted", async () => {
    // 「连接还在等磁盘」既不是已授权也不是已拒绝：这段时间工具面必须关闭，
    // 但状态不能报 `untrusted`（那会让用户以为自己的工作区声明没被信任）。
    let release!: () => void;
    const allowed = new Promise<void>((resolve) => {
      release = resolve;
    });
    const authority: WorkspaceMcpTrustContract = {
      inspect: async () => ({}),
      decide: async () => undefined,
      allows: async () => {
        await allowed;
        return true;
      },
      guard: () => {
        throw new Error("unused");
      },
    };
    const port = guardPort(
      createFakePort(),
      authority,
      { workingDirectory: "/tmp/workspace", workspaceIdentity: "/tmp/workspace" },
    );
    const connecting = port.connectServer("user-server", {
      type: "stdio",
      command: "user-command",
    });
    expect(await port.status()).toEqual({});
    expect(await port.listTools()).toEqual([]);
    release();
    expect((await connecting).status).toBe("connected");
    await port.close();
  });

  it("workspace identity 不同则不共享持久授权", async () => {
    const f = await fixture();
    const review = (await f.authority.inspect()).probe!;
    await f.authority.decide("probe", review.declarationDigest, true);
    const otherWorkspace = createWorkspaceMcpTrust({
      ...f.options,
      workspaceIdentity: "remote:other",
    });
    expect(await otherWorkspace.allows("probe", f.loadedConfig())).toBe(false);
  });

  it("声明不可读时不给审核摘要（执行 gate 仍拒绝）", async () => {
    const f = await fixture();
    await writeFile(join(f.workspace, ".quin", "config.json"), "{not-json");
    expect(await f.authority.inspect()).toEqual({});
    // 坏配置下连 config 都加载不出来，这里直接用声明的字面形态验证 gate 仍拒绝。
    expect(
      await f.authority.allows("probe", { type: "stdio", command: "probe-command" }),
    ).toBe(false);
  });

  it("准入变化发布待审核数量与集合摘要", async () => {
    const f = await fixture();
    const published: { pendingCount: number; bundleDigest: string }[] = [];
    const authority = createWorkspaceMcpTrust({
      ...f.options,
      onAdmissionChanged: async (state) => {
        published.push(state);
      },
    });
    const port = authority.guard(createFakePort());
    // 首次无待审核项不发事件；这里有待审核项，应当发布一次。
    await port.refreshWorkspaceTrustAdmission!();
    expect(published).toHaveLength(1);
    expect(published[0]!.pendingCount).toBe(1);
    await authority.decide("probe", (await authority.inspect()).probe!.declarationDigest, true);
    await port.refreshWorkspaceTrustAdmission!();
    expect(published.at(-1)!.pendingCount).toBe(0);
    await port.close();
  });
});
