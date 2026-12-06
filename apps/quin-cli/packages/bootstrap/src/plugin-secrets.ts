// 敏感插件选项与全部项目选项：读取时按配置层叠加用户私有文件，保存、重置、卸载时维护。
// 规格：docs/design/v2/plugin-compat.md「Sensitive Option Storage」。
// 文件 I/O 与 schema 在 adapters（plugin-secrets.adapter.ts）；这里只放规则。
//
// 项目级选项**全部**私有化，不只敏感键：插件选项可以被展开成解释器路径、命令或请求地址，
// 仓库里的 `.quin/config.json` 因此不能成为任何运行参数的来源。项目 options 的值不进
// 可执行配置（见 adapters 的 normalizeProjectConfig / mergeConfigs），值只来自本文件维护的
// 用户私有存储；`sources.plugins.options` 里只保留「哪个键属于 workspace」这一 scope 事实。
//
// Quin 差异（与上游同义）：上游按 `PluginOptionLayer[]`（逐层带 workspaceRoot）叠加，
// Quin 的 `PluginConfigSources.options` 只有 user / workspace 两个 `PluginConfigScope`，
// 没有逐层事实。因此这里按「当前生效 scope 取对应 scope 的私有值」叠加，
// scope 之间的优先级沿用 config 合并结果，不另造一套。
import {
  getPluginSecretsForScope,
  readPluginOptionsFromFileConfig,
  readPluginSecretsFile,
  removePluginSecrets,
  setPluginSecrets,
  updatePluginOptionsInFileConfig,
  updatePluginSecretsFile,
  type ConfigResult,
  type PluginSecretValue,
  type PluginSecretsFile,
  type PluginSecretsScope,
} from "@quin/adapters/config";

const PLUGIN_SECRETS_UNREADABLE_CODE = "plugin_secrets_unreadable";
const PLUGIN_SECRETS_UNREADABLE_MESSAGE =
  "Plugin secrets file is unreadable; sensitive plugin options are ignored until they are saved again";

type PluginOptionValues = Record<string, PluginSecretValue>;

export interface PluginSecretsDiagnostic {
  code: string;
  message: string;
  path: string;
  severity: "error";
}

/**
 * 私有文件与插件存储目录 `plugins/` 同级。默认就是 `<cli storage root>/plugin-secrets.json`；
 * 调用方覆盖插件存储目录（测试、嵌入）时文件跟着走，不会写进真实的用户目录。
 *
 * 实现唯一落在 adapters（`@quin/adapters/config`）：启动装配与配置热重读必须解析到同一个文件。
 */
export { resolvePluginSecretsPath } from "@quin/adapters/config";

/** 读取私有文件并叠加到配置视图。读不出时按空处理，返回不含值的诊断。 */
export async function withPluginSecrets(
  configResult: ConfigResult,
  secretsPath: string,
  options: {
    workspaceRoot?: string;
    logger?: { warn(message: string, details?: Record<string, unknown>): void };
  } = {},
): Promise<{ configResult: ConfigResult; diagnostics: PluginSecretsDiagnostic[] }> {
  const read = await readPluginSecretsFile(secretsPath);
  if (read.status === "ok") {
    return {
      configResult: applyPluginSecrets(configResult, read.file, options.workspaceRoot),
      diagnostics: [],
    };
  }
  options.logger?.warn("Plugin secrets file is unreadable", {
    event: "plugins.secrets.unreadable",
    module: "bootstrap.plugins",
    path: secretsPath,
    reason: read.reason,
  });
  return {
    configResult: applyPluginSecrets(configResult, read.file, options.workspaceRoot),
    diagnostics: [
      {
        code: PLUGIN_SECRETS_UNREADABLE_CODE,
        message: PLUGIN_SECRETS_UNREADABLE_MESSAGE,
        path: secretsPath,
        severity: "error",
      },
    ],
  };
}

/**
 * 按当前生效 scope 叠加：某个键在合并结果里生效于哪个 scope，就取该 scope 的私有值。
 *
 * 只重算私有文件里出现过的键，其余键沿用合并结果；私有值优先于同 scope 的 config 明文。
 * 对同一视图重复叠加结果不变。
 */
