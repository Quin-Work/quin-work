import type { RuntimeConfig } from "@luan/contracts";

/**
 * 称呼与身份（PRD-Luan-Work.md N7）的合并：
 * **调用方显式给的优先，其次配置文件**；两边都没值才算"没配"。
 *
 * 为什么逐字段合并而不是整体覆盖：用户可能只在配置文件里写了称呼（"叫我老板"），
 * 而某次调用只想临时改语气。整体覆盖会让"改语气"顺手把称呼抹掉，而那种丢失
 * 用户要等到模型下一句话称呼变了才会发现。
 */
export function resolvePersona(
  override: RuntimeConfig["persona"] | undefined,
  fromConfigFile: RuntimeConfig["persona"] | undefined,
): RuntimeConfig["persona"] | undefined {
  const merged = { ...fromConfigFile, ...stripUndefined(override) };
  return Object.keys(merged).length > 0 ? merged : undefined;
}

function stripUndefined<T extends object>(value: T | undefined): T {
  if (!value) return {} as T;
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== ""),
  ) as T;
}
