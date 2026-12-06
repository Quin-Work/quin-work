import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  mkdir as mkdirAsync,
  readFile as readFileAsync,
  writeFile as writeFileAsync,
} from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { QUIN_OFFICIAL_PLUGIN_MARKETPLACE } from "@quin/contracts";

const BUNDLED_PARTITION_FILE = "bundled-marketplace.json";
const CDN_PARTITION_FILE = "cdn-marketplace.json";
const MERGED_MARKETPLACE_FILE = "marketplace.json";

interface BundledMarketplacePartition {
  manifest: Record<string, unknown>;
  version: 1;
}

export function writeBundledOfficialMarketplacePartitionSync(input: {
  manifest: Record<string, unknown>;
  storageRoot: string;
}): Record<string, unknown> {
  assertOfficialManifest(input.manifest);
  writeJsonFileSync(partitionPath(input.storageRoot, BUNDLED_PARTITION_FILE), {
    manifest: input.manifest,
    version: 1,
  } satisfies BundledMarketplacePartition);
  return rebuildOfficialMarketplaceSync(input.storageRoot);
}

/**
 * 异步版：官方插件 seed 链路使用。
 *
 * 修复原因：同步版写盘会阻塞事件循环，启动预算的定时器在阻塞期无法执行，超时只能事后判定。
 * 分片写入、合并重建与读写语义（含「内容相同不写盘」）与同步版完全一致，只是改为异步 IO。
 */
export async function writeBundledOfficialMarketplacePartition(input: {
  manifest: Record<string, unknown>;
  storageRoot: string;
}): Promise<Record<string, unknown>> {
  assertOfficialManifest(input.manifest);
  await writeJsonFile(partitionPath(input.storageRoot, BUNDLED_PARTITION_FILE), {
    manifest: input.manifest,
    version: 1,
  } satisfies BundledMarketplacePartition);
  return await rebuildOfficialMarketplace(input.storageRoot);
}

export function writeCdnOfficialMarketplacePartitionSync(input: {
  manifest: Record<string, unknown>;
  storageRoot: string;
}): Record<string, unknown> {
  assertOfficialManifest(input.manifest);
  writeJsonFileSync(partitionPath(input.storageRoot, CDN_PARTITION_FILE), input.manifest);
  return rebuildOfficialMarketplaceSync(input.storageRoot);
}

export function bundledOfficialMarketplacePath(storageRoot: string): string {
  return partitionPath(storageRoot, BUNDLED_PARTITION_FILE);
}

/**
 * 插件发现与 MCP 配置加载共用：从**已读到的** bundled 分片内容解析当前官方插件的缓存目录。
 * 配置加载器要把这份分片登记进监听集合，所以读盘与解析必须拆开。
 */
export function parseBundledOfficialPluginRoots(
  value: unknown,
  storageRoot: string,
): string[] | undefined {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.manifest)) return undefined;
  return readOfficialPluginCacheRoots({ manifest: value.manifest, version: 1 }, storageRoot);
}

export function loadBundledOfficialPluginRootsSync(
  storageRoot: string,
): string[] | undefined {
  const bundledPartition = readBundledPartition(storageRoot);
  if (!bundledPartition) return undefined;
  return readOfficialPluginCacheRoots(bundledPartition, storageRoot);
}

function readOfficialPluginCacheRoots(
  bundledPartition: BundledMarketplacePartition,
  storageRoot: string,
): string[] {
  const officialCacheRoot = resolve(
    storageRoot,
    "cache",
    QUIN_OFFICIAL_PLUGIN_MARKETPLACE,
  );
  return readPluginEntries(bundledPartition.manifest).flatMap((plugin) => {
    const name = readPluginName(plugin);
    const cachePath = typeof plugin.cachePath === "string" ? plugin.cachePath : undefined;
    if (!name || !cachePath) return [];

    const pluginCacheRoot = resolve(officialCacheRoot, name);
    const resolvedCachePath = resolve(cachePath);
    if (
      !isStrictDescendant(officialCacheRoot, pluginCacheRoot) ||
      !isStrictDescendant(pluginCacheRoot, resolvedCachePath)
    ) {
      return [];
    }
    return [resolvedCachePath];
  });
}

function rebuildOfficialMarketplaceSync(storageRoot: string): Record<string, unknown> {
  const bundledPartition = readBundledPartition(storageRoot);
  const cdnManifest = readJsonRecord(partitionPath(storageRoot, CDN_PARTITION_FILE));
  const merged = composeMergedMarketplace(bundledPartition?.manifest, cdnManifest);
  writeJsonFileSync(partitionPath(storageRoot, MERGED_MARKETPLACE_FILE), merged);
  return merged;
}

async function rebuildOfficialMarketplace(storageRoot: string): Promise<Record<string, unknown>> {
  const bundledPartition = await readBundledPartitionAsync(storageRoot);
  const cdnManifest = await readJsonRecordAsync(partitionPath(storageRoot, CDN_PARTITION_FILE));
  const merged = composeMergedMarketplace(bundledPartition?.manifest, cdnManifest);
  await writeJsonFile(partitionPath(storageRoot, MERGED_MARKETPLACE_FILE), merged);
  return merged;
}

