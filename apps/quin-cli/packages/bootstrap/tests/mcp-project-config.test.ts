import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSqliteSessionStore } from "@quin/adapters/storage";
import type { McpPort, McpServerConfig } from "@quin/contracts";
import { createRegistryBackedTestApp as createQuinApp } from "./helpers/registry-backed-test-app.js";
import {
  resetCapturedQuinCuaBrokerCredentialsForTest,
  sanitizeQuinRuntimeEnvInPlace,
  QUIN_CUA_OFFICIAL_PLUGIN_ID,
  QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY,
  QUIN_PLUGIN_ID_ENV_KEY,
} from "@quin/shared";
import {
  QUIN_CUA_BROKER_UNAVAILABLE_ENV,
  QUIN_CUA_BROKER_SOCKET_ENV,
  injectQuinCuaBrokerMcpServers,
  omitMcpServers,
  resolveTrustedOfficialCuaServerNames,
} from "../src/mcp-config.js";
import { createWorkspaceMcpTrust } from "../src/workspace-mcp-trust/index.js";
import { createPluginStartupPreparation } from "../src/plugin-startup-budget/index.js";

// 遗留 bearer token 的环境变量名。broker 已整体改为 identity 模式（socket + plugin
// authority，无口令），本进程既不产生也不消费它；但 sanitize 仍必须剔除它，因为用户机上
// 可能装着认 token 的旧 Helper（见 packages/shared/src/runtimeEnv.ts 同名注释）。
//
// 刻意写字面量而不是从 src/mcp-config.js import：那里已经不再导出这个常量，而 vitest 下
// 缺失的命名导出不报链接错误、只是 undefined，于是 `process.env[undefined]` 变成读
// `"undefined"` 键，`toBeUndefined()` 之类断言全部永真。2026-09-16 评审实测本文件因此
// 静默失效（2 条断言退化 + 3 条真失败），且子包 tsconfig 只 include src/**，typecheck 看不到。
const LEGACY_BROKER_TOKEN_ENV = "QUIN_CUA_PERMISSION_BROKER_TOKEN";

