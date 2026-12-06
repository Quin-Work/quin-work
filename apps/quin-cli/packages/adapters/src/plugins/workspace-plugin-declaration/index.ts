import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

import type {
  PluginManifest,
  PluginWorkspaceTrust,
  WorkspacePluginDiscovery,
} from "@quin/contracts";
import { QUIN_INLINE_PLUGIN_MARKETPLACE } from "@quin/contracts";

import { resolveInside } from "../helpers.js";
import { STANDARD_HOOKS_PATH } from "../hook-sources.js";
import { PLUGIN_MANIFEST_PATHS, parsePluginManifest } from "../manifest.js";
import type { PluginCandidate } from "../types.js";
import type { WorkspacePluginTextReader } from "./contract.js";

// ============================================================
// 项目目录插件的声明摘要（规格：文档「项目目录插件信任」）。
// 摘要覆盖插件清单与 Hook/MCP 声明文件的原文；这些文件任一变化，用户域信任记录就不再命中，
// 插件回到「待信任」。脚本、技能正文等其它文件不进入摘要。
// 会话启动准入与设置页信任写入共用本文件，保证两处对同一插件算出同一摘要。
// ============================================================

const DIGEST_VERSION = 1;
const MCP_DECLARATION_PATH = ".mcp.json";

export type { WorkspacePluginDeclarationContract, WorkspacePluginTextReader } from "./contract.js";

/** 插件根相对工作区目录的键，统一用 `/`；受管 worktree 与源仓库因此得到同一个键。 */
export function workspacePluginRootKey(workspaceRoot: string, rootPath: string): string {
  const key = relative(resolve(workspaceRoot), resolve(rootPath)).split(sep).join("/");
  return key === "" ? "." : key;
}

/**
 * 计算声明摘要。参与的文件：manifest、`hooks/hooks.json`、`.mcp.json`，以及 manifest 里
 * `hooks` / `mcpServers` 以路径形式引用的文件（越出插件根的路径与发现时一样被忽略）。
 * 内联在 manifest 里的 Hook/MCP 声明随 manifest 原文覆盖。缺失的文件记为 null，
 * 新增声明文件同样会改变摘要。
 */
export async function computeWorkspacePluginDeclarationDigest(input: {
  manifest: PluginManifest;
  manifestPath: string;
  pluginRoot: string;
  readText: WorkspacePluginTextReader;
  rootPath: string;
}): Promise<string> {
  const paths = new Set<string>([
    input.manifestPath,
    join(input.rootPath, STANDARD_HOOKS_PATH),
    join(input.rootPath, MCP_DECLARATION_PATH),
    ...referencedPaths(input.rootPath, input.manifest.hooks),
    ...referencedPaths(input.rootPath, input.manifest.mcpServers),
  ]);
  const files = await Promise.all(
    [...paths].map(async (path) => {
      const text = await input.readText(path);
      return {
        path: relative(input.rootPath, path).split(sep).join("/"),
        // 统一换行，避免同一份声明在不同 checkout 换行设置下摘要不同。
        text: text === undefined ? null : text.replace(/\r\n/gu, "\n"),
      };
    }),
  );
  // 排序不能依赖进程 locale：同一插件在不同语言设置下必须得到同一摘要。
  files.sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0));
  return createHash("sha256")
    .update(JSON.stringify({ version: DIGEST_VERSION, pluginRoot: input.pluginRoot, files }))
    .digest("hex");
}

/**
 * 直接读磁盘检查一个项目插件目录，供会话启动准入与信任写入重验摘要。
 * 目录里没有可用 manifest 时返回 undefined。
 */
export async function inspectWorkspacePluginRoot(input: {
  rootPath: string;
  workspaceRoot: string;
}): Promise<{ declarationDigest: string; pluginName: string; pluginRoot: string } | undefined> {
  const rootPath = resolve(input.rootPath);
  for (const relativePath of PLUGIN_MANIFEST_PATHS) {
    const manifestPath = join(rootPath, relativePath);
    const text = await readTextIfExists(manifestPath);
    if (text === undefined) continue;
    let manifest: PluginManifest;
    try {
      manifest = parsePluginManifest(JSON.parse(text));
    } catch {
      // 与发现一致：第一个存在的 manifest 无效时插件不可用，不回退到下一个目录。
      return undefined;
    }
    const pluginRoot = workspacePluginRootKey(input.workspaceRoot, rootPath);
    return {
      declarationDigest: await computeWorkspacePluginDeclarationDigest({
        manifest,
        manifestPath,
        pluginRoot,
        readText: readTextIfExists,
        rootPath,
      }),
      pluginName: manifest.name,
      pluginRoot,
    };
  }
  return undefined;
}

/**
 * 项目目录候选。用户已登记的同一目录按用户来源加载，不再要求项目信任
 * （导航到同一个目录的两种声明不该产生两个不能被识别的插件实例）。
 *
 * 摘要挂在候选上：Quin 的发现是同步链路，准入判定只做纯比对，不在这里读文件。
 */
export function candidatesOf(
  workspace: WorkspacePluginDiscovery | undefined,
  userCandidates: readonly PluginCandidate[],
): PluginCandidate[] {
  const userRoots = new Set(userCandidates.map((candidate) => candidate.rootPath));
  return (workspace?.candidates ?? [])
    .map((candidate) => ({ ...candidate, rootPath: resolve(candidate.rootPath) }))
    .filter((candidate) => !userRoots.has(candidate.rootPath))
    .map((candidate) => ({
      defaultEnabled: true,
      marketplace: QUIN_INLINE_PLUGIN_MARKETPLACE,
      rootPath: candidate.rootPath,
      source: "inline" as const,
      workspace: true,
      workspaceDeclarationDigest: candidate.declarationDigest,
      workspacePluginRoot: candidate.pluginRoot,
    }));
}

/**
 * 项目目录插件的信任状态：三元精确命中（插件根键 + 当前声明摘要）才算 trusted。
 *
 * 没有摘要的候选不会出现在 `workspacePlugins.candidates` 里（见 bootstrap 的 inspectCandidate：
 * 目录里没有可用 manifest 的插件本来就加载不了，也不该在协议里造一个非法摘要）。
 * 这里再兜一层：拿不到摘要就当普通候选，不产出信任状态。
 */
export function workspaceTrustOf(
  workspace: WorkspacePluginDiscovery | undefined,
  candidate: PluginCandidate,
): PluginWorkspaceTrust | undefined {
  const declarationDigest = candidate.workspaceDeclarationDigest;
  if (!candidate.workspace || !candidate.workspacePluginRoot || !declarationDigest) return undefined;
  const trusted =
    workspace?.trusted.some(
      (record) =>
        record.pluginRoot === candidate.workspacePluginRoot &&
        record.declarationDigest === declarationDigest,
    ) ?? false;
  return {
    declarationDigest,
    pluginRoot: candidate.workspacePluginRoot,
    state: trusted ? "trusted" : "pending",
  };
}

/** 读文本；文件不存在返回 undefined，其它错误向上抛。 */
export async function readTextIfExists(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return undefined;
    throw error;
  }
}

/**
 * manifest 里以路径形式声明 Hook/MCP 的文件。
 * MCP 加载按规范递归展开嵌套数组，这里必须同样展开：只看一层会漏掉嵌套引用的声明文件，
 * 改动后插件不会回到待信任。
 */
function referencedPaths(rootPath: string, spec: unknown): string[] {
  if (Array.isArray(spec)) return spec.flatMap((item) => referencedPaths(rootPath, item));
  if (typeof spec !== "string") return [];
  const path = resolveInside(rootPath, spec);
  return path ? [path] : [];
}
