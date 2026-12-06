import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { z } from "zod";

import { createConfig, type ConfigResult } from "@quin/adapters/config";
import { inspectWorkspacePluginRoot, workspacePluginRootKey } from "@quin/adapters/plugins";
import { resolveWorkspaceHookTrustStorePath } from "@quin/adapters/storage";
import type { Logger, WorkspacePluginCandidate, WorkspacePluginDiscovery } from "@quin/contracts";
import { atomicWritePrivateTextFile, withFileLock } from "@quin/shared/node";

import type {
  WorkspacePluginTrustReasonCode,
  WorkspacePluginTrustTarget,
} from "./contract.js";

export type { WorkspacePluginTrustContract, WorkspacePluginTrustReasonCode } from "./contract.js";

// ============================================================
// 项目目录插件信任（规格：文档「项目目录插件信任」）。
// 项目 `.quin/config.json` 的 `plugins.dirs` 只产生候选；只有用户在设置页逐个信任、
// 记录写进用户域存储后，插件发现才会启用它。记录键是 workspace identity（与 Hook / MCP
// 信任同一口径）+ 插件根相对路径 + 声明摘要。仓库文件不能写入或伪造这里的记录。
//
// Quin 差异：上游用 `resolveWorkspaceHookTrustIdentityForWorkspace`（含远程 host 命名空间与
// 受管 worktree 归一）；Quin 没有该 resolver，identity 沿用既有 Hook / MCP 信任的口径
// —— `workspaceIdentity?.trim() || workingDirectory`。引入归一后本模块要随之同步。
// ============================================================

const STORE_NAME = "workspace-plugin-trust-v1.json";
const DIGEST_PATTERN = /^[a-f0-9]{64}$/u;

const recordSchema = z
  .object({
    workspaceIdentity: z.string().min(1),
    pluginRoot: z.string().min(1),
    declarationDigest: z.string().regex(DIGEST_PATTERN),
    grantedAt: z.string().datetime(),
  })
  .strict();
const storeSchema = z
  .object({ schemaVersion: z.literal(1), records: z.array(recordSchema) })
  .strict();
type TrustRecord = z.infer<typeof recordSchema>;

type WorkspaceTarget = WorkspacePluginTrustTarget;

/** 与 Hook 信任存储同目录；项目配置不能改写用户存储根。 */
async function resolveStorePath(userConfigPath: string | undefined): Promise<string> {
  return join(
    dirname(await resolveWorkspaceHookTrustStorePath({ userConfigPath })),
    STORE_NAME,
  );
}

/** 与 Quin 的 Hook / MCP 信任同口径：自报 identity 优先，缺省退回工作目录。 */
function resolveTrustIdentity(target: WorkspaceTarget): string {
  return target.workspaceIdentity?.trim() || resolve(target.workingDirectory);
}

async function readRecords(path: string): Promise<TrustRecord[]> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return storeSchema.parse(JSON.parse(text)).records;
}

/**
 * 为插件发现准备项目目录候选与当前工作区的信任记录。没有候选时返回 undefined。
 * 存储读不出或损坏时按「没有信任」处理：候选仍展示为待信任，但都不会启用。
 */
