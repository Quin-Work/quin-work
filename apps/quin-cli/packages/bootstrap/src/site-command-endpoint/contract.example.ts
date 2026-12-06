import { createSiteCommandEndpoint, withSiteCommandEnv } from "./index.js";

/**
 * 一个 agent 进程建一个端点，按 session 取 env，再把该 session 的执行端口包一层。
 * 部署服务基址与凭证来自宿主进程环境；两者都未配置时端点仍可用，只是转发会以 `unconfigured` 拒绝。
 */
export function createSiteCommandExample(deps: {
  fetch: typeof globalThis.fetch;
  workspace: { workspacePath: string };
  executionPort: Parameters<typeof withSiteCommandEnv>[0];
  sessionId: string;
}) {
  const endpoint = createSiteCommandEndpoint({
    fetch: deps.fetch,
    resolveSiteBaseOrigin: () => process.env.QUIN_SITE_BASE_URL,
    resolveSiteToken: () => process.env.QUIN_SITE_TOKEN,
  });
  const executionPort = withSiteCommandEnv(deps.executionPort, () =>
    endpoint.envForSession(deps.sessionId, deps.workspace),
  );
  return { endpoint, executionPort };
}
