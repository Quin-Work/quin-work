// `plugins/readUserOptions`：扩展 settings 能力读本插件 user 层的有效值（含敏感值）。
// 规格：docs/design/v2/plugin-compat.md「App 读取扩展设置」。
// 只给 App 用：不进模型可见的工具，也不记日志（值里有 secret）。
//
// Quin 差异（与上游同义）：上游用 `createConfigWithPluginMigrations` + 插件发现/准备端口；
// Quin 的 `resolveQuinPlugins` 是同步、自足的（自己解析配置层与官方插件根），
// 因此这里直接用 `createConfig({ env })` 的 user 视图结果喂给它，不再注入那两个端口。
import type { PluginMetadata, PluginOptionValues } from "@quin/contracts";
import { createConfig } from "@quin/adapters/config";
import {
  QUIN_PLUGIN_READ_USER_OPTIONS_ERROR_CODES,
  quinPluginsReadUserOptionsParamsSchema,
  type QuinPluginsReadUserOptionsResult,
} from "@quin/shared";
import { resolveQuinPlugins } from "../plugins.js";
import {
  ProtocolRequestError,
  parseParams,
  type QuinProtocolAgentServerContext,
} from "./server-types.js";

const INVALID_PARAMS_CODE = -32602;

export async function readPluginUserOptions(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsReadUserOptionsResult> {
  const params = parseParams(quinPluginsReadUserOptionsParamsSchema, rawParams);
  // user 视图：不传 workingDirectory 就不加载任何项目配置层（扩展只认用户级，见扩展进程 §13）。
  const outcome = await resolveQuinPlugins({
    configResult: createConfig({ env: context.deps?.env }),
    logger: context.logger,
  });
  const plugin = outcome.plugins.find((item) => item.id === params.pluginId);
  if (!plugin) {
    throw new ProtocolRequestError(
      INVALID_PARAMS_CODE,
      `Plugin not installed: ${params.pluginId}`,
      {
        code: QUIN_PLUGIN_READ_USER_OPTIONS_ERROR_CODES.pluginNotFound,
      },
    );
  }
  return { values: { ...readUserConfigDefaults(plugin), ...plugin.configuredOptions } };
}

function readUserConfigDefaults(plugin: PluginMetadata): PluginOptionValues {
  const defaults: PluginOptionValues = {};
  for (const [key, option] of Object.entries(plugin.userConfig ?? {})) {
    if (option.default !== undefined) defaults[key] = option.default;
  }
  return defaults;
}
