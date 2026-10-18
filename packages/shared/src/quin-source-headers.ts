import { DEFAULT_QUIN_ENDPOINT_ORIGIN } from "./quinEndpoint.js";

export const QUIN_SOURCE_HEADERS = {
  "User-Agent": "Quin Work/unknown",
  "HTTP-Referer": DEFAULT_QUIN_ENDPOINT_ORIGIN,
  "X-Title": "Z Code@electron",
} as const;

export interface BuildQuinSourceHeadersFromContextOptions {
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

export function normalizeQuinSourceHeaderValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !/^[\x20-\x7e]+$/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function buildQuinSourceHeadersFromContext(
  options: BuildQuinSourceHeadersFromContextOptions = {},
): Record<string, string> {
  const appVersion = normalizeQuinSourceHeaderValue(options.appVersion);
  const arch = normalizeQuinSourceHeaderValue(options.arch);
  const clientLanguage = normalizeQuinSourceHeaderValue(options.clientLanguage) ?? "unknown";
  const clientTimezone = normalizeQuinSourceHeaderValue(options.clientTimezone) ?? "unknown";
  const deviceMid = normalizeQuinSourceHeaderValue(options.deviceMid);
  const endpointOrigin =
    normalizeQuinSourceHeaderValue(options.endpointOrigin) ?? DEFAULT_QUIN_ENDPOINT_ORIGIN;
  const osVersion = normalizeQuinSourceHeaderValue(options.osVersion);
  const platform = normalizeQuinSourceHeaderValue(options.platform);
  const releaseChannel = normalizeQuinSourceHeaderValue(options.releaseChannel);
  const sourceTitle = normalizeQuinSourceHeaderValue(options.sourceTitle) ?? "electron";

  return {
    ...QUIN_SOURCE_HEADERS,
    "HTTP-Referer": endpointOrigin,
    "User-Agent": `Quin Work/${appVersion ?? "unknown"}`,
    ...(appVersion ? { "X-Quin-App-Version": appVersion } : {}),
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