/** 合并规则（同步版与异步版共用，避免两条路径产生不同的目录内容）。 */
function composeMergedMarketplace(
  bundledManifest: Record<string, unknown> | undefined,
  cdnManifest: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const cdnPlugins = readPluginEntries(cdnManifest);
  const cdnPluginNames = new Set(cdnPlugins.map(readPluginName).filter(isDefined));
  const bundledPlugins = readPluginEntries(bundledManifest).filter((plugin) => {
    const name = readPluginName(plugin);
    return name !== undefined && !cdnPluginNames.has(name);
  });

  // 内置插件与 CDN 插件曾使用两个 marketplace id，UI 会把内置市场当成
  // 无 source 的独立市场并在刷新时报 not found。两个分片必须独立持久化后再合并，
  // 否则应用启动时的 seed 会覆盖 CDN 目录，或 CDN 刷新会覆盖内置目录。同名时以
  // 可刷新的 CDN 市场条目为准，但只过滤合并目录，不删除应用内置缓存。
  return {
    ...(bundledManifest ?? {}),
    ...(cdnManifest ?? {}),
    name: QUIN_OFFICIAL_PLUGIN_MARKETPLACE,
    plugins: [...cdnPlugins, ...bundledPlugins],
  };
}

function readBundledPartition(storageRoot: string): BundledMarketplacePartition | undefined {
  return parseBundledPartition(readJsonRecord(partitionPath(storageRoot, BUNDLED_PARTITION_FILE)));
}

async function readBundledPartitionAsync(
  storageRoot: string,
): Promise<BundledMarketplacePartition | undefined> {
  return parseBundledPartition(
    await readJsonRecordAsync(partitionPath(storageRoot, BUNDLED_PARTITION_FILE)),
  );
}

function parseBundledPartition(
  value: Record<string, unknown> | undefined,
): BundledMarketplacePartition | undefined {
  if (!value || value.version !== 1 || !isRecord(value.manifest)) return undefined;
  return {
    manifest: value.manifest,
    version: 1,
  };
}

function readPluginEntries(
  manifest: Record<string, unknown> | undefined,
): Record<string, unknown>[] {
  return Array.isArray(manifest?.plugins) ? manifest.plugins.filter(isRecord) : [];
}

function readPluginName(plugin: Record<string, unknown>): string | undefined {
  return typeof plugin.name === "string" && plugin.name.length > 0 ? plugin.name : undefined;
}

function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}

function isStrictDescendant(parentPath: string, childPath: string): boolean {
  const relativePath = relative(parentPath, childPath);
  return (
    relativePath.length > 0 &&
    !isAbsolute(relativePath) &&
    relativePath !== ".." &&
    !relativePath.startsWith(`..${sep}`)
  );
}

function assertOfficialManifest(manifest: Record<string, unknown>): void {
  if (manifest.name !== QUIN_OFFICIAL_PLUGIN_MARKETPLACE) {
    throw new Error(
      `Official marketplace manifest must be named ${QUIN_OFFICIAL_PLUGIN_MARKETPLACE}`,
    );
  }
}

function partitionPath(storageRoot: string, fileName: string): string {
  return join(storageRoot, "marketplaces", QUIN_OFFICIAL_PLUGIN_MARKETPLACE, fileName);
}

function readJsonRecord(path: string): Record<string, unknown> | undefined {
  try {
    const value = JSON.parse(readFileSync(path, "utf8")) as unknown;
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function writeJsonFileSync(path: string, value: unknown): void {
  const contents = `${JSON.stringify(value, null, 2)}\n`;
  mkdirSync(dirname(path), { recursive: true });
  try {
    // 官方目录在每次启动都会重建；同内容反复写盘会增加 Windows 上
    // marketplace 文件被杀毒/索引器占用的概率。只跳过字节完全相同的单文件写入，
    // 读取失败或内容变化仍执行写入并保留原有失败语义。
    if (readFileSync(path, "utf8") === contents) return;
  } catch {
    // 文件不存在或暂时不可读时继续写，让真实更新失败继续向调用方暴露。
  }
  writeFileSync(path, contents, "utf8");
}

async function readJsonRecordAsync(
  path: string,
): Promise<Record<string, unknown> | undefined> {
  try {
    const value = JSON.parse(await readFileAsync(path, "utf8")) as unknown;
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

async function writeJsonFile(path: string, value: unknown): Promise<void> {
  const contents = `${JSON.stringify(value, null, 2)}\n`;
  await mkdirAsync(dirname(path), { recursive: true });
  try {
    // 与同步版同一取舍：只跳过字节完全相同的写入，其余错误语义保持不变。
    if ((await readFileAsync(path, "utf8")) === contents) return;
  } catch {
    // 文件不存在或暂时不可读时继续写，让真实更新失败继续向调用方暴露。
  }
  await writeFileAsync(path, contents, "utf8");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
