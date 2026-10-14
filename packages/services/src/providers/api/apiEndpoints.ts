import { buildRuntimeQuinApiUrl, resolveZaiBusinessBaseUrl } from "@quin/shared";

export const QUIN_CLIENT_SCENES_URL = buildRuntimeQuinApiUrl(process.env, "/api/v1/client/scenes");

export const ZAI_API_HOST = resolveZaiBusinessBaseUrl(process.env);
