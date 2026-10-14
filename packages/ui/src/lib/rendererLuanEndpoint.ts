import { buildRuntimeLuanEndpointUrls, LUAN_ENV, type RuntimeLuanEndpointEnv } from "@luan/shared";

interface RendererImportMetaEnv {
  VITE_LUAN_BASE_URL?: string;
  VITE_LUAN_ENDPOINT_ORIGIN?: string;
}

function readRendererImportMetaEnv(): RendererImportMetaEnv {
  return ((import.meta as ImportMeta & { env?: RendererImportMetaEnv }).env ??
    {}) as RendererImportMetaEnv;
}

export function createRendererLuanEndpointEnv(
  env: RendererImportMetaEnv = readRendererImportMetaEnv(),
): RuntimeLuanEndpointEnv {
  return {
    LUAN_ENV,
    // UI 侧的 luan-plan 占位 provider 以前只看 LUAN_ENV，
    // 没有消费 Vite 注入的 base url，导致自定义测试域名时 renderer 和 host/service 可能不一致。
    LUAN_BASE_URL: env.VITE_LUAN_BASE_URL,
    LUAN_ENDPOINT_ORIGIN: env.VITE_LUAN_ENDPOINT_ORIGIN,
  };
}

export const RENDERER_LUAN_ENDPOINT_URLS = buildRuntimeLuanEndpointUrls(
  createRendererLuanEndpointEnv(),
);
