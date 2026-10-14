// Windows 注册表载体（PRD-Quin-Work.md FR-9.11）
// =============================================
// 企业的 Windows 机器通常靠组策略/注册表下发约束，所以 `HKLM\SOFTWARE\Policies\Quin` 是
// 与"文件"并列的第二条载体。这里只做**读取**：
//
//   - 用 `reg.exe query`（Windows 自带，无需原生模块，也不需要管理员权限去**读**）；
//   - 键不存在 = 没有策略（与文件缺失同义），不是错误；
//   - `reg.exe` 本身缺失/被策略禁用 → 返回 `unavailable`，由调用方决定怎么办
//     （在 Windows 上它理应存在，缺了说明环境异常，值得留痕）。
//
// 值名与策略键的对应见 `policyFromRegistryValues`：**未知值名必须报错**，理由与策略文件的
// 未知键完全一样——拼错的值名在"忽略未知"的实现下等于约束没生效，而没人会发现。

import { spawnSync } from "node:child_process";
import { MANAGED_POLICY_REGISTRY_KEY, policyFromRegistryValues, type ManagedPolicyRegistryValues } from "./managed-policy.js";

/** 默认键：`Policies` 子树是 Windows 上"管理员策略"的约定位置。 */
export const MANAGED_POLICY_REGISTRY_KEY_DEFAULT = MANAGED_POLICY_REGISTRY_KEY;

/**
 * 二次探测用的键：Windows 上必然存在。
 *
 * 用它区分"我们的键不存在"（正常）与"reg.exe 用不了"（异常）——两者退出码都是 1，
 * 而后者如果被当成"没有策略"，表现是**约束被静默丢弃**。
 */
export const MANAGED_POLICY_REGISTRY_PROBE_KEY = "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion";

export interface ReadManagedPolicyRegistryInput {
  /** 注入执行（测试用）；缺省用 `reg.exe`。 */
  readonly exec?: ((args: readonly string[]) => { readonly status: number | null; readonly stdout: string }) | undefined;
  readonly key?: string | undefined;
  readonly platform?: string | undefined;
}

export type ManagedPolicyRegistryRead =
  | { readonly kind: "none" }
  | { readonly kind: "values"; readonly values: ManagedPolicyRegistryValues }
  | { readonly kind: "unavailable"; readonly reason: string };

/**
 * 解析 `reg query <key> /s` 的输出。
 *
 * 真实格式长这样（缩进不固定、值名里可能有空格）：
 *
 * ```
 * HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Quin
 *     RequireSandbox    REG_DWORD    0x1
 *     FallbackMode    REG_SZ    plan
 * ```
 *
 * 只认 `REG_DWORD` 与 `REG_SZ`：其余类型（`REG_BINARY`、`REG_MULTI_SZ` 等）**报错**而不是忽略——
 * 管理员写了 `REG_MULTI_SZ` 却不生效，比启动失败难查得多。
 */
/**
 * `%VAR%` 展开（`REG_EXPAND_SZ` 的语义）。
 *
 * 只展开**已存在**的环境变量，认不出的名字保持原样：把 `%FOO%` 悄悄变成空串会让策略里的路径
 * 指向当前目录，而那比"策略报错"危险得多。
 */
function expandEnvironment(value: string, env: NodeJS.ProcessEnv): string {
  return value.replace(/%([^%]+)%/gu, (whole, name: string) => env[name.toUpperCase()] ?? env[name] ?? whole);
}

export function parseRegQueryOutput(
  text: string,
  options: { readonly env?: NodeJS.ProcessEnv | undefined } = {},
): { readonly values: ManagedPolicyRegistryValues } | { readonly reason: string } {
  const values: Record<string, string | number> = {};
  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("HKEY_")) continue;
    const parts = line.split(/\s{2,}/u);
    if (parts.length < 3) continue;
    const [name, type, ...rest] = parts as [string, string, ...string[]];
    const value = rest.join("  ").trim();
    if (type === "REG_DWORD") {
      const parsed = Number.parseInt(value, 16);
      if (!Number.isFinite(parsed)) return { reason: `注册表值 ${name} 的 DWORD 无法解析：${value}` };
      values[name] = parsed;
      continue;
    }
    if (type === "REG_SZ") {
      values[name] = value;
      continue;
    }
    // `REG_EXPAND_SZ` 是路径类值的常见类型（`%ProgramData%\Quin\ca.pem`），
    // 当成不支持会让管理员用最自然写法配出来的策略直接启动失败。展开用当前进程环境，
    // 认不出的变量保持原样（见 `expandEnvironment`）。
    if (type === "REG_EXPAND_SZ") {
      values[name] = expandEnvironment(value, options.env ?? process.env);
      continue;
    }
    return { reason: `注册表值 ${name} 的类型 ${type} 不受支持（只支持 REG_DWORD 与 REG_SZ）` };
  }
  return { values };
}

export function readManagedPolicyRegistry(input: ReadManagedPolicyRegistryInput = {}): ManagedPolicyRegistryRead {
  const platform = input.platform ?? process.platform;
  // 非 Windows 上没有这个载体：报 `none` 而不是 `unavailable`——那是"不正常"，而这不是。
  if (platform !== "win32") return { kind: "none" };

  const key = input.key ?? MANAGED_POLICY_REGISTRY_KEY_DEFAULT;
  const run =
    input.exec ??
    ((args: readonly string[]) => {
      const result = spawnSync("reg.exe", [...args], { encoding: "utf8", windowsHide: true });
      return { status: result.status, stdout: result.stdout ?? "" };
    });

  const result = run(["query", key, "/s"]);
  if (result.status !== 0) {
    // 非零可能是两件完全不同的事：**键不存在**（正常状态，必须判成"没有策略"）与
    // **reg.exe 用不了**（环境异常，那时把"读不到"当成"没有策略"等于静默丢掉约束）。
    // 两者的退出码都是 1、stderr 还是本地代码页编码的，靠文本匹配不可靠；
    // 因此用一个**必然存在**的键做二次探测：它也读不到 ⇒ 是环境问题。
    const probe = run(["query", MANAGED_POLICY_REGISTRY_PROBE_KEY]);
    if (probe.status !== 0) {
      return { kind: "unavailable", reason: "reg.exe 无法查询注册表（二次探测同样失败），无法确认是否存在托管策略" };
    }
    return { kind: "none" };
  }

  const parsed = parseRegQueryOutput(result.stdout);
  if ("reason" in parsed) return { kind: "unavailable", reason: parsed.reason };

  const mapped = policyFromRegistryValues(parsed.values);
  if (!mapped.ok) return { kind: "unavailable", reason: mapped.reason };
  // 键存在但一个受支持的值都没有：等于没有策略（空键可能是卸载残留）。
  return Object.keys(parsed.values).length === 0 ? { kind: "none" } : { kind: "values", values: parsed.values };
}

/**
 * 给 `loadManagedPolicy` 用的薄封装：读到值就返回，载体坏了就**抛**。
 *
 * 抛而不是返回"没有策略"：前者由 `loadManagedPolicy` 转成 `invalid`（fail-closed），
 * 后者会静默丢掉约束。三个调用点（配置工厂、doctor、测试）因此共用同一套语义。
 */
export function readRegistryValuesForPolicy(): ManagedPolicyRegistryValues | undefined {
  const read = readManagedPolicyRegistry({});
  if (read.kind === "values") return { ...read.values };
  if (read.kind === "unavailable") throw new Error(read.reason);
  return undefined;
}
