/**
 * DeepSeek Reasonix Studio 数据根解析。
 *
 * home：`REASONIX_HOME` > Windows `%APPDATA%\reasonix` / 其它平台 `~/.reasonix`；
 * state：`REASONIX_STATE_HOME` > `<home>/config.toml` 的 `[storage].state` > home。
 * 只识别 `[storage]` 段里的 `state` 键（轻量文本解析，不完整实现 TOML 语义），
 * 免得为一个键引入整份配置解析器并接受注释/多行等边界差异。
 */
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

/** 去掉 TOML 标量值两侧成对的单/双引号，返回去空白后的文本。 */
function stripTomlScalarQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * 从 config.toml 文本中取 `[storage]` 段的 `state` 值。
 *
 * 仅做行级轻量解析：遇到 `[...]` 段头切换当前段（子段 `[storage.extra]` 不算 `[storage]`），
 * 行内 `#` 之后视作注释。取不到时返回 undefined。
 */
export function parseReasonixStorageStateFromToml(text: string): string | undefined {
  let inStorage = false;
  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.replace(/#.*$/u, "").trim();
    if (!line) continue;
    if (line.startsWith("[") && line.endsWith("]")) {
      inStorage = line === "[storage]";
      continue;
    }
    if (!inStorage) continue;
    const match = /^state\s*=\s*(.+)$/u.exec(line);
    if (match?.[1]) {
      const value = stripTomlScalarQuotes(match[1]);
      if (value) return value;
    }
  }
  return undefined;
}

/**
 * 解析 Reasonix 的 home 与 state 两个根目录。
 *
 * state 的 `[storage].state` 若为相对路径，按相对 home 解析。
 */
export async function resolveReasonixRoots(input: {
  home?: string;
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
} = {}): Promise<{ home: string; state: string }> {
  const env = input.env ?? process.env;
  const platform = input.platform ?? process.platform;
  const userHome = input.home ?? homedir();
  const explicitHome = env.REASONIX_HOME?.trim();
  const home = explicitHome
    ? resolve(explicitHome)
    : platform === "win32"
      ? join(env.APPDATA?.trim() || join(userHome, "AppData", "Roaming"), "reasonix")
      : join(userHome, ".reasonix");
  const explicitState = env.REASONIX_STATE_HOME?.trim();
  if (explicitState) {
    return { home, state: resolve(explicitState) };
  }
  try {
    const stateFromConfig = parseReasonixStorageStateFromToml(
      await readFile(join(home, "config.toml"), "utf-8"),
    );
    if (stateFromConfig) {
      return {
        home,
        state: isAbsolute(stateFromConfig) ? resolve(stateFromConfig) : resolve(home, stateFromConfig),
      };
    }
  } catch {
    // 没有 config.toml 或不可读：state 默认就是 home。
  }
  return { home, state: home };
}
