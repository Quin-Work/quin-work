import { createLocalServices, createTopicResourcePeers, getAppConfigDir } from "@luan/services/node";
import {
  materializeBundledLuanBuiltinProviderConfig,
  readBundledLuanBuiltinProviderConfig,
} from "./bundledLuanBuiltinProviderConfig.js";
import { createHttpServer } from "./http.js";

async function main(): Promise<void> {
  const luanBuiltinProviderConfigFilePath = await materializeBundledLuanBuiltinProviderConfig({
    environmentConfigRoot: getAppConfigDir(),
    content: readBundledLuanBuiltinProviderConfig(),
  });
  const port = Number(process.env["PORT"]) || 3030;
  const host = process.env["LUAN_SERVER_HOST"]?.trim() || process.env["HOST"]?.trim() || undefined;
  const staticRoot = process.env["LUAN_WEB_STATIC_ROOT"]?.trim() || undefined;
  const authToken = process.env["LUAN_SERVER_AUTH_TOKEN"]?.trim() || undefined;
  const topicResourcePeers = createTopicResourcePeers();
  const services = createLocalServices({
    topicResourceRelayChannel: (request) => topicResourcePeers.getChannel(request),
    luanBuiltinProviderConfigFilePath,
    providerProvisioningTargetEnabled: Boolean(authToken),
  });

  createHttpServer(services, port, {
    topicResourcePeers,
    ...(host ? { host } : {}),
    ...(staticRoot ? { staticRoot, spaFallback: true } : {}),
    ...(authToken ? { authToken, authRequired: true } : {}),
  });
}

void main().catch((error: unknown) => {
  console.error("[luan-server:http] startup failed", error);
  process.exitCode = 1;
});