export function applyPluginSecrets(
  configResult: ConfigResult,
  file: PluginSecretsFile,
  workspaceRoot: string | undefined,
): ConfigResult {
  const optionScopes = configResult.sources.plugins.options;
  if (Object.keys(optionScopes).length === 0) return configResult;
  const userSecrets = getPluginSecretsForScope(file, { kind: "user" });
  const workspaceSecrets = workspaceRoot
    ? getPluginSecretsForScope(file, { kind: "workspace", root: workspaceRoot })
    : {};

  const options = { ...configResult.config.plugins.options };
  let touched = false;
  for (const [pluginId, keys] of Object.entries(optionScopes)) {
    for (const [key, scope] of Object.entries(keys)) {
      const secret =
        scope === "workspace" ? workspaceSecrets[pluginId]?.[key] : userSecrets[pluginId]?.[key];
      if (secret === undefined) continue;
      options[pluginId] = { ...options[pluginId], [key]: secret };
      touched = true;
    }
  }
  if (!touched) return configResult;
  return {
    ...configResult,
    config: {
      ...configResult.config,
      plugins: { ...configResult.config.plugins, options },
    },
  };
}

export interface SavePluginOptionsInput {
  clearOptionKeys: readonly string[];
  configPath: string;
  options: PluginOptionValues;
  plugin: { id: string; userConfig?: Record<string, { sensitive?: boolean }> };
  scope: PluginSecretsScope;
  secretsPath: string;
}

/**
 * configure 的写入：敏感键进私有文件，普通键进 config.json。
 *
 * - 迁移：该 scope 的 config.json 里按当前清单为敏感的旧明文键全部迁走，包括这次请求没带的键。
 *   UI 不回传敏感值，只保存普通键的请求里本来就没有已存的 secret；只迁请求里的键会让旧明文
 *   永远留在文件里。
 * - 先写私有文件，再改 config.json：第二步失败时两处都有值，读取以私有文件为准，不会丢值。
 * - 写普通键时同时删掉私有文件里的同名键：清单把敏感键改回普通后，旧的私有值不能盖住新写的值。
 */
export async function savePluginOptions(input: SavePluginOptionsInput): Promise<void> {
  const workspace = input.scope.kind === "workspace";
  const sensitiveKeys = collectSensitiveKeys(input.plugin);
  const clear = new Set(input.clearOptionKeys);
  const secretValues: PluginOptionValues = {};
  const legacy =
    workspace || sensitiveKeys.size > 0
      ? await readPluginOptionsFromFileConfig(input.configPath, input.plugin.id)
      : {};
  // workspace 的旧明文**不迁移**：仓库里的值可能控制解释器或请求地址，保存其它键不能
  // 顺便把它们搬进可信私有存储。它们只在下面被从 config.json 清掉。
  if (!workspace) {
    for (const [key, value] of Object.entries(legacy)) {
      if (sensitiveKeys.has(key) && !clear.has(key)) secretValues[key] = value;
    }
  }
  const plainValues: PluginOptionValues = {};
  for (const [key, value] of Object.entries(input.options)) {
    // 项目级选项一律进私有文件：不只敏感键，因为任何键都可能被插件展开成可执行路径或请求地址。
    if (workspace || sensitiveKeys.has(key)) secretValues[key] = value;
    else plainValues[key] = value;
  }

  const secretClearKeys = unique([...input.clearOptionKeys, ...Object.keys(plainValues)]);
  if (Object.keys(secretValues).length > 0 || secretClearKeys.length > 0) {
    await updatePluginSecretsFile(input.secretsPath, (file) =>
      setPluginSecrets(file, input.scope, input.plugin.id, secretValues, secretClearKeys),
    );
  }
  await updatePluginOptionsInFileConfig(
    input.configPath,
    input.plugin.id,
    plainValues,
    unique([
      ...input.clearOptionKeys,
      ...Object.keys(secretValues),
      ...(workspace ? Object.keys(legacy) : []),
    ]),
  );
}

/** reset（user scope）与 uninstall 用：删除一个插件在指定 scope 或全部 scope 的私有值。 */
export async function removeStoredPluginSecrets(
  secretsPath: string,
  pluginId: string,
  scope: PluginSecretsScope | "all",
): Promise<void> {
  await updatePluginSecretsFile(secretsPath, (file) => removePluginSecrets(file, pluginId, scope));
}

function collectSensitiveKeys(plugin: { userConfig?: Record<string, { sensitive?: boolean }> }): Set<string> {
  return new Set(
    Object.entries(plugin.userConfig ?? {})
      .filter(([, option]) => option.sensitive === true)
      .map(([key]) => key),
  );
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}
