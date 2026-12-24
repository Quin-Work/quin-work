import { homedir } from "node:os";
import { posix, win32 } from "node:path";

/**
 * Reasonix 的 home（skills/config.toml/plugins 都在其下）；state 另有解析（desktop main）。
 * 注入 platform 时使用对应平台的分隔符，保证跨平台单测与真实宿主路径口径一致。
 */
export function resolveReasonixHome(input: {
  home?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
} = {}): string {
  const env = input.env ?? process.env;
  const platform = input.platform ?? process.platform;
  const home = input.home ?? homedir();
  const explicit = env.REASONIX_HOME?.trim();
  if (explicit) return explicit;
  if (platform === "win32") {
    const appData = env.APPDATA?.trim();
    return appData
      ? win32.join(appData, "reasonix")
      : win32.join(home, "AppData", "Roaming", "reasonix");
  }
  return posix.join(home, ".reasonix");
}
