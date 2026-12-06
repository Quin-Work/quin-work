import {
  createLocalServices,
  getCredentialsFilePath,
  type QuinAgentCommandResolver,
} from "@quin/services/node";
import { createServerCredentialCipher } from "@quin/shared/credential-security";
import type { IChannel } from "@quin/rpc";
import {
  parseServiceAuthorityMode,
  QUIN_REMOTE_HTTP_PROXY_ENV_KEY,
  QUIN_REMOTE_NO_PROXY_ENV_KEY,
  QUIN_REMOTE_RUNTIME_NETWORK_AUTHORITY_ENV_KEY,
} from "@quin/shared";

export interface CreateStdioServicesOptions {
  topicResourceRelayChannel?: () => IChannel;
  env?: Record<string, string | undefined>;
  quinBuiltinProviderConfigFilePath: string;
  quinAgentCommandResolver?: QuinAgentCommandResolver;
}

export interface RemoteAgentNetworkOptions {
  httpProxy?: string;
  noProxy?: string;
}

export function resolveRemoteAgentNetworkFromEnv(
  env: Record<string, string | undefined>,
): RemoteAgentNetworkOptions | undefined {
  if (env[QUIN_REMOTE_RUNTIME_NETWORK_AUTHORITY_ENV_KEY]?.trim() !== "1") {
    return undefined;
  }
  return {
    httpProxy: env[QUIN_REMOTE_HTTP_PROXY_ENV_KEY]?.trim() || undefined,
    noProxy: env[QUIN_REMOTE_NO_PROXY_ENV_KEY]?.trim() || undefined,
  };
}

export async function createStdioServices(options: CreateStdioServicesOptions) {
  const env = options.env ?? process.env;
  const authorityModeParseResult = parseServiceAuthorityMode(env);
  const remoteAgentNetwork = resolveRemoteAgentNetworkFromEnv(env);
  // 独立 server 自己持有密钥（无桌面可托管方）。密钥来源与凭据文件路径必须显式传入：
  // env 由调用方注入（测试、受管部署），否则会静默读 process.env；
  // 路径与 createLocalServices 内的凭据服务共用同一解析入口，两边才是同一份文件。
  const credentialCipherProvider = await createServerCredentialCipher({
    filePath: getCredentialsFilePath(),
    env,
  });
  // 远程 Desktop 的呈现能力必须从 stdio 入口收到的 authority mode 进入 Services 推导链。
  // 测试注入 resolver 只用于在 spawn 前观察最终命令，不改变生产默认 resolver。
  const services = createLocalServices({
    credentialCipherProvider,
    quinBuiltinProviderConfigFilePath: options.quinBuiltinProviderConfigFilePath,
    topicResourceRelayChannel: options.topicResourceRelayChannel,
    serviceAuthorityMode: authorityModeParseResult.mode,
    quinAgentCommandResolver: options.quinAgentCommandResolver,
    remoteAgentNetwork,
  });

  return {
    authorityModeParseResult,
    services,
  };
}
