import { formatJson } from "@quin/core";
import type { GlobalOptions, JsonValue, RunContext } from "@quin/shared-types";
import type { PluginUiContributions } from "@quin/shared";
import type {
  SetQuinPluginEnabledResult,
  SetQuinPluginHookTrustResult,
  QuinAvailablePluginData,
  QuinInstalledPluginData,
  QuinMarketplaceSummaryData,
} from "@quin/bootstrap";
import type {
  PluginDiagnostic,
  PluginListItem,
  PluginListOutcome,
} from "./plugins-command-shared.js";

export function writeWarnings(ctx: RunContext, diagnostics: readonly PluginDiagnostic[]): void {
  const warnings = diagnostics.filter((diagnostic) => diagnostic.severity !== "error");
  if (warnings.length > 0) ctx.stderr.write(formatDiagnosticLines(warnings));
}

export function formatDiagnosticLines(diagnostics: readonly PluginDiagnostic[]): string {
  return diagnostics.map((diagnostic) => `${formatDiagnosticLine(diagnostic)}\n`).join("");
}

function formatDiagnosticLine(diagnostic: PluginDiagnostic): string {
  const location = diagnostic.path ? ` (${diagnostic.path})` : "";
  const plugin = diagnostic.pluginId ? ` ${diagnostic.pluginId}` : "";
  return `- [${diagnostic.severity}]${plugin} ${diagnostic.code}: ${diagnostic.message}${location}`;
}

export function formatHumanPluginList(outcome: PluginListOutcome, options: GlobalOptions): string {
  if (outcome.plugins.length === 0) return "No plugins found.\n";

  const lines = [`Plugins (${outcome.plugins.length})`];
  for (const plugin of outcome.plugins) {
    const hookDetails = plugin.hookDetails ?? [];
    const mcp = plugin.mcpServerNames.length > 0 ? plugin.mcpServerNames.join(", ") : "none";
    lines.push(`- ${plugin.id} [${plugin.enabled ? "enabled" : "disabled"}]`);
    lines.push(`  ${plugin.source}/${plugin.marketplace}: ${plugin.rootPath}`);
    lines.push(
      `  skills: ${plugin.skillCount}, commands: ${plugin.commandRootCount}, hooks: ${hookDetails.length}, mcp: ${mcp}`,
    );
  }

  if (options.verbose && outcome.diagnostics.length > 0) {
    lines.push("", `Diagnostics (${outcome.diagnostics.length})`);
    for (const diagnostic of outcome.diagnostics) lines.push(formatDiagnosticLine(diagnostic));
  }
  return `${lines.join("\n")}\n`;
}

export function formatHumanAvailableList(plugins: readonly QuinAvailablePluginData[]): string {
  if (plugins.length === 0) return "No plugins available from configured marketplaces.\n";
  const lines = [`Available plugins (${plugins.length})`];
  for (const plugin of plugins) {
    const version = plugin.version ? ` ${plugin.version}` : "";
    lines.push(`- ${plugin.id}${version} [${plugin.installed ? "installed" : "not installed"}]`);
    if (plugin.description) lines.push(`  ${plugin.description}`);
  }
  return `${lines.join("\n")}\n`;
}

export function formatHumanMarketplaceList(
  marketplaces: readonly QuinMarketplaceSummaryData[],
): string {
  if (marketplaces.length === 0) return "No marketplaces configured.\n";
  const lines = [`Marketplaces (${marketplaces.length})`];
  for (const marketplace of marketplaces) {
    const official = marketplace.isOfficial ? " [official]" : "";
    lines.push(`- ${marketplace.id}${official}: ${marketplace.pluginCount} plugins`);
    lines.push(`  source: ${formatMarketplaceSource(marketplace.source)}`);
    if (marketplace.refreshFailure) {
      lines.push(`  last refresh failed: ${marketplace.refreshFailure.message}`);
    }
  }
  return `${lines.join("\n")}\n`;
}

