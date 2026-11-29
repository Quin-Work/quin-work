import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { z } from "zod";

import {
  createConfig,
  QuinConfigFileSchema,
  type ConfigFactoryOptions,
} from "@quin/adapters/config";
import { resolveWorkspaceHookTrustStorePath } from "@quin/adapters/storage";
import type { McpServerConfig } from "@quin/contracts";
import { atomicWritePrivateTextFile, withFileLock } from "@quin/shared/node";

import type {
  WorkspaceMcpAdmissionUpdatedPayload,
  WorkspaceMcpTrustContract,
  WorkspaceMcpTrustReview,
} from "./contract.js";
import { displayConfig, executionConfig, hash } from "./digest.js";
import { guardPort, isWorkspaceMcpTrustPending, pendingWorkspaceMcpServerNames } from "./guard.js";

export { isWorkspaceMcpTrustPending, pendingWorkspaceMcpServerNames };

export type {
  WorkspaceMcpAdmissionUpdatedPayload,
  WorkspaceMcpTrustContract,
  WorkspaceMcpTrustGuardedPort,
  WorkspaceMcpTrustReview,
} from "./contract.js";

/**
 * 工作区 MCP 的独立声明文件（Quin 目录约定）。
 *
 * 与 hooks 侧不同：MCP 的独立声明在 `.quin/mcp.json`（`mcpServers` 键）。它**不是**
 * config-factory 的加载源——只有 config 文件里的 `mcp.servers` 会进入运行时；
 * 读它只是为了覆盖「用户在工作区看到的那份声明」，与上游 `.agents/mcp.json` 一一对应。
 */
const WORKSPACE_MCP_DECLARATION_FILE = "mcp.json";
const STORE_NAME = "workspace-mcp-trust-v1.json";

const recordSchema = z
  .object({
    workspaceIdentity: z.string().min(1),
    serverName: z.string().min(1),
    declarationDigest: z.string().regex(/^[a-f0-9]{64}$/u),
    grantedAt: z.string().datetime(),
  })
  .strict();
const storeSchema = z
  .object({ schemaVersion: z.literal(1), records: z.array(recordSchema) })
  .strict();
type TrustRecord = z.infer<typeof recordSchema>;
type Declaration = { config: McpServerConfig; sourcePaths: string[]; declarationDigest: string };

/**
 * 同一 Host 的用户存储是唯一授权 owner；项目 storage.dir 不能选择信任文件。
 *
 * 读工作区声明算精确摘要，`decide` 在锁内重读并原子写入，`allows` 在连接准入时重验，
 * `guard` 包住整个 MCP lease。未知、陈旧或损坏记录默认拒绝。
 */
