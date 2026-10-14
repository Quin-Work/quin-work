// macOS 托管偏好载体（PRD-Luan-Work.md FR-9.11）
// ==============================================
// macOS 上没有注册表：MDM 用**配置描述文件**把策略强制写进一个 CFPreferences 域
// （见 `managed-policy-macos.ts` 的生成侧）。这里只做**读取**：
//
//   - `defaults export <域> -` 把该域导出成 plist（XML），再用系统自带的
//     `plutil -convert json -o - -- -` 转成 JSON——两个都是 macOS 自带命令，
//     不需要原生模块，也不需要管理员权限去读；
//   - 域不存在 = 没有策略（与文件缺失同义），不是错误；
//   - `defaults` 用不了 → 返回 `unavailable`，由调用方决定怎么办（那说明环境异常，值得留痕）。
//
// 为什么绕两跳而不是自带 plist 解析：plist 有二进制与 XML 两种形态、还有日期/数据这类
// 我们不需要的类型，自己解析等于自己实现一个格式；`plutil` 是系统组件，行为随系统走。

import { spawnSync } from "node:child_process";
import {
  MACOS_POLICY_PREFERENCES_DOMAIN,
  type ManagedPolicyPreferenceValues,
} from "./managed-policy.js";

export interface ManagedPolicyPreferencesExecResult {
  readonly status: number | null;
  readonly stdout: string;
}

/** 注入执行（测试用）：`input` 是喂给子进程 stdin 的内容（`plutil` 那一跳要用）。 */
export type ManagedPolicyPreferencesExec = (
  command: string,
  args: readonly string[],
  input?: string,
) => ManagedPolicyPreferencesExecResult;

/**
 * 二次探测用的域：macOS 上必然存在。
 *
 * 用它区分"我们的域不存在"（正常）与"defaults 用不了"（异常）——两者的退出码都是 1，
 * 而后者如果被当成"没有策略"，表现是**约束被静默丢弃**。
 */
export const MANAGED_POLICY_PREFERENCES_PROBE_DOMAIN = "NSGlobalDomain";

/** 把域导出成 plist 的命令（读取侧与文档共用一处字面量）。 */
export const MANAGED_POLICY_PREFERENCES_EXPORT_COMMAND = "defaults";

export interface ReadManagedPolicyPreferencesInput {
  readonly exec?: ManagedPolicyPreferencesExec | undefined;
  readonly platform?: string | undefined;
  readonly domain?: string | undefined;
  readonly probeDomain?: string | undefined;
}

export type ManagedPolicyPreferencesRead =
  | { readonly kind: "none" }
  | { readonly kind: "values"; readonly values: ManagedPolicyPreferenceValues }
  | { readonly kind: "unavailable"; readonly reason: string };

function defaultExec(): ManagedPolicyPreferencesExec {
  return (command, args, input) => {
    const result = spawnSync(command, [...args], input === undefined ? { encoding: "utf8" } : { encoding: "utf8", input });
    return { status: result.status, stdout: result.stdout ?? "" };
  };
}

/**
 * 解析 `plutil -convert json` 的输出。
 *
 * 只有"整份是 JSON 对象"才算成功：数组/标量/空输出都说明这条链没按预期工作，
 * 报出来比当成"没有策略"安全。
 */
export function parsePreferencesJson(text: string): ManagedPolicyPreferencesRead {
  const trimmed = text.trim();
  if (trimmed === "") return { kind: "none" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    return { kind: "unavailable", reason: `托管偏好转成 JSON 后无法解析：${error instanceof Error ? error.message : String(error)}` };
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { kind: "unavailable", reason: "托管偏好的 JSON 顶层不是对象，无法当作策略读取" };
  }
  const values = parsed as Record<string, unknown>;
  return Object.keys(values).length === 0 ? { kind: "none" } : { kind: "values", values };
}

export function readManagedPolicyPreferences(input: ReadManagedPolicyPreferencesInput = {}): ManagedPolicyPreferencesRead {
  const platform = input.platform ?? process.platform;
  // 非 macOS 上没有这个载体：报 `none` 而不是 `unavailable`——那是"不正常"，而这不是。
  if (platform !== "darwin") return { kind: "none" };

  const domain = input.domain ?? MACOS_POLICY_PREFERENCES_DOMAIN;
  const probeDomain = input.probeDomain ?? MANAGED_POLICY_PREFERENCES_PROBE_DOMAIN;
  const exec = input.exec ?? defaultExec();

  const exported = exec(MANAGED_POLICY_PREFERENCES_EXPORT_COMMAND, ["export", domain, "-"]);
  if (exported.status !== 0) {
    const probe = exec(MANAGED_POLICY_PREFERENCES_EXPORT_COMMAND, ["export", probeDomain, "-"]);
    if (probe.status !== 0) {
      return {
        kind: "unavailable",
        reason: "defaults 无法导出偏好域（二次探测同样失败），无法确认是否存在托管策略",
      };
    }
    return { kind: "none" };
  }

  const converted = exec("plutil", ["-convert", "json", "-o", "-", "--", "-"], exported.stdout);
  if (converted.status !== 0) {
    return { kind: "unavailable", reason: "plutil 无法把托管偏好转成 JSON，读不到策略内容" };
  }
  return parsePreferencesJson(converted.stdout);
}

/**
 * 给 `loadManagedPolicy` 用的薄封装：读到值就返回，载体坏了就**抛**。
 *
 * 抛而不是返回"没有策略"：前者由 `loadManagedPolicy` 转成 `invalid`（fail-closed），
 * 后者会静默丢掉约束。与注册表载体（`readRegistryValuesForPolicy`）语义完全一致。
 */
export function readPreferencesValuesForPolicy(): ManagedPolicyPreferenceValues | undefined {
  const read = readManagedPolicyPreferences({});
  if (read.kind === "values") return { ...read.values };
  if (read.kind === "unavailable") throw new Error(read.reason);
  return undefined;
}