function formatMarketplaceSource(source: Record<string, unknown>): string {
  const kind = typeof source.source === "string" ? source.source : "unknown";
  const locator = ["url", "repo", "path", "package"]
    .map((key) => source[key])
    .find((value): value is string => typeof value === "string");
  return locator ? `${kind} ${locator}` : kind;
}

export function formatHumanPluginSet(result: SetQuinPluginEnabledResult): string {
  const verb = result.enabled ? "Enabled" : "Disabled";
  return `${verb} plugin ${result.plugin.id} in ${result.path}\n`;
}

export function formatHumanPluginUninstall(
  removed: QuinInstalledPluginData | null,
  target: string,
): string {
  if (!removed) return `Plugin not installed: ${target}\n`;
  return `Uninstalled plugin ${removed.id}\n`;
}

export const formatPluginSetJson = (result: SetQuinPluginEnabledResult): string =>
  formatJson({
    enabled: result.enabled,
    path: result.path,
    plugin: formatPluginJson(result.plugin, []),
  });

/**
 * `quin plugins hooks trust|revoke` 的文本输出（FR-6.12）。
 *
 * 授权时把**将要执行的命令**逐条列出来：用户是在授权"这些命令可以在这台机器上跑"，
 * 命令本身必须出现在他做决定的那一次输出里，而不是藏进 plugin.json 让他自己去找。
 * 撤销时列出来同样有意义——它告诉用户刚刚停掉的是什么。
 */
export function formatHumanPluginHookTrust(result: SetQuinPluginHookTrustResult): string {
  const verb = result.trusted ? "Authorized" : "Revoked";
  const lines = [`${verb} hooks for plugin ${result.plugin.id} in ${result.path}`];
  if (result.hooks.length === 0) {
    lines.push("This plugin declares no hooks.\n");
    return lines.join("\n") + "\n";
  }
  lines.push("Hooks it declares:");
  for (const hook of result.hooks) {
    const matcher = hook.matcher ? ` matcher=${hook.matcher}` : "";
    const args = hook.args && hook.args.length > 0 ? ` ${hook.args.join(" ")}` : "";
    lines.push(`- [${hook.event}]${matcher} ${hook.command}${args}`);
  }
  return lines.join("\n") + "\n";
}

export const formatPluginHookTrustJson = (result: SetQuinPluginHookTrustResult): string =>
  formatJson({
    hooks: result.hooks.map(formatHookDetailJson),
    path: result.path,
    plugin: formatPluginJson(result.plugin, []),
    trusted: result.trusted,
  });

/** 已加载插件的 JSON 形态；诊断按 pluginId 归到各自条目上，顶层不再有 cwd/diagnostics 包装。 */
export function formatPluginJson(plugin: PluginListItem, diagnostics: readonly PluginDiagnostic[]) {
  return {
    commandRootCount: plugin.commandRootCount,
    dataPath: plugin.dataPath,
    enabled: plugin.enabled,
    id: plugin.id,
    manifestPath: plugin.manifestPath,
    marketplace: plugin.marketplace,
    declaredMcpServerNames: plugin.declaredMcpServerNames,
    mcpServerNames: plugin.mcpServerNames,
    hookDetails: (plugin.hookDetails ?? []).map(formatHookDetailJson),
    // FR-6.12：授权态随 list 下发，界面据此展示"hook 需要授权"。
    // 只在有判定时写（undefined = 装配方没做判定），避免把"没判定"伪装成"未授权"。
    ...(plugin.hookTrusted === undefined ? {} : { hookTrusted: plugin.hookTrusted }),
    name: plugin.name,
    rootPath: plugin.rootPath,
    skillCount: plugin.skillCount,
    skillRootCount: plugin.skillRootCount,
    source: plugin.source,
    diagnostics: diagnostics
      .filter((diagnostic) => diagnostic.pluginId === plugin.id)
      .map(formatDiagnosticJson),
    ...(plugin.description ? { description: plugin.description } : {}),
    ...(plugin.version ? { version: plugin.version } : {}),
    // FR-11：只读 UI 贡献随 JSON 一并下发，便于脚本/Agent 侧核对插件到底声明了什么。
    ...(plugin.ui ? { ui: formatUiContributionsJson(plugin.ui) } : {}),
  };
}