export async function resolveWorkspacePluginDiscovery(
  input: WorkspaceTarget & { configResult: ConfigResult; logger?: Logger },
): Promise<WorkspacePluginDiscovery | undefined> {
  const roots = input.configResult.sources.plugins.dirs.workspace;
  if (roots.length === 0) return undefined;
  const workspaceRoot = resolve(input.workingDirectory);
  let trusted: WorkspacePluginDiscovery["trusted"] = [];
  try {
    const identity = resolveTrustIdentity(input);
    const records = await readRecords(
      await resolveStorePath(input.configResult.sources.user.path),
    );
    trusted = records
      .filter((record) => record.workspaceIdentity === identity)
      .map(({ pluginRoot, declarationDigest }) => ({ pluginRoot, declarationDigest }));
  } catch (error) {
    input.logger?.warn("Workspace plugin trust store unreadable; project plugins stay pending", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
  return {
    candidates: (
      await Promise.all(roots.map((root) => inspectCandidate(workspaceRoot, root)))
    ).filter((candidate): candidate is WorkspacePluginCandidate => candidate !== undefined),
    trusted,
    workspaceRoot,
  };
}

/**
 * 按磁盘当前内容为一个候选根预读声明摘要。
 *
 * Quin 差异：上游在发现内部（异步）现读现算，准入用的就是随后被解析的声明。Quin 的发现是
 * 同步链路（同步/异步两版共用同一 generator），只能在这里预读一次，发现侧做纯比对。
 * 因此「预读 → 同步加载」之间有一个极小的窗口；窗口内声明被改动时插件这一轮仍按旧摘要准入，
 * 下一次会话启动会因摘要不匹配回到待信任。
 *
 * 读失败或目录里没有可用 manifest 时返回 undefined：这种目录本来也加载不出插件，
 * 不给它造一个「待信任」条目（协议里的摘要必须是合法 sha256）。
 */
async function inspectCandidate(
  workspaceRoot: string,
  rootPath: string,
): Promise<WorkspacePluginCandidate | undefined> {
  try {
    const inspected = await inspectWorkspacePluginRoot({ rootPath, workspaceRoot });
    if (!inspected) return undefined;
    return {
      declarationDigest: inspected.declarationDigest,
      pluginRoot: inspected.pluginRoot,
      rootPath: resolve(rootPath),
    };
  } catch {
    // 单个候选读失败只让它不出现，不能拖垮整次发现。
    return undefined;
  }
}

/**
 * 写入或撤销一条信任。信任时在文件锁内重读项目配置与插件声明，摘要必须与用户在设置页
 * 看到的一致；声明在审核后又被改动就拒绝，避免「批准 A、执行 B」。撤销不要求摘要一致。
 */
export async function setWorkspacePluginTrust(
  input: WorkspaceTarget & {
    declarationDigest: string;
    pluginRoot: string;
    trusted: boolean;
    userConfigPath?: string;
  },
): Promise<{ accepted: boolean; reasonCode?: WorkspacePluginTrustReasonCode }> {
  const workingDirectory = resolve(input.workingDirectory);
  let identity: string;
  let path: string;
  try {
    identity = resolveTrustIdentity(input);
    path = await resolveStorePath(input.userConfigPath);
  } catch {
    return { accepted: false, reasonCode: "workspace_plugin_trust_unavailable" };
  }
  return withFileLock(path, async () => {
    if (input.trusted) {
      const config = createConfig({
        ...(input.env ? { env: input.env } : {}),
        ...(input.userConfigPath ? { userConfigPath: input.userConfigPath } : {}),
        workingDirectory,
      });
      const rootPath = config.sources.plugins.dirs.workspace.find(
        (root) => workspacePluginRootKey(workingDirectory, root) === input.pluginRoot,
      );
      const current = rootPath
        ? await inspectWorkspacePluginRoot({ rootPath, workspaceRoot: workingDirectory })
        : undefined;
      if (current?.declarationDigest !== input.declarationDigest)
        return { accepted: false, reasonCode: "workspace_plugin_declaration_changed" as const };
    }
    let records: TrustRecord[];
    try {
      records = await readRecords(path);
    } catch {
      // 损坏的存储不能被覆盖成只剩这一条；保留原文件让用户或支持人员排查。
      return { accepted: false, reasonCode: "workspace_plugin_trust_unavailable" as const };
    }
    // 同一插件根只保留最新一条：声明更新后重新信任会替换旧摘要，撤销删掉该根的全部记录。
    const next = records.filter(
      (record) => record.workspaceIdentity !== identity || record.pluginRoot !== input.pluginRoot,
    );
    if (input.trusted)
      next.push({
        declarationDigest: input.declarationDigest,
        grantedAt: new Date().toISOString(),
        pluginRoot: input.pluginRoot,
        workspaceIdentity: identity,
      });
    await atomicWritePrivateTextFile(path, JSON.stringify({ records: next, schemaVersion: 1 }));
    return { accepted: true };
  });
}
