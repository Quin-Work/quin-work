import { QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID } from "./plugin-marketplaces.js";

/** 退役插件：入口下线后也不能从对话推荐里恢复曝光。 */
const RETIRED_STORE_PLUGIN_ID = `restore-legacy-sessions@${QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID}`;
/** node_repl 宿主不是用户可见插件：它不贡献任何 skill/command/subagent，不进商店也不进推荐。 */
const NODE_REPL_HOST_PLUGIN_ID = `node-repl-host@${QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID}`;

const DISCOVERABLE_OFFICIAL_PLUGIN_PATTERN = new RegExp(
  `^[A-Za-z0-9][A-Za-z0-9._-]*@${QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID}$`,
  "u",
);

/** 商店可见性：退役插件已下线。 */
export function isPluginStoreVisible(pluginId: string): boolean {
  return pluginId !== RETIRED_STORE_PLUGIN_ID;
}

/** 面向用户的插件：宿主型插件不露出。 */
export function isUserFacingPlugin(pluginId: string): boolean {
  return pluginId !== NODE_REPL_HOST_PLUGIN_ID;
}

/** 官方市场里可被 Agent 发现并推荐的插件：格式合法、面向用户、未退役。 */
export function isDiscoverableOfficialPlugin(pluginId: string): boolean {
  return (
    DISCOVERABLE_OFFICIAL_PLUGIN_PATTERN.test(pluginId) &&
    isUserFacingPlugin(pluginId) &&
    isPluginStoreVisible(pluginId)
  );
}
