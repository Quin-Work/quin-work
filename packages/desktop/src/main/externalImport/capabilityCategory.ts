/**
 * 「Skill、MCP 连接器与插件」类目：把各外部来源映射到 settingsSync 的 agent 来源表，
 * 复用 settingsSync 的发现口径产出条目；导入由 renderer 调 settingsSyncService.importSelected 完成。
 * 没有映射的来源不注册 provider（registry 默认 notSupported）。
 *
 * 注册方式：provider 只导出数组，由 categoryRegistry.ts 统一 import 并 push，
 * 避免 provider 模块反向 import 注册表运行时造成循环依赖。
 */
import { stat } from "node:fs/promises";
import { basename, isAbsolute, join } from "node:path";
import type {
  ExternalImportCapabilityItem,
  ExternalImportSourceId,
  SettingsSyncAgent,
} from "@quin/shared";
import { resolveReasonixHome, scanExternalSyncCapabilities } from "@quin/services/node";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { isObjectRecord, readJsonFile, readTrimmedString } from "./sessionImportUtils.js";

/** 外部来源 → 提供能力的 settingsSync agent 列表；未列出的来源不提供能力类目。 */
export const EXTERNAL_SOURCE_SYNC_AGENTS: Partial<
  Record<ExternalImportSourceId, readonly SettingsSyncAgent[]>
> = {
  "claude-code": ["claudeCode"],
  codex: ["codexCli"],
  qoder: ["qode", "qodeCn"],
  trae: ["traeCn"],
  workbuddy: ["workbuddy"],
  reasonix: ["reasonix"],
};

/** 能力条目 key 的路径段归一化：反斜杠转正斜杠、去掉尾部斜杠，不改大小写。 */
export function normalizeCapabilitySourcePath(sourcePath: string): string {
  return sourcePath.replace(/\\/gu, "/").replace(/\/+$/u, "");
}

/**
 * Reasonix 插件 manifest 候选路径（按优先级从高到低），
 * 与 services/settings-sync/settingsSyncService.ts 的 findPluginManifestPath 顺序保持一致：
 * .quin-plugin → .claude-plugin → .codex-plugin → .workbuddy-plugin → .codebuddy-plugin → 根 reasonix-plugin.json。
 */
const REASONIX_PLUGIN_MANIFEST_CANDIDATES = [
  [".quin-plugin", "plugin.json"],
  [".claude-plugin", "plugin.json"],
  [".codex-plugin", "plugin.json"],
  [".workbuddy-plugin", "plugin.json"],
  [".codebuddy-plugin", "plugin.json"],
  ["reasonix-plugin.json"],
] as const;

/** Reasonix 插件 contributes 中 quin 已支持的键，其余键按不支持特性计数。 */
const REASONIX_SUPPORTED_CONTRIBUTES_KEYS = new Set(["skills", "commands", "mcpServers", "hooks"]);

/**
 * 在插件根目录按 settingsSync 的优先级探测 manifest，先检查先得。
 * 均不存在时返回 null（不 push 任何路径）。
 */
async function findReasonixPluginManifestPath(absRoot: string): Promise<string | null> {
  for (const segments of REASONIX_PLUGIN_MANIFEST_CANDIDATES) {
    const candidate = join(absRoot, ...segments);
    try {
      if ((await stat(candidate)).isFile()) {
        return candidate;
      }
    } catch {
      // 候选不存在则继续检查下一个
    }
  }
  return null;
}

/** 收集 Reasonix plugin-packages.json 中启用且根目录含 manifest 的插件 manifest 路径（按 root 去重）。 */
async function collectReasonixManifestPaths(home: string): Promise<string[]> {
  const parsed = await readJsonFile(join(home, "plugin-packages.json"));
  if (!parsed || !Array.isArray(parsed.plugins)) return [];
  const results: string[] = [];
  // 同一 root 的重复条目只处理一次，避免重复计入 skipped。
  const seenRoots = new Set<string>();
  for (const pkg of parsed.plugins) {
    if (!isObjectRecord(pkg) || pkg.enabled === false) continue;
    const root = readTrimmedString(pkg.root);
    if (!root) continue;
    // 绝对路径（含 Windows 盘符）直接用；相对路径相对 Reasonix home 解析。
    const absRoot = isAbsolute(root) ? root : join(home, root);
    if (seenRoots.has(absRoot)) continue;
    seenRoots.add(absRoot);
    const manifestPath = await findReasonixPluginManifestPath(absRoot);
    if (manifestPath) {
      results.push(manifestPath);
    }
  }
  return results;
}