/**
 * UI 贡献要手工投影成对象字面量，不能把 `PluginUiContributions`（interface）直接塞进 JSON：
 * `JsonValue` 的索引签名只对**对象字面量类型**隐式成立，interface 不满足它。
 */
function formatUiContributionsJson(ui: PluginUiContributions) {
  return {
    settingsSections: ui.settingsSections.map((section) => ({
      id: section.id,
      title: section.title,
      ...(section.description ? { description: section.description } : {}),
      items: section.items.map((item) => ({ label: item.label, value: item.value })),
    })),
  };
}

export function formatAvailablePluginJson(plugin: QuinAvailablePluginData) {
  return {
    id: plugin.id,
    installed: plugin.installed,
    marketplace: plugin.marketplace,
    name: plugin.name,
    ...(plugin.componentTypes ? { componentTypes: plugin.componentTypes } : {}),
    ...(plugin.description ? { description: plugin.description } : {}),
    ...(plugin.version ? { version: plugin.version } : {}),
  };
}

export function formatInstalledPluginJson(plugin: QuinInstalledPluginData) {
  return {
    enabled: plugin.enabled,
    id: plugin.id,
    marketplace: plugin.marketplace,
    name: plugin.name,
    scope: plugin.scope,
    ...(plugin.componentTypes ? { componentTypes: plugin.componentTypes } : {}),
    ...(plugin.description ? { description: plugin.description } : {}),
    ...(plugin.installPath ? { installPath: plugin.installPath } : {}),
    ...(plugin.installedAt ? { installedAt: plugin.installedAt } : {}),
    ...(plugin.version ? { version: plugin.version } : {}),
    ...(plugin.ui ? { ui: formatUiContributionsJson(plugin.ui) } : {}),
  };
}

export function formatMarketplaceJson(marketplace: QuinMarketplaceSummaryData) {
  return {
    id: marketplace.id,
    isOfficial: marketplace.isOfficial,
    name: marketplace.name,
    pluginCount: marketplace.pluginCount,
    // marketplace source 在 bootstrap 契约里是 Record<string, unknown>，实际总是 JSON 可序列化对象。
    source: marketplace.source as JsonValue,
    ...(marketplace.description ? { description: marketplace.description } : {}),
    ...(marketplace.lastUpdated ? { lastUpdated: marketplace.lastUpdated } : {}),
    ...(marketplace.refreshFailure ? { refreshFailure: marketplace.refreshFailure } : {}),
  };
}

function formatHookDetailJson(hook: PluginListItem["hookDetails"][number]) {
  return {
    command: hook.command,
    event: hook.event,
    runnable: hook.runnable,
    sourcePath: hook.sourcePath,
    type: hook.type,
    ...(hook.args ? { args: hook.args } : {}),
    ...(hook.async !== undefined ? { async: hook.async } : {}),
    ...(hook.matcher !== undefined ? { matcher: hook.matcher } : {}),
    ...(hook.shell !== undefined ? { shell: hook.shell } : {}),
    ...(hook.statusMessage !== undefined ? { statusMessage: hook.statusMessage } : {}),
    ...(hook.timeout !== undefined ? { timeout: hook.timeout } : {}),
    ...(hook.timeoutMs !== undefined ? { timeoutMs: hook.timeoutMs } : {}),
  };
}

export function formatDiagnosticJson(diagnostic: PluginDiagnostic) {
  return {
    code: diagnostic.code,
    message: diagnostic.message,
    severity: diagnostic.severity,
    ...(diagnostic.path ? { path: diagnostic.path } : {}),
    ...(diagnostic.pluginId ? { pluginId: diagnostic.pluginId } : {}),
  };
}
