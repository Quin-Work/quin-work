import {
  luanProtocolMethods,
  luanPluginsReferenceCatalogResultSchema,
  type LuanPluginsReferenceCatalogParams,
} from "@luan/shared";
import type { LuanProtocolClient } from "#src/agent-runtime/luanProtocolClient.js";

/** 旧协议严格校验响应；新展示字段走独立入口，只有 -32601 能证明旧 Agent 不支持。 */
export async function requestPluginReferenceCatalog(
  client: Pick<LuanProtocolClient, "request">,
  params: LuanPluginsReferenceCatalogParams,
) {
  try {
    return await client.request(
      luanProtocolMethods.pluginsReferenceCatalogWithCategory,
      params,
      luanPluginsReferenceCatalogResultSchema,
    );
  } catch (error) {
    if (!(typeof error === "object" && error !== null && "code" in error && error.code === -32601))
      throw error;
    return client.request(
      luanProtocolMethods.pluginsReferenceCatalog,
      params,
      luanPluginsReferenceCatalogResultSchema,
    );
  }
}
