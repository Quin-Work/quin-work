import { join } from "node:path";

import type { PluginManifest } from "@quin/contracts";

import { isRecord } from "./helpers.js";

// ============================================================
// manifest 身份解析的单一实现。
// 启动发现（index.ts 的 readManifest）与项目目录插件的声明摘要（workspace-plugin-declaration）
// 必须对同一份 manifest 得到同一结果，否则「用户审核的声明」与「随后被加载的声明」会分叉。
// 上游把这一层放在 discovery/ 模块；Quin 没有独立 discovery 目录，这里只承担 manifest 解析。
// ============================================================

const DEFAULT_VERSION = "0.0.0";
const PLUGIN_NAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,127}$/;

/** 与插件发现相同的 manifest 查找顺序：第一个存在的生效。 */
export const PLUGIN_MANIFEST_PATHS: readonly string[] = [
  join(".quin-plugin", "plugin.json"),
  join(".claude-plugin", "plugin.json"),
  join(".codex-plugin", "plugin.json"),
];

/** manifest 中合法的插件名；不合法时返回 undefined。诊断用它在解析失败时仍标出插件。 */
export function pluginManifestName(parsed: unknown): string | undefined {
  if (!isRecord(parsed)) return undefined;
  const name = typeof parsed.name === "string" ? parsed.name.trim() : "";
  return PLUGIN_NAME_PATTERN.test(name) ? name : undefined;
}

/** 启动发现与声明摘要共用的 manifest 身份与字段校验；不合法时抛错。 */
export function parsePluginManifest(parsed: unknown): PluginManifest {
  if (!isRecord(parsed)) throw new Error("Manifest must be a JSON object");
  const name = pluginManifestName(parsed);
  if (name === undefined) {
    const raw = typeof parsed.name === "string" ? parsed.name.trim() : "";
    throw new Error(`Invalid plugin name: ${raw}`);
  }
  return {
    ...parsed,
    name,
    version: typeof parsed.version === "string" ? parsed.version : DEFAULT_VERSION,
  } as PluginManifest;
}