/**
 * 统计 Reasonix 插件 manifest 中 quin 不支持的特性数：
 * - 仅当按优先级最终选中的 manifest 是根 `reasonix-plugin.json` 时才判定；
 * - 含 `runtime`（插件自带运行时代码）整条跳过；
 * - `contributes` 里有超出 skills/commands/mcpServers/hooks 之外的键，也记为不支持。
 * 这里只计数，不改写任何文件。
 */
async function countUnsupportedReasonixPluginFeatures(home: string): Promise<number> {
  let skipped = 0;
  for (const manifestPath of await collectReasonixManifestPaths(home)) {
    if (basename(manifestPath) !== "reasonix-plugin.json") continue;
    const manifest = await readJsonFile(manifestPath);
    if (!manifest) continue;
    const contributes = isObjectRecord(manifest.contributes) ? manifest.contributes : null;
    const unsupportedContributes = contributes
      ? Object.keys(contributes).filter((key) => !REASONIX_SUPPORTED_CONTRIBUTES_KEYS.has(key))
      : [];
    if (manifest.runtime || unsupportedContributes.length > 0) {
      skipped += 1;
    }
  }
  return skipped;
}

/**
 * 扫描某来源可导入的能力条目：委托 settingsSync 的发现函数，再映射为导入页条目。
 * 返回细分计数 `breakdown`（skills/mcp/plugins/commands）与不支持的条目数 `skipped`。
 */
export async function scanCapabilitiesForSource(params: {
  sourceId: ExternalImportSourceId;
  workspacePath?: string;
}): Promise<{
  items: ExternalImportCapabilityItem[];
  skipped: number;
  breakdown: Record<string, number>;
}> {
  const agents = EXTERNAL_SOURCE_SYNC_AGENTS[params.sourceId] ?? [];
  const breakdown = { skills: 0, mcp: 0, plugins: 0, commands: 0 };
  if (agents.length === 0) {
    return { items: [], skipped: 0, breakdown };
  }
  const candidates = await scanExternalSyncCapabilities({
    agents,
    ...(params.workspacePath ? { workspacePath: params.workspacePath } : {}),
  });
  const items: ExternalImportCapabilityItem[] = candidates.map((candidate) => {
    if (candidate.kind === "skill") breakdown.skills += 1;
    else if (candidate.kind === "mcp") breakdown.mcp += 1;
    else if (candidate.kind === "plugin") breakdown.plugins += 1;
    else breakdown.commands += 1;
    return {
      kind: "capability",
      key: `${candidate.kind}:${candidate.agent}:${normalizeCapabilitySourcePath(candidate.sourcePath)}`,
      capabilityKind: candidate.kind,
      name: candidate.name,
      sourcePath: candidate.sourcePath,
      sourceScope: candidate.sourceScope,
      syncAgent: candidate.agent,
      targetScope: candidate.sourceScope,
      ...(candidate.version ? { version: candidate.version } : {}),
    };
  });
  const skipped =
    params.sourceId === "reasonix"
      ? await countUnsupportedReasonixPluginFeatures(resolveReasonixHome())
      : 0;
  return { items, skipped, breakdown };
}

/** 能力类目的 provider 列表（按来源映射表生成），由 categoryRegistry 统一注册。 */
export const capabilityCategoryProviders: ExternalImportCategoryProvider[] = (
  Object.keys(EXTERNAL_SOURCE_SYNC_AGENTS) as ExternalImportSourceId[]
).map((sourceId) => ({
  sourceId,
  category: "capabilities" as const,
  async scan(context) {
    return scanCapabilitiesForSource({
      sourceId,
      ...(context.workspacePath ? { workspacePath: context.workspacePath } : {}),
    });
  },
}));
