import {
  quinProtocolMethods,
  quinPluginsReferenceCatalogResultSchema,
  type QuinPluginsReferenceCatalogParams,
} from "@quin/shared";
import type { QuinProtocolClient } from "#src/agent-runtime/quinProtocolClient.js";

/** 旧协议严格校验响应；新展示字段走独立入口，只有 -32601 能证明旧 Agent 不支持。 */
export async function requestPluginReferenceCatalog(
  client: Pick<QuinProtocolClient, "request">,
  params: QuinPluginsReferenceCatalogParams,
) {
  try {
    return await client.request(
      quinProtocolMethods.pluginsReferenceCatalogWithCategory,
      params,
      quinPluginsReferenceCatalogResultSchema,
    );
  } catch (error) {
    if (!(typeof error === "object" && error !== null && "code" in error && error.code === -32601))
      throw error;
    return client.request(
      quinProtocolMethods.pluginsReferenceCatalog,
      params,
      quinPluginsReferenceCatalogResultSchema,
    );
  }
}
