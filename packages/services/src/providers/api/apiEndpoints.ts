import { buildRuntimeLuanApiUrl, resolveZaiBusinessBaseUrl } from "@luan/shared";

export const LUAN_CLIENT_SCENES_URL = buildRuntimeLuanApiUrl(process.env, "/api/v1/client/scenes");

export const ZAI_API_HOST = resolveZaiBusinessBaseUrl(process.env);
