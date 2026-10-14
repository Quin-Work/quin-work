import { createLocalServices, createTopicResourcePeers, getAppConfigDir } from "@quin/services/node";
import {
  materializeBundledQuinBuiltinProviderConfig,
  readBundledQuinBuiltinProviderConfig,
} from "./bundledQuinBuiltinProviderConfig.js";
import { createHttpServer } from "./http.js";

async function main(): Promise<void> {
  const quinBuiltinProviderConfigFilePath = await materializeBundledQuinBuiltinProviderConfig({
    environmentConfigRoot: getAppConfigDir(),
    content: readBundledQuinBuiltinProviderConfig(),
  });
  const port = Number(process.env["PORT"]) || 3030;
  const host = process.env["QUIN_SERVER_HOST"]?.trim() || process.env["HOST"]?.trim() || undefined;
  const staticRoot = process.env["QUIN_WEB_STATIC_ROOT"]?.trim() || undefined;
  const authToken = process.env["QUIN_SERVER_AUTH_TOKEN"]?.trim() || undefined;
  const topicResourcePeers = createTopicResourcePeers();
  const services = createLocalServices({
    topicResourceRelayChannel: (request) => topicResourcePeers.getChannel(request),
    quinBuiltinProviderConfigFilePath,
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
  console.error("[quin-server:http] startup failed", error);
  process.exitCode = 1;
});