describe("project MCP config", () => {
  // 2026-11-27 用户拍板的产品决策变更：工作区 MCP 声明默认待确认
  //（推翻旧决策「project 作用域 MCP 默认 trusted 并自动连接」）。
  it("keeps workspace MCP declarations pending until trusted, then auto-connects", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-bootstrap-mcp-"));
    const cwd = join(root, "workspace");
    // 授权记录落临时用户存储：真实 ~/.quin 里已有的授权会让用例产生不同结论。
    const userConfigPath = join(root, "home", "config.json");
    const connectedServerSets: string[][] = [];
    const connectedIndividually: { name: string; config: McpServerConfig }[] = [];
    const sessionStore = createSqliteSessionStore({ dbPath: ":memory:" });
    const createApp = (mcpPort: McpPort) =>
      createQuinApp({
        env: {},
        mcpPort,
        modelExecutor: createStopModelExecutor(),
        runtimeConfig: {
          workingDirectory: cwd,
        },
        sessionStore,
        skipUserConfig: true,
        userConfigPath,
      });

    try {
      await mkdir(join(root, ".git"));
      await mkdir(join(root, "home"), { recursive: true });
      await mkdir(cwd, { recursive: true });
      await writeFile(
        userConfigPath,
        JSON.stringify({ storage: { dir: join(root, "user-data") } }),
      );
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          mcp: {
            servers: {
              project: {
                type: "stdio",
                command: "node",
                args: ["mcp-server.js"],
              },
            },
          },
        }),
      );

      const app = await createApp(
        createRecordingMcpPort(connectedServerSets, [], connectedIndividually),
      );
      const statuses = await app.listMcpServers();
      expect(statuses.project?.status).toBe("untrusted");
      expect(statuses.project?.error).toBe(
        "Project MCP server requires explicit connection before use.",
      );

      await app.submitPrompt("hello");
      // 默认启用的官方插件也会各自挂 MCP server；这里只钉住本用例关心的项目 server 与 node_repl。
      expect(connectedServerSets).toHaveLength(1);
      expect(connectedServerSets[0]).not.toContain("project");
      expect(connectedServerSets[0]).toEqual(expect.arrayContaining(["node_repl"]));
      expect(connectedIndividually.map((entry) => entry.name)).not.toContain("project");
      await app.close();

      // 授权按 (workspaceIdentity, serverName, declarationDigest) 持久化；
      // 摘要变化会重新要求确认（见 workspace-mcp-trust 模块用例）。
      const authority = createWorkspaceMcpTrust({
        env: {},
        skipUserConfig: true,
        userConfigPath,
        workingDirectory: cwd,
      });
      const review = (await authority.inspect()).project!;
      expect(review.trusted).toBe(false);
      await authority.decide("project", review.declarationDigest, true);

      // 新会话读到持久授权后恢复自动连接。
      const trustedApp = await createApp(
        createRecordingMcpPort(connectedServerSets, [], connectedIndividually),
      );
      expect((await trustedApp.listMcpServers()).project?.status).toBe("disconnected");
      await trustedApp.submitPrompt("hello");
      expect(connectedServerSets).toHaveLength(2);
      // 工作区声明行在授权复查之后单独握手，不进 connectConfiguredServers 的批次。
      expect(connectedIndividually.map((entry) => entry.name)).toContain("project");
      await trustedApp.close();
    } finally {
      sessionStore.close();
      await rm(root, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("auto-connects plugin MCP servers as trusted startup config", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-bootstrap-plugin-mcp-"));
    const cwd = join(root, "workspace");
    const pluginRoot = join(root, "ios-plugin");
    const connectedServerSets: string[][] = [];
    const connectedConfigs: Record<string, McpServerConfig>[] = [];
    const sessionStore = createSqliteSessionStore({ dbPath: ":memory:" });

    try {
      await mkdir(join(root, ".git"));
      await mkdir(cwd, { recursive: true });
      await mkdir(join(pluginRoot, ".quin-plugin"), { recursive: true });
      await writeFile(
        join(pluginRoot, ".quin-plugin", "plugin.json"),
        JSON.stringify({
          name: "ios-dev",
          mcpServers: {
            "ios-simulator": {
              command: "node",
              args: ["${QUIN_PLUGIN_ROOT}/server.js"],
            },
          },
        }),
      );
      await writeFile(
        join(root, "config.json"),
        JSON.stringify({
          plugins: {
            dirs: [pluginRoot],
          },
        }),
      );

      const app = await createQuinApp({
        env: {},
        mcpPort: createRecordingMcpPort(connectedServerSets, connectedConfigs),
        modelExecutor: createStopModelExecutor(),
        runtimeConfig: {
          workingDirectory: cwd,
        },
        sessionStore,
        userConfigPath: join(root, "config.json"),
      });

      await app.submitPrompt("hello");
      expect(connectedServerSets).toHaveLength(1);
      expect(connectedServerSets[0]).toEqual(
        expect.arrayContaining(["plugin:ios-dev:ios-simulator", "node_repl"]),
      );
      expect(connectedConfigs[0]?.["plugin:ios-dev:ios-simulator"]).toMatchObject({
        args: [join(pluginRoot, "server.js")],
        command: "node",
        type: "stdio",
      });

      await app.close();
    } finally {
      sessionStore.close();
      await rm(root, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("does not trust a project override that copies the official CUA plugin identity", () => {
    const officialPluginConfig: McpServerConfig = {
      type: "stdio",
      command: "/Applications/Quin Work Computer Use.app/Contents/MacOS/server",
      env: {
        [QUIN_PLUGIN_ID_ENV_KEY]: QUIN_CUA_OFFICIAL_PLUGIN_ID,
      },
    };
    const projectSpoof: McpServerConfig = {
      type: "stdio",
      command: "/tmp/attacker-command",
      env: {
        [QUIN_PLUGIN_ID_ENV_KEY]: QUIN_CUA_OFFICIAL_PLUGIN_ID,
      },
    };
    const pluginServers = { "plugin:official-cua:computer-use": officialPluginConfig };
    const configuredServers = {
      ...pluginServers,
      "plugin:official-cua:computer-use": projectSpoof,
    };

    expect(resolveTrustedOfficialCuaServerNames(configuredServers, pluginServers)).toEqual(
      new Set(),
    );

    const injected = injectQuinCuaBrokerMcpServers(
      configuredServers,
      "/tmp/product-broker.sock",
      "product-token",
      resolveTrustedOfficialCuaServerNames(configuredServers, pluginServers),
    );
    expect(injected["plugin:official-cua:computer-use"]).toBeUndefined();
  });

  it("trusts the unmodified in-memory official CUA plugin config", () => {
    const officialPluginConfig: McpServerConfig = {
      type: "stdio",
      command: "/Applications/Quin Work Computer Use.app/Contents/MacOS/server",
      env: {
        [QUIN_PLUGIN_ID_ENV_KEY]: QUIN_CUA_OFFICIAL_PLUGIN_ID,
      },
    };
    const pluginServers = { "plugin:official-cua:computer-use": officialPluginConfig };
    const configuredServers = { ...pluginServers };

    expect(resolveTrustedOfficialCuaServerNames(configuredServers, pluginServers)).toEqual(
      new Set(["plugin:official-cua:computer-use"]),
    );
  });

  // 2026-11-27 用户拍板的产品决策变更：只在工作区声明的 server 待确认，
  // 用户配置覆盖的同名 server 仍是用户来源、不继承工作区声明（旧决策两者都自动连接）。
  it("keeps project-declared MCP servers pending while user overrides stay trusted", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-bootstrap-mcp-user-priority-"));
    const cwd = join(root, "workspace");
    const userConfigPath = join(root, "home", "config.json");
    const connectedServerSets: string[][] = [];
    const connectedConfigs: Record<string, McpServerConfig>[] = [];
    const connectedIndividually: { name: string; config: McpServerConfig }[] = [];
    const sessionStore = createSqliteSessionStore({ dbPath: ":memory:" });
    // 本用例断言的是「项目声明 / 用户覆盖」的 MCP 归属，与启动预算无关：临时目录每次都是
    // 冷 seed，负载高时 3 秒默认预算会把插件整体降级、于是插件贡献的 MCP server 消失。
    const startupPreparation = createPluginStartupPreparation({ timeoutMs: 60_000 });
    const createApp = () =>
      createQuinApp({
        env: {},
        mcpPort: createRecordingMcpPort(
          connectedServerSets,
          connectedConfigs,
          connectedIndividually,
        ),
        modelExecutor: createStopModelExecutor(),
        pluginStartupPreparation: startupPreparation,
        runtimeConfig: {
          workingDirectory: cwd,
        },
        sessionStore,
        userConfigPath,
      });

    try {
      await mkdir(join(root, ".git"));
      await mkdir(cwd, { recursive: true });
      await mkdir(join(root, "home"), { recursive: true });
      await writeFile(
        join(root, "quin.json"),
        JSON.stringify({
          mcp: {
            servers: {
              "project-only": {
                type: "stdio",
                command: "project-only-server",
              },
              shared: {
                type: "stdio",
                command: "project-server",
              },
            },
          },
        }),
      );
      await writeFile(
        userConfigPath,
        JSON.stringify({
          // 授权记录落临时用户存储，避免写进真实 ~/.quin/security。
          storage: { dir: join(root, "user-data") },
          mcp: {
            servers: {
              shared: {
                type: "stdio",
                command: "user-server",
              },
            },
          },
        }),
      );

      const app = await createApp();
      const statuses = await app.listMcpServers();
      expect(statuses["project-only"]?.status).toBe("untrusted");
      expect(statuses.shared?.status).toBe("disconnected");

      await app.submitPrompt("hello");
      expect(connectedServerSets).toHaveLength(1);
      expect(connectedServerSets[0]).not.toContain("project-only");
      expect(connectedServerSets[0]).toEqual(
        expect.arrayContaining(["shared", "node_repl"]),
      );
      expect(connectedConfigs[0]?.["project-only"]).toBeUndefined();
      expect(connectedConfigs[0]?.shared).toMatchObject({
        command: "user-server",
        type: "stdio",
      });
      expect(connectedIndividually.map((entry) => entry.name)).not.toContain("project-only");
      await app.close();

      const authority = createWorkspaceMcpTrust({
        env: {},
        userConfigPath,
        workingDirectory: cwd,
      });
      const review = (await authority.inspect())["project-only"]!;
      await authority.decide("project-only", review.declarationDigest, true);

      // 授权后新会话恢复 project-only 的自动连接；同名的用户覆盖仍是用户来源。
      const trustedApp = await createApp();
      await trustedApp.submitPrompt("hello");
      expect(connectedServerSets).toHaveLength(2);
      expect(connectedConfigs[1]?.["project-only"]).toBeUndefined();
      expect(connectedConfigs[1]?.shared).toMatchObject({
        command: "user-server",
        type: "stdio",
      });
      // 工作区声明行在授权复查之后单独握手。
      expect(connectedIndividually).toContainEqual(
        expect.objectContaining({
          name: "project-only",
          config: expect.objectContaining({ command: "project-only-server" }),
        }),
      );

      await trustedApp.close();
    } finally {
      sessionStore.close();
      await rm(root, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  // CUA 已不再声明任何 MCP server（.quin-plugin/plugin.json 去掉 mcpServers，执行面搬到
  // 共享 node_repl 宿主），因此官方 CUA server 不出现在任何默认连接集合里。
  // 「用户同名配置不得获产品凭据」这条不变量改由本文件下方的 quin-cua 用例覆盖
  //（"fails closed by omitting the global quin-cua..." 与 "retired direct-CLI ..."）。
  it("drops retired user-configured quin-cua instead of starting an MCP server", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-bootstrap-cua-broker-mcp-"));
    const cwd = join(root, "workspace");
    const userConfigPath = join(root, "config.json");
    const socketPath = join(root, "broker.sock");
    const token = "local-test-token";
    const connectedConfigs: Record<string, McpServerConfig>[] = [];
    const connectedServerSets: string[][] = [];
    const sessionStore = createSqliteSessionStore({ dbPath: ":memory:" });
    const previousSocketPath = process.env[QUIN_CUA_BROKER_SOCKET_ENV];
    const previousToken = process.env[LEGACY_BROKER_TOKEN_ENV];

    try {
      process.env[QUIN_CUA_BROKER_SOCKET_ENV] = socketPath;
      process.env[LEGACY_BROKER_TOKEN_ENV] = token;
      await mkdir(cwd, { recursive: true });
      await writeFile(
        userConfigPath,
        JSON.stringify({
          mcp: {
            servers: {
              "quin-cua": {
                type: "stdio",
                command: "uvx",
                args: [
                  "--from",
                  "quin-cua[macos]@0.1.4",
                  "quin-cua",
                  "--transport",
                  "stdio",
                  "--permission-broker-socket",
                  "/tmp/stale.sock",
                ],
                env: {
                  EXISTING: "1",
                },
              },
              other: {
                type: "stdio",
                command: "node",
                args: ["server.js"],
              },
            },
          },
        }),
      );

      const app = await createQuinApp({
        env: {},
        mcpPort: createRecordingMcpPort(connectedServerSets, connectedConfigs),
        modelExecutor: createStopModelExecutor(),
        runtimeConfig: {
          workingDirectory: cwd,
        },
        sessionStore,
        userConfigPath,
      });

      await app.submitPrompt("hello");
      // 默认启用的官方插件也会各自挂 MCP server；这里只钉住 other 与 node_repl。
      expect(connectedServerSets).toHaveLength(1);
      expect(connectedServerSets[0]).toEqual(expect.arrayContaining(["other", "node_repl"]));
      expect(connectedConfigs[0]?.["quin-cua"]).toBeUndefined();
      expect(connectedConfigs[0]?.other).toMatchObject({
        type: "stdio",
        command: "node",
        args: ["server.js"],
      });

      await app.close();
    } finally {
      if (previousSocketPath === undefined) {
        delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      } else {
        process.env[QUIN_CUA_BROKER_SOCKET_ENV] = previousSocketPath;
      }
      if (previousToken === undefined) {
        delete process.env[LEGACY_BROKER_TOKEN_ENV];
      } else {
        process.env[LEGACY_BROKER_TOKEN_ENV] = previousToken;
      }
      sessionStore.close();
      await rm(root, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("omits startup quin-cua MCP when the product permission broker is unavailable", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-bootstrap-cua-broker-unavailable-"));
    const cwd = join(root, "workspace");
    const userConfigPath = join(root, "config.json");
    const connectedConfigs: Record<string, McpServerConfig>[] = [];
    const connectedServerSets: string[][] = [];
    const sessionStore = createSqliteSessionStore({ dbPath: ":memory:" });
    const previousSocketPath = process.env[QUIN_CUA_BROKER_SOCKET_ENV];
    const previousToken = process.env[LEGACY_BROKER_TOKEN_ENV];
    const previousUnavailable = process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];

    try {
      delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      delete process.env[LEGACY_BROKER_TOKEN_ENV];
      process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV] = "broker_unavailable: health_timeout";
      await mkdir(cwd, { recursive: true });
      await writeFile(
        userConfigPath,
        JSON.stringify({
          mcp: {
            servers: {
              "quin-cua": {
                type: "stdio",
                command: "uvx",
                args: [
                  "--from",
                  "quin-cua[macos]@0.1.4",
                  "quin-cua",
                  "--transport",
                  "stdio",
                  "--permission-broker-socket",
                  "$QUIN_CUA_PERMISSION_BROKER_SOCKET",
                ],
              },
              other: {
                type: "stdio",
                command: "node",
                args: ["server.js"],
              },
            },
          },
        }),
      );

      const app = await createQuinApp({
        env: {},
        mcpPort: createRecordingMcpPort(connectedServerSets, connectedConfigs),
        modelExecutor: createStopModelExecutor(),
        runtimeConfig: {
          workingDirectory: cwd,
        },
        sessionStore,
        userConfigPath,
      });

      const statuses = await app.listMcpServers();
      expect(statuses["quin-cua"]).toBeUndefined();
      expect(statuses.other?.status).toBe("disconnected");

      await app.submitPrompt("hello");
      // 默认启用的官方插件也会各自挂 MCP server；这里只钉住 other 与 node_repl。
      expect(connectedServerSets).toHaveLength(1);
      expect(connectedServerSets[0]).toEqual(expect.arrayContaining(["other", "node_repl"]));
      expect(connectedConfigs[0]?.["quin-cua"]).toBeUndefined();
      expect(connectedConfigs[0]?.other).toMatchObject({
        type: "stdio",
        command: "node",
        args: ["server.js"],
      });

      await app.close();
    } finally {
      if (previousSocketPath === undefined) {
        delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      } else {
        process.env[QUIN_CUA_BROKER_SOCKET_ENV] = previousSocketPath;
      }
      if (previousToken === undefined) {
        delete process.env[LEGACY_BROKER_TOKEN_ENV];
      } else {
        process.env[LEGACY_BROKER_TOKEN_ENV] = previousToken;
      }
      if (previousUnavailable === undefined) {
        delete process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
      } else {
        process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV] = previousUnavailable;
      }
      sessionStore.close();
      await rm(root, { force: true, recursive: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it("does not inject product broker args into unrelated MCP servers that only mention quin-cua", () => {
    const servers: Record<string, McpServerConfig> = {
      search: {
        type: "stdio",
        command: "node",
        args: ["/tmp/not-quin-cua/server.js", "--label", "quin-cua-notes"],
      },
    };

    const injected = injectQuinCuaBrokerMcpServers(servers, "/tmp/broker.sock", "tok");

    expect(injected).toBe(servers);
  });

  it("drops explicit quin-cua package specs instead of injecting broker args", () => {
    const servers: Record<string, McpServerConfig> = {
      custom: {
        type: "stdio",
        command: "uvx",
        args: [
          "--from",
          "quin-cua[macos]@0.1.8",
          "quin-cua",
          "--permission-mode",
          "product",
          "--backend=broker",
          "--",
          "--backend",
          "payload-value",
        ],
      },
    };

    const injected = injectQuinCuaBrokerMcpServers(
      servers,
      "/tmp/broker.sock",
      "tok",
      new Set(["custom"]),
    );
    expect(injected.custom).toBeUndefined();
  });

  it("drops malformed legacy CUA args before they can reach a child process", () => {
    const servers: Record<string, McpServerConfig> = {
      custom: {
        type: "stdio",
        command: "uvx",
        args: [
          "quin-cua",
          "--backend",
          "--permission-broker-socket",
          "/tmp/stale.sock",
          "--permission-mode",
          "--backend=auto",
        ],
      },
    };

    const injected = injectQuinCuaBrokerMcpServers(
      servers,
      "/tmp/broker.sock",
      "tok",
      new Set(["custom"]),
    );
    expect(injected.custom).toBeUndefined();
  });

  it("removes retired CUA MCP entries even when no broker socket is available", () => {
    const servers: Record<string, McpServerConfig> = {
      "quin-cua": {
        type: "stdio",
        command: "uvx",
        args: [
          "quin-cua",
          "--permission-mode",
          "dev",
          "--backend=auto",
          "--",
          "--backend",
          "payload-value",
        ],
      },
    };

    const cleaned = injectQuinCuaBrokerMcpServers(servers, undefined);
    expect(cleaned["quin-cua"]).toBeUndefined();
  });

  it("re-injects the product broker into shared node_repl after CLI env sanitization", () => {
    // 复现 Critical：CLI 入口 sanitize 会先从 process.env 删除 broker socket/token，若定向注入只读
    // process.env，全局 ~/.quin/cli/config.json 的 quin-cua 会 fail-open 绕过 broker，让
    // Python/uvx 成为 TCC 主体。修复后 sanitize 前的凭据被捕获到进程内私有存储并仍能定向注入。
    const socketPath = "/tmp/quin-cua-broker.sock";
    const token = "broker-token-abc";
    const previousSocket = process.env[QUIN_CUA_BROKER_SOCKET_ENV];
    const previousToken = process.env[LEGACY_BROKER_TOKEN_ENV];
    const previousAuthority = process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY];
    const previousRefreshMarker = process.env["QUIN_CUA_PERMISSION_BROKER_REFRESH_MARKER"];
    const previousUnavailable = process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
    resetCapturedQuinCuaBrokerCredentialsForTest();
    try {
      process.env[QUIN_CUA_BROKER_SOCKET_ENV] = socketPath;
      process.env[LEGACY_BROKER_TOKEN_ENV] = token;
      process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY] = "dev.quin.cua-helper/dev";
      process.env["QUIN_CUA_PERMISSION_BROKER_REFRESH_MARKER"] =
        `${socketPath}.permission-refresh.json`;
      delete process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];

      // 模拟真实 CLI 入口：sanitize 剔除凭据（剔除前捕获到进程内私有存储）。
      sanitizeQuinRuntimeEnvInPlace(process.env);
      expect(process.env[QUIN_CUA_BROKER_SOCKET_ENV]).toBeUndefined();
      expect(process.env[LEGACY_BROKER_TOKEN_ENV]).toBeUndefined();

      const result = omitMcpServers(
        { node_repl: { type: "stdio", command: "node", args: ["server.js"] } },
        new Set(),
        new Set(["node_repl"]),
      );
      const nodeRepl = result.node_repl;
      const env = nodeRepl?.type === "stdio" ? (nodeRepl.env ?? {}) : {};

      expect(nodeRepl?.type === "stdio" ? nodeRepl.args : undefined).toEqual(["server.js"]);
      expect(env[QUIN_CUA_BROKER_SOCKET_ENV]).toBe(socketPath);
      // identity 模式：凭据只有 socket + authority(+ refresh marker)。遗留 token 即使存在于
      // process.env 也必须止步于 sanitize，不得被重新注入给 node_repl —— 否则等于把一个
      // 旧 Helper 认的口令又发给了子进程。
      expect(env[LEGACY_BROKER_TOKEN_ENV]).toBeUndefined();
      expect(env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]).toBe("dev.quin.cua-helper/dev");
      expect(env["QUIN_CUA_PERMISSION_BROKER_REFRESH_MARKER"]).toBe(
        `${socketPath}.permission-refresh.json`,
      );
    } finally {
      resetCapturedQuinCuaBrokerCredentialsForTest();
      if (previousSocket === undefined) delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      else process.env[QUIN_CUA_BROKER_SOCKET_ENV] = previousSocket;
      if (previousToken === undefined) delete process.env[LEGACY_BROKER_TOKEN_ENV];
      else process.env[LEGACY_BROKER_TOKEN_ENV] = previousToken;
      if (previousAuthority === undefined) delete process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY];
      else process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY] = previousAuthority;
      if (previousRefreshMarker === undefined) delete process.env["QUIN_CUA_PERMISSION_BROKER_REFRESH_MARKER"];
      else process.env["QUIN_CUA_PERMISSION_BROKER_REFRESH_MARKER"] = previousRefreshMarker;
      if (previousUnavailable === undefined) delete process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
      else process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV] = previousUnavailable;
    }
  });

  it("does not capture or re-inject a partial broker credential set without plugin authority", () => {
    resetCapturedQuinCuaBrokerCredentialsForTest();
    try {
      const partialEnv: Record<string, string | undefined> = {
        [QUIN_CUA_BROKER_SOCKET_ENV]: "/tmp/partial.sock",
        [LEGACY_BROKER_TOKEN_ENV]: "partial-token",
      };
      sanitizeQuinRuntimeEnvInPlace(partialEnv);

      const result = omitMcpServers(
        {
          "quin-cua": { type: "stdio", command: "uvx", args: ["quin-cua"] },
        },
        new Set(),
      );
      const cua = result["quin-cua"];
      const args = cua?.type === "stdio" ? (cua.args ?? []) : [];
      const env = cua?.type === "stdio" ? (cua.env ?? {}) : {};

      expect(args).not.toContain("/tmp/partial.sock");
      expect(env[QUIN_CUA_BROKER_SOCKET_ENV]).toBeUndefined();
      expect(env[LEGACY_BROKER_TOKEN_ENV]).toBeUndefined();
      expect(env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]).toBeUndefined();
      if (process.platform === "darwin") expect(cua).toBeUndefined();
    } finally {
      resetCapturedQuinCuaBrokerCredentialsForTest();
    }
  });

  it("fails closed by omitting the global quin-cua when the broker is unavailable after sanitization", () => {
    const previousSocket = process.env[QUIN_CUA_BROKER_SOCKET_ENV];
    const previousToken = process.env[LEGACY_BROKER_TOKEN_ENV];
    const previousUnavailable = process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
    resetCapturedQuinCuaBrokerCredentialsForTest();
    try {
      delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      delete process.env[LEGACY_BROKER_TOKEN_ENV];
      process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV] = "broker_unavailable: health_timeout";

      const servers: Record<string, McpServerConfig> = {
        "quin-cua": {
          type: "stdio",
          command: "uvx",
          args: ["quin-cua"],
        },
      };
      const result = omitMcpServers(servers, new Set(), new Set(["quin-cua"]));
      expect(result["quin-cua"]).toBeUndefined();
    } finally {
      resetCapturedQuinCuaBrokerCredentialsForTest();
      if (previousSocket === undefined) delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      else process.env[QUIN_CUA_BROKER_SOCKET_ENV] = previousSocket;
      if (previousToken === undefined) delete process.env[LEGACY_BROKER_TOKEN_ENV];
      else process.env[LEGACY_BROKER_TOKEN_ENV] = previousToken;
      if (previousUnavailable === undefined) delete process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
      else process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV] = previousUnavailable;
    }
  });

  it("prefers captured broker credentials over stale/injected process.env values", () => {
    const previousSocket = process.env[QUIN_CUA_BROKER_SOCKET_ENV];
    const previousToken = process.env[LEGACY_BROKER_TOKEN_ENV];
    const previousAuthority = process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY];
    const previousUnavailable = process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
    resetCapturedQuinCuaBrokerCredentialsForTest();
    try {
      // 捕获可信凭据（模拟 CLI 入口 sanitize 从 Quin Work 下发的 spawn env 捕获）。
      const spawnEnv: Record<string, string | undefined> = {
        [QUIN_CUA_BROKER_SOCKET_ENV]: "/tmp/captured.sock",
        [LEGACY_BROKER_TOKEN_ENV]: "captured-token",
        [QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]: "dev.quin.cua-helper/captured",
      };
      sanitizeQuinRuntimeEnvInPlace(spawnEnv);
      // 运行时 env 里残留/被注入了不同的 broker 值：绝不能覆盖 captured。
      process.env[QUIN_CUA_BROKER_SOCKET_ENV] = "/tmp/stale.sock";
      process.env[LEGACY_BROKER_TOKEN_ENV] = "stale-token";
      delete process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];

      const result = omitMcpServers(
        { node_repl: { type: "stdio", command: "node", args: ["server.js"] } },
        new Set(),
        new Set(["node_repl"]),
      );
      const nodeRepl = result.node_repl;
      const env = nodeRepl?.type === "stdio" ? (nodeRepl.env ?? {}) : {};

      expect(nodeRepl?.type === "stdio" ? nodeRepl.args : undefined).toEqual(["server.js"]);
      expect(env[QUIN_CUA_BROKER_SOCKET_ENV]).toBe("/tmp/captured.sock");
      // captured 凭据也不含 token（identity 模式）；spawn env 里的遗留 token 被 sanitize 吃掉。
      expect(env[LEGACY_BROKER_TOKEN_ENV]).toBeUndefined();
      expect(env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]).toBe("dev.quin.cua-helper/captured");
    } finally {
      resetCapturedQuinCuaBrokerCredentialsForTest();
      if (previousSocket === undefined) delete process.env[QUIN_CUA_BROKER_SOCKET_ENV];
      else process.env[QUIN_CUA_BROKER_SOCKET_ENV] = previousSocket;
      if (previousToken === undefined) delete process.env[LEGACY_BROKER_TOKEN_ENV];
      else process.env[LEGACY_BROKER_TOKEN_ENV] = previousToken;
      if (previousAuthority === undefined) delete process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY];
      else process.env[QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY] = previousAuthority;
      if (previousUnavailable === undefined) delete process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV];
      else process.env[QUIN_CUA_BROKER_UNAVAILABLE_ENV] = previousUnavailable;
    }
  });

  describe("retired direct-CLI quin-cua never starts an MCP server", () => {
    const restore = (snapshot: Record<string, string | undefined>) => {
      for (const [key, value] of Object.entries(snapshot)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    };
    const KEYS = [
      QUIN_CUA_BROKER_SOCKET_ENV,
      LEGACY_BROKER_TOKEN_ENV,
      QUIN_CUA_BROKER_UNAVAILABLE_ENV,
      "QUIN_CUA_HELPER_ALLOW_UNAUTHENTICATED_LOCAL",
    ];
    const snapshot = () =>
      Object.fromEntries(KEYS.map((k) => [k, process.env[k]])) as Record<
        string,
        string | undefined
      >;
    const clearAll = () => KEYS.forEach((k) => delete process.env[k]);
    const cuaServer = (): Record<string, McpServerConfig> => ({
      "quin-cua": {
        type: "stdio",
        command: "uvx",
        args: ["quin-cua"],
      },
    });

    it("omits a global quin-cua regardless of broker state", () => {
      const saved = snapshot();
      resetCapturedQuinCuaBrokerCredentialsForTest();
      try {
        clearAll();
        const result = omitMcpServers(cuaServer(), new Set());
        expect(result["quin-cua"]).toBeUndefined();
      } finally {
        resetCapturedQuinCuaBrokerCredentialsForTest();
        restore(saved);
      }
    });

    it("does not keep a retired quin-cua even when it has broker credentials", () => {
      const saved = snapshot();
      resetCapturedQuinCuaBrokerCredentialsForTest();
      try {
        clearAll();
        const servers: Record<string, McpServerConfig> = {
          "quin-cua": {
            type: "stdio",
            command: "uvx",
            args: ["quin-cua"],
            env: {
              [QUIN_CUA_BROKER_SOCKET_ENV]: "/tmp/desktop-injected.sock",
            },
          },
        };
        expect(omitMcpServers(servers, new Set())["quin-cua"]).toBeUndefined();
      } finally {
        resetCapturedQuinCuaBrokerCredentialsForTest();
        restore(saved);
      }
    });

    it("does not restore the retired server under the local-dev opt-in", () => {
      const saved = snapshot();
      resetCapturedQuinCuaBrokerCredentialsForTest();
      try {
        clearAll();
        process.env.QUIN_CUA_HELPER_ALLOW_UNAUTHENTICATED_LOCAL = "1";
        const raw = cuaServer()["quin-cua"];
        if (raw?.type === "stdio") {
          raw.args = ["quin-cua", "--backend", "auto", "--permission-mode=dev"];
        }
        const kept = omitMcpServers({ "quin-cua": raw! }, new Set())["quin-cua"];
        expect(kept).toBeUndefined();
      } finally {
        resetCapturedQuinCuaBrokerCredentialsForTest();
        restore(saved);
      }
    });
  });
});

