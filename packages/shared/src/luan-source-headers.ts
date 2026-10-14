import { DEFAULT_LUAN_ENDPOINT_ORIGIN } from "./luanEndpoint.js";

export const LUAN_SOURCE_HEADERS = {
  "User-Agent": "Luan/unknown",
  "HTTP-Referer": DEFAULT_LUAN_ENDPOINT_ORIGIN,
  "X-Title": "Z Code@electron",
} as const;

export interface BuildLuanSourceHeadersFromContextOptions {
  appVersion?: string;
  arch?: string;
  clientLanguage?: string;
  clientTimezone?: string;
  deviceMid?: string;
  endpointOrigin?: string;
  osVersion?: string;
  platform?: string;
  releaseChannel?: string;
  sourceTitle?: string;
}

export function normalizeLuanSourceHeaderValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !/^[\x20-\x7e]+$/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function buildLuanSourceHeadersFromContext(
  options: BuildLuanSourceHeadersFromContextOptions = {},
): Record<string, string> {
  const appVersion = normalizeLuanSourceHeaderValue(options.appVersion);
  const arch = normalizeLuanSourceHeaderValue(options.arch);
  const clientLanguage = normalizeLuanSourceHeaderValue(options.clientLanguage) ?? "unknown";
  const clientTimezone = normalizeLuanSourceHeaderValue(options.clientTimezone) ?? "unknown";
  const deviceMid = normalizeLuanSourceHeaderValue(options.deviceMid);
  const endpointOrigin =
    normalizeLuanSourceHeaderValue(options.endpointOrigin) ?? DEFAULT_LUAN_ENDPOINT_ORIGIN;
  const osVersion = normalizeLuanSourceHeaderValue(options.osVersion);
  const platform = normalizeLuanSourceHeaderValue(options.platform);
  const releaseChannel = normalizeLuanSourceHeaderValue(options.releaseChannel);
  const sourceTitle = normalizeLuanSourceHeaderValue(options.sourceTitle) ?? "electron";

  return {
    ...LUAN_SOURCE_HEADERS,
    "HTTP-Referer": endpointOrigin,
    "User-Agent": `Luan/${appVersion ?? "unknown"}`,
    ...(appVersion ? { "X-Luan-App-Version": appVersion } : {}),
    "X-Title": `Z Code@${sourceTitle}`,
    ...(platform && arch ? { "X-Platform": `${platform}-${arch}` } : {}),
    ...(releaseChannel ? { "X-Release-Channel": releaseChannel } : {}),
    "X-Client-Language": clientLanguage,
    "X-Client-Timezone": clientTimezone,
    ...(platform ? { "X-Os-Category": normalizeOsCategory(platform) } : {}),
    ...(osVersion ? { "X-Os-Version": osVersion } : {}),
    ...(deviceMid ? { "X-Device-Mid": deviceMid } : {}),
  };
}

function normalizeOsCategory(platform: string): string {
  switch (platform) {
    case "darwin":
      return "macos";
    case "win32":
      return "windows";
    default:
      return "linux";
  }
}