export function createWorkspaceMcpTrust(
  options: ConfigFactoryOptions & {
    workingDirectory: string;
    workspaceIdentity?: string;
    onAdmissionChanged?: (state: WorkspaceMcpAdmissionUpdatedPayload) => Promise<void>;
  },
): WorkspaceMcpTrustContract {
  const workingDirectory = resolve(options.workingDirectory);
  const workspaceIdentity = options.workspaceIdentity?.trim() || workingDirectory;
  const requiredNames = new Set<string>();
  const storePath = async () =>
    join(
      dirname(
        await resolveWorkspaceHookTrustStorePath({
          userConfigPath: options.userConfigPath,
        }),
      ),
      STORE_NAME,
    );
  const digest = (name: string, config: McpServerConfig, sourcePaths: string[]) =>
    hash({
      version: 1,
      workspaceIdentity,
      workingDirectory,
      serverName: name,
      sourcePaths,
      config: executionConfig(config, workingDirectory),
    });
  async function discover(): Promise<Record<string, Declaration>> {
    const result = createConfig({ ...options, workingDirectory });
    if (result.sources.project.diagnostics.some((item) => item.severity === "error")) {
      throw new Error("workspace_mcp_config_unreadable");
    }
    const declarations: Record<string, Declaration> = {};
    for (const [name, config] of Object.entries(result.config.mcp.servers)) {
      if (result.sources.mcp.serverSources[name] !== "project") continue;
      const sourcePaths = result.sources.project.paths;
      declarations[name] = {
        config,
        sourcePaths,
        declarationDigest: digest(name, config, sourcePaths),
      };
    }
    // 设置目录按条目数选择来源；空 map 也要回退，但不能用 fallback 替换校验失败的项目条目。
    if (
      result.sources.project.mcpServerNames.length === 0 &&
      !result.sources.project.diagnostics.some((item) => item.code === "config_mcp_server_invalid")
    ) {
      const path = join(workingDirectory, ".quin", WORKSPACE_MCP_DECLARATION_FILE);
      const raw = await readJson(path);
      if (raw !== undefined) {
        const object = z
          .object({ mcpServers: z.record(z.string(), z.unknown()).optional() })
          .parse(raw);
        for (const [name, value] of Object.entries(object.mcpServers ?? {})) {
          const source = result.sources.mcp.serverSources[name];
          if (source && source !== "project") continue;
          // 坏邻项不得拖垮列表；仍记住工作区来源，不能把校验失败误当成用户可信配置。
          requiredNames.add(name);
          const parsed = QuinConfigFileSchema.safeParse({ mcp: { servers: { [name]: value } } });
          if (!parsed.success) continue;
          const config = parsed.data.mcp!.servers![name]!;
          const sourcePaths = [path];
          declarations[name] = {
            config,
            sourcePaths,
            declarationDigest: digest(name, config, sourcePaths),
          };
        }
      }
    }
    for (const name of Object.keys(declarations)) requiredNames.add(name);
    return declarations;
  }
  async function records(path?: string): Promise<TrustRecord[]> {
    const raw = await readJson(path ?? (await storePath()));
    return raw === undefined ? [] : storeSchema.parse(raw).records;
  }
  const matches = (record: TrustRecord, name: string, value: string) =>
    record.workspaceIdentity === workspaceIdentity &&
    record.serverName === name &&
    record.declarationDigest === value;
  async function inspect(): Promise<Record<string, WorkspaceMcpTrustReview>> {
    let declarations: Record<string, Declaration>;
    try {
      declarations = await discover();
    } catch {
      // 读取失败没有可批准的声明；执行 gate 仍拒绝，不能连带中断用户/插件 MCP 列表。
      return {};
    }
    if (Object.keys(declarations).length === 0) return {};
    let trusted: TrustRecord[] = [];
    try {
      trusted = await records();
    } catch {
      /* 损坏存储不能把已有声明显示成可信。 */
    }
    return Object.fromEntries(
      Object.entries(declarations).map(([name, entry]) => [
        name,
        {
          declarationDigest: entry.declarationDigest,
          configuredEnabled: entry.config.enabled !== false,
          transport: entry.config.type,
          sourcePaths: entry.sourcePaths,
          display: displayConfig(entry.config, workingDirectory),
          trusted: trusted.some((record) => matches(record, name, entry.declarationDigest)),
        },
      ]),
    );
  }
  async function allows(name: string, config: McpServerConfig): Promise<boolean> {
    // 只处理直接工作区配置。插件及 Host 内建 MCP 不继承同名项目声明。
    // Quin 的运行时来源只有 plugin / builtin 两种（见 McpServerRuntimeSource）；
    // 用户、env、cli 来源不带 source，靠"当前工作区没有同名声明"放行。
    if (config.source?.kind === "plugin" || config.source?.kind === "builtin") return true;
    try {
      const entry = (await discover())[name];
      if (!entry) return !requiredNames.has(name);
      if (
        entry.config.enabled === false ||
        digest(name, config, entry.sourcePaths) !== entry.declarationDigest
      )
        return false;
      return (await records()).some((record) => matches(record, name, entry.declarationDigest));
    } catch {
      return false;
    }
  }
  const authority: WorkspaceMcpTrustContract = {
    inspect,
    allows,
    async decide(name, declarationDigest, trusted) {
      const path = await storePath();
      await withFileLock(path, async () => {
        const entry = (await discover())[name];
        if (!entry || entry.declarationDigest !== declarationDigest)
          throw new Error("workspace_mcp_declaration_changed");
        const current = await records(path);
        const next = current.filter((record) => !matches(record, name, declarationDigest));
        if (trusted)
          next.push({
            workspaceIdentity,
            serverName: name,
            declarationDigest,
            grantedAt: new Date().toISOString(),
          });
        await atomicWritePrivateTextFile(path, JSON.stringify({ schemaVersion: 1, records: next }));
      });
    },
    guard: (port, signal) =>
      guardPort(
        port,
        authority,
        { workingDirectory, workspaceIdentity },
        signal,
        options.onAdmissionChanged,
      ),
  };
  return authority;
}

async function readJson(path: string): Promise<unknown | undefined> {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT")
      return undefined;
    throw error;
  }
}