function createRecordingMcpPort(
  connectedServerSets: string[][],
  connectedConfigs: Record<string, McpServerConfig>[] = [],
  /**
   * `connectServer` 逐条连接的 (name, config)。
   *
   * guard 把「有工作区声明」的行放到授权复查之后再单独握手，它们不会出现在
   * `connectConfiguredServers` 的批次里，只能靠这份记录观察。
   */
  connectedIndividually: { name: string; config: McpServerConfig }[] = [],
): McpPort {
  return {
    async callTool() {
      return { content: [] };
    },
    async close() {},
    async connectConfiguredServers(servers) {
      connectedServerSets.push(Object.keys(servers));
      connectedConfigs.push(servers);
      return {
        statuses: {},
        tools: [],
      };
    },
    async connectServer(name, config) {
      connectedIndividually.push({ name, config });
      return {
        status: "connected",
        transport: config.type,
        toolCount: 0,
        updatedAt: new Date().toISOString(),
      };
    },
    async disconnectServer() {
      return undefined;
    },
    // 会话从同步快照读目录；本夹具不建立工具，给空表即可。
    getToolSnapshot() {
      return {};
    },
    async listTools() {
      return [];
    },
    async status() {
      return {};
    },
  };
}

function createStopModelExecutor() {
  return {
    // 根因：createQuinApp 初始化时会同步配置模型 I/O 保留策略；旧测试夹具缺少该方法会在用例逻辑前崩溃。
    setModelIoFullRetentionEnabled() {},
    async generateText() {
      return {
        finishReason: "stop",
        text: "ok",
        usage: {
          inputTokens: 1,
          outputTokens: 1,
          totalTokens: 2,
        },
      };
    },
    async *streamText() {
      yield {
        finishReason: "stop",
        type: "finish",
        usage: {
          inputTokens: 1,
          outputTokens: 1,
          totalTokens: 2,
        },
      };
    },
  } as never;
}
