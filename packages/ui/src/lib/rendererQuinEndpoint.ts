import { buildRuntimeQuinEndpointUrls, QUIN_ENV, type RuntimeQuinEndpointEnv } from "@quin/shared";

interface RendererImportMetaEnv {
  VITE_QUIN_BASE_URL?: string;
  VITE_QUIN_ENDPOINT_ORIGIN?: string;
}

function readRendererImportMetaEnv(): RendererImportMetaEnv {
  return ((import.meta as ImportMeta & { env?: RendererImportMetaEnv }).env ??
    {}) as RendererImportMetaEnv;
}

export function createRendererQuinEndpointEnv(
  env: RendererImportMetaEnv = readRendererImportMetaEnv(),
): RuntimeQuinEndpointEnv {
  return {
    QUIN_ENV,
    // UI 侧的 quin-plan 占位 provider 以前只看 QUIN_ENV，
    // 没有消费 Vite 注入的 base url，导致自定义测试域名时 renderer 和 host/service 可能不一致。
    QUIN_BASE_URL: env.VITE_QUIN_BASE_URL,
    QUIN_ENDPOINT_ORIGIN: env.VITE_QUIN_ENDPOINT_ORIGIN,
  };
}

export const RENDERER_QUIN_ENDPOINT_URLS = buildRuntimeQuinEndpointUrls(
  createRendererQuinEndpointEnv(),
);
