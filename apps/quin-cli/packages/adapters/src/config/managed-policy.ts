// 托管策略（Managed Policy，PRD-Quin-Work.md FR-9.11）
// ===================================================
// 企业里"这台机器上不许关沙箱"必须由**机器上的策略文件**说了算，而不是用户自己的配置。
// 本模块提供三件事：
//
//   1. **读取**：从各平台的托管位置读一份 JSON 策略（路径见 `resolveManagedPolicyFilePath`）；
//   2. **校验**：白名单式严格校验。**不认识的键必须报错**——策略文件里一个拼错的键，
//      在"忽略未知键"的实现下会表现为"管理员以为配了、实际没生效"，那是安全漏洞而不是兼容问题；
//   3. **合并**（`mergeManagedPolicy`）：**更严者胜**，且只紧不松。合并结果是纯函数产物，
//      并把每一条"被策略改掉的值"记进 `applied`，供日志与 UI 回答"为什么我改不了这个开关"。
//
// 明确不做（写在这里，避免被当成"已经支持"）：
//   - macOS `.plist` / Windows 注册表 / ADMX 模板的**原生**读取与映射没有实现，
//     三端统一走同一份 JSON（各平台的默认路径不同，见下）；
//   - 不做策略的签名校验：能写那个路径的人本来就能改这台机器上的任何东西；
//   - 不做"策略下发/心跳"：托管策略是部署产物，不是运行时协议。

import { existsSync, readFileSync } from "node:fs";
import type { CollaborationMode, RuntimeConfig } from "@quin/contracts";
import { MANAGED_POLICY_PATHS } from "@quin/shared";

/** 显式指定策略文件路径；未设置时按平台默认位置探测。 */
export const MANAGED_POLICY_FILE_ENV = "QUIN_MANAGED_POLICY_FILE";

/** Windows 注册表载体（Read only）：`Policies` 子树是 Windows 上"管理员策略"的约定位置。 */
export const MANAGED_POLICY_REGISTRY_KEY = "HKLM\\SOFTWARE\\Policies\\Quin";

/**
 * macOS 的托管偏好域：MDM 描述文件（`.mobileconfig`）把策略强制写进这个 CFPreferences 域。
 *
 * 放在这里而不是 macOS 模块里：它同时是**读取侧**的标签（`loadManagedPolicy` 报"策略来自哪"），
 * 而读取侧不能反向依赖生成侧（那会绕成循环）。
 */
export const MACOS_POLICY_PREFERENCES_DOMAIN = "com.quinwork.Quin";

/** 偏好域里的值（原生类型）：布尔/字符串/字符串数组。 */
export type ManagedPolicyPreferenceValues = Readonly<Record<string, unknown>>;

/** 注册表里的值（已解析成标量）：值名 → DWORD/SZ。 */
export type ManagedPolicyRegistryValues = Readonly<Record<string, string | number>>;

/**
 * 注册表值名 → 策略键。
 *
 * 用帕斯卡命名的**显式白名单**而不是"大小写不敏感地猜"：注册表值名大小写不敏感，
 * 但拼写错误的后果与策略文件里的未知键一样——约束静默失效。
 */
/**
 * 注册表值名 → 策略键。**导出**是因为 ADMX 模板也按这份映射生成：
 * 模板与读取各写一份的后果是"组策略里配了、程序读不到"，而管理员只会怀疑自己配错了。
 */
export const REGISTRY_VALUE_MAP = {
  AllowedPermissionModes: "allowedPermissionModes",
  CaCertFile: "caCertFile",
  DisableMcp: "disableMcp",
  DisableMemory: "disableMemory",
  DisablePlugins: "disablePlugins",
  DisallowedTools: "disallowedTools",
  FallbackMode: "fallbackMode",
  ForbidAutoApproveHighRisk: "forbidAutoApproveHighRisk",
  ForbidMediumRiskInAuto: "forbidMediumRiskInAuto",
  HttpProxy: "httpProxy",
  RequireSandbox: "requireSandbox",
} as const;

export const BOOLEAN_POLICY_KEYS = new Set([
  "disableMcp",
  "disableMemory",
  "disablePlugins",
  "forbidAutoApproveHighRisk",
  "forbidMediumRiskInAuto",
  "requireSandbox",
]);
// `fallbackMode` 也在这一类：它漏掉时不会报错，只会让白名单策略在解析阶段以"缺少 fallbackMode"
// 失败——原因指错地方（看起来像管理员没写，实际是我们没映射）。这类"静默丢字段"正是本模块
// 最该防的错，所以下面还留了一条覆盖用例，逐个值名验证它真的落到了策略对象上。
export const STRING_POLICY_KEYS = new Set(["caCertFile", "fallbackMode", "httpProxy"]);
export const LIST_POLICY_KEYS = new Set(["disallowedTools", "allowedPermissionModes"]);

/**
 * 注册表值 → 策略对象（仍然走 `parseManagedPolicy` 的严格校验）。
 *
 * DWORD 按布尔解释（`0` = false、非 `0` = true）：组策略把开关写成 DWORD 是惯例，
 * 而把 `2` 当成 true 是我们**明确接受**的宽松——它的方向仍然是"更严"。
 */
export function policyFromRegistryValues(values: ManagedPolicyRegistryValues): ManagedPolicyParse {
  const raw: Record<string, unknown> = {};
  const unknown: string[] = [];
  for (const [name, value] of Object.entries(values)) {
    const policyKey = (REGISTRY_VALUE_MAP as Record<string, string | undefined>)[name];
    if (!policyKey) {
      unknown.push(name);
      continue;
    }
    if (BOOLEAN_POLICY_KEYS.has(policyKey)) {
      if (typeof value === "number") raw[policyKey] = value !== 0;
      else raw[policyKey] = value === "1" || value.toLowerCase() === "true";
      continue;
    }
    if (STRING_POLICY_KEYS.has(policyKey)) {
      raw[policyKey] = String(value);
      continue;
    }
    if (LIST_POLICY_KEYS.has(policyKey)) {
      raw[policyKey] = String(value)
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => entry !== "");
    }
  }
  if (unknown.length > 0) {
    return { ok: false, reason: `注册表包含未知值名：${unknown.join(", ")}（拼错的值名会被静默忽略，因此这里直接拒绝）` };
  }
  return parseManagedPolicy(raw);
}

/**
 * 偏好域里的值 → 策略对象（仍然走 `parseManagedPolicy` 的严格校验）。
 *
 * 与注册表载体的区别在于**类型是原生的**：偏好里布尔就是布尔、数组就是数组，不需要
 * "逗号分隔字符串"这类编解码。因此这里只做形状收窄，不做字符串解析——把 `1` 当成 `true`
 * 之类的宽松留给了注册表（那是 Windows 的惯例），并不搬到 macOS。
 */
export function policyFromPreferenceValues(values: ManagedPolicyPreferenceValues): ManagedPolicyParse {
  const raw: Record<string, unknown> = {};
  const malformed: string[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "boolean" || typeof value === "string") {
      raw[key] = value;
      continue;
    }
    if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) {
      raw[key] = [...(value as string[])];
      continue;
    }
    // 未知键交给 `parseManagedPolicy` 拒绝（那里的报错更清楚：列名字）；这里只拦类型不对的。
    if (ALLOWED_KEYS.has(key)) malformed.push(key);
    else raw[key] = value;
  }
  if (malformed.length > 0) {
    return {
      ok: false,
      reason: `托管偏好里的 ${malformed.join(", ")} 类型不对（布尔键要布尔、字符串键要字符串、清单键要字符串数组）`,
    };
  }
  return parseManagedPolicy(raw);
}

/**
 * 平台默认位置：**管理员可写、普通用户不可写**是这三个路径的共同点。
 *
 * 从 `@quin/shared` 取：界面进程也要知道这些路径（"策略锁定"的提示），两边各写一份必然漂移。
 */
export { MANAGED_POLICY_PATHS };

export type ManagedPolicyPlatform = keyof typeof MANAGED_POLICY_PATHS | (string & {});

export interface ResolveManagedPolicyPathInput {
  readonly env?: NodeJS.ProcessEnv | undefined;
  readonly platform?: string | undefined;
}

/**
 * 策略文件位置：显式环境变量优先，否则按平台默认位置（并返回它**是否存在**）。
 *
 * 不做"用户目录下的策略文件"：那等于让用户自己决定自己受什么约束。
 */
export function resolveManagedPolicyFilePath(input: ResolveManagedPolicyPathInput = {}): {
  readonly explicit: boolean;
  readonly exists: boolean;
  readonly path: string | undefined;
} {
  const env = input.env ?? process.env;
  const platform = input.platform ?? process.platform;
  const explicitPath = env[MANAGED_POLICY_FILE_ENV]?.trim();
  if (explicitPath) return { exists: existsSync(explicitPath), explicit: true, path: explicitPath };
  const path = (MANAGED_POLICY_PATHS as Record<string, string | undefined>)[platform];
  if (!path) return { exists: false, explicit: false, path: undefined };
  return { exists: existsSync(path), explicit: false, path };
}

const COLLABORATION_MODES: readonly CollaborationMode[] = ["plan", "build", "edit", "yolo", "auto"];

export interface ManagedPolicy {
  /** 允许的权限模式白名单。与 `fallbackMode` **必须成对出现**（见下）。 */
  readonly allowedPermissionModes?: readonly CollaborationMode[] | undefined;
  /**
   * 用户请求了白名单外的模式时改用它。
   *
   * 为什么**不**自己排一个"严格程度"顺序：`plan` / `build` / `edit` 的差别是"哪些工具可写"、
   * `auto` 目前是未实现即拒绝、`yolo` 直通，它们不是一条线性梯子。让管理员显式指定回退值，
   * 比我们猜一个顺序然后猜错方向（把限制放松）要安全得多；因此两者缺一即为**配置错误**。
   */
  readonly fallbackMode?: CollaborationMode | undefined;
  readonly caCertFile?: string | undefined;
  /** 追加到禁用工具清单。与用户配置**取并集**：用户只能加，不能减。 */
  readonly disallowedTools?: readonly string[] | undefined;
  readonly disableMcp?: boolean | undefined;
  readonly disableMemory?: boolean | undefined;
  readonly disablePlugins?: boolean | undefined;
  /** `false` 不允许被用户打开（`true` 不强制关闭，只是不拦）。 */
  readonly forbidAutoApproveHighRisk?: boolean | undefined;
  readonly forbidMediumRiskInAuto?: boolean | undefined;
  readonly httpProxy?: string | undefined;
  /** 强制开启 OS 沙箱（用户不能关）。 */
  readonly requireSandbox?: boolean | undefined;
}

export type ManagedPolicyParse =
  | { readonly ok: true; readonly policy: ManagedPolicy }
  | { readonly ok: false; readonly reason: string };

const ALLOWED_KEYS = new Set([
  "allowedPermissionModes",
  "caCertFile",
  "disallowedTools",
  "disableMcp",
  "disableMemory",
  "disablePlugins",
  "fallbackMode",
  "forbidAutoApproveHighRisk",
  "forbidMediumRiskInAuto",
  "httpProxy",
  "requireSandbox",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * 严格解析：未知键、类型错误、互相矛盾的组合都报错。
 *
 * **报错而不是忽略**是本模块最重要的一条决定：策略文件是唯一"管理员说了算"的输入，
 * 一个被静默忽略的键会让管理员以为约束已生效。
 */
export function parseManagedPolicy(raw: unknown): ManagedPolicyParse {
  if (!isRecord(raw)) return { ok: false, reason: "策略文件必须是一个 JSON 对象" };

  const unknown = Object.keys(raw).filter((key) => !ALLOWED_KEYS.has(key));
  if (unknown.length > 0) {
    return { ok: false, reason: `策略文件包含未知键：${unknown.join(", ")}（拼错的键会被静默忽略，因此这里直接拒绝）` };
  }

  const booleans: Record<string, boolean | undefined> = {};
  for (const key of [
    "disableMcp",
    "disableMemory",
    "disablePlugins",
    "forbidAutoApproveHighRisk",
    "forbidMediumRiskInAuto",
    "requireSandbox",
  ] as const) {
    const value = raw[key];
    if (value === undefined) continue;
    if (typeof value !== "boolean") return { ok: false, reason: `${key} 必须是布尔值` };
    booleans[key] = value;
  }

  const strings: Record<string, string | undefined> = {};
  for (const key of ["caCertFile", "httpProxy"] as const) {
    const value = raw[key];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.trim() === "") return { ok: false, reason: `${key} 必须是非空字符串` };
    strings[key] = value.trim();
  }

  let disallowedTools: readonly string[] | undefined;
  if (raw["disallowedTools"] !== undefined) {
    const value = raw["disallowedTools"];
    if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string" || entry.trim() === "")) {
      return { ok: false, reason: "disallowedTools 必须是非空字符串数组" };
    }
    disallowedTools = [...new Set((value as string[]).map((entry) => entry.trim()))];
  }

  let allowedPermissionModes: readonly CollaborationMode[] | undefined;
  if (raw["allowedPermissionModes"] !== undefined) {
    const value = raw["allowedPermissionModes"];
    if (!Array.isArray(value) || value.length === 0) {
      return { ok: false, reason: "allowedPermissionModes 必须是非空数组" };
    }
    for (const entry of value) {
      if (typeof entry !== "string" || !COLLABORATION_MODES.includes(entry as CollaborationMode)) {
        return { ok: false, reason: `allowedPermissionModes 含未知模式：${String(entry)}` };
      }
    }
    allowedPermissionModes = [...new Set(value as CollaborationMode[])];
  }

  const fallbackMode = raw["fallbackMode"];
  if (fallbackMode !== undefined) {
    if (typeof fallbackMode !== "string" || !COLLABORATION_MODES.includes(fallbackMode as CollaborationMode)) {
      return { ok: false, reason: `fallbackMode 不是已知模式：${String(fallbackMode)}` };
    }
  }
  // 成对出现的规矩：只给白名单会让"回退到哪"变成实现细节；只给回退值则没有白名单可回退。
  if (allowedPermissionModes !== undefined && fallbackMode === undefined) {
    return { ok: false, reason: "allowedPermissionModes 必须与 fallbackMode 一起给出（我们不会替你猜一个更松的模式）" };
  }
  if (fallbackMode !== undefined && allowedPermissionModes !== undefined && !allowedPermissionModes.includes(fallbackMode as CollaborationMode)) {
    return { ok: false, reason: "fallbackMode 必须在 allowedPermissionModes 之内，否则策略自相矛盾" };
  }

  return {
    ok: true,
    policy: {
      ...booleans,
      ...strings,
      ...(allowedPermissionModes === undefined ? {} : { allowedPermissionModes }),
      ...(fallbackMode === undefined ? {} : { fallbackMode: fallbackMode as CollaborationMode }),
      ...(disallowedTools === undefined ? {} : { disallowedTools }),
    },
  };
}

/** 一条被策略改掉的配置值（日志 / UI 用它回答"为什么这个开关是灰的"）。 */
export interface ManagedPolicyApplication {
  /** 策略里的键名（不是配置键）：`requireSandbox`、`allowedPermissionModes`…… */
  readonly by: keyof ManagedPolicy;
  /** 用户/项目配置里的原值（已序列化为字符串，便于日志）。 */
  readonly from: string;
  /** 策略强制后的值。 */
  readonly to: string;
}

export interface MergeManagedPolicyResult {
  readonly applied: readonly ManagedPolicyApplication[];
  readonly config: RuntimeConfig;
}

/**
 * 合并策略：**只紧不松**。
 *
 * 每条都遵循同一套判断：策略只能把某个开关**推向更严的一侧**，永远不会把它推回宽松。
 * 例如 `forbidAutoApproveHighRisk: false` 什么都不做（它没有要求"必须开着"），
 * 而 `true` 会把它关掉；`requireSandbox: true` 会强制打开，`false` 不强制关闭。
 */
export function mergeManagedPolicy(config: RuntimeConfig, policy: ManagedPolicy): MergeManagedPolicyResult {
  const applied: ManagedPolicyApplication[] = [];
  const next: RuntimeConfig = {
    ...config,
    features: { ...config.features },
    permission: { ...config.permission },
    sandbox: { ...config.sandbox },
  };

  if (policy.allowedPermissionModes && policy.fallbackMode) {
    if (!policy.allowedPermissionModes.includes(next.permission.mode)) {
      applied.push({ by: "allowedPermissionModes", from: next.permission.mode, to: policy.fallbackMode });
      next.permission.mode = policy.fallbackMode;
    }
  }

  if (policy.disallowedTools && policy.disallowedTools.length > 0) {
    const merged = [...new Set([...next.permission.disallowedTools, ...policy.disallowedTools])];
    if (merged.length !== next.permission.disallowedTools.length) {
      applied.push({
        by: "disallowedTools",
        from: next.permission.disallowedTools.join(","),
        to: merged.join(","),
      });
      next.permission.disallowedTools = merged;
    }
  }

  if (policy.forbidAutoApproveHighRisk === true && next.permission.autoApproveHighRisk) {
    applied.push({ by: "forbidAutoApproveHighRisk", from: "true", to: "false" });
    next.permission.autoApproveHighRisk = false;
  }
  if (policy.forbidMediumRiskInAuto === true && next.permission.allowMediumRiskInAuto) {
    applied.push({ by: "forbidMediumRiskInAuto", from: "true", to: "false" });
    next.permission.allowMediumRiskInAuto = false;
  }

  if (policy.requireSandbox === true && !next.sandbox.osEnabled) {
    applied.push({ by: "requireSandbox", from: "false", to: "true" });
    next.sandbox.osEnabled = true;
  }

  for (const [key, assign] of [
    ["disableMemory", () => {
      if (next.memory.use) applied.push({ by: "disableMemory", from: "true", to: "false" });
      next.memory.use = false;
    }],
    ["disablePlugins", () => {
      if (next.plugins.enabled) applied.push({ by: "disablePlugins", from: "true", to: "false" });
      next.plugins.enabled = false;
    }],
    ["disableMcp", () => {
      if (next.features.mcp) applied.push({ by: "disableMcp", from: "true", to: "false" });
      next.features.mcp = false;
    }],
  ] as const) {
    if (policy[key] === true) assign();
  }

  if (policy.httpProxy !== undefined && next.network.httpProxy !== policy.httpProxy) {
    applied.push({
      by: "httpProxy",
      from: next.network.httpProxy ?? "",
      to: policy.httpProxy,
    });
    next.network = { ...next.network, httpProxy: policy.httpProxy };
  }
  if (policy.caCertFile !== undefined && next.network.caCertFile !== policy.caCertFile) {
    applied.push({
      by: "caCertFile",
      from: next.network.caCertFile ?? "",
      to: policy.caCertFile,
    });
    next.network = { ...next.network, caCertFile: policy.caCertFile };
  }

  return { applied, config: next };
}

/**
 * 进程级缓存：策略是**部署产物**，一次启动内读到什么就一直是什么。
 *
 * 缓存的两个理由：① 每个命令/每次会话都要读一遍没有意义；② 更重要的——同一次运行里
 * 一半代码看到"有策略"、另一半看到"没有"，会让"为什么这个开关在这里被锁、在那里能改"
 * 变成不可复现的怪事。改了策略文件请重启进程。
 */
const managedPolicyCache = new Map<string, LoadManagedPolicyResult>();

export interface LoadManagedPolicyInput {
  readonly env?: NodeJS.ProcessEnv | undefined;
  readonly platform?: string | undefined;
  /** 注入读取（测试用）；缺省读真实文件系统。 */
  readonly readFile?: ((path: string) => string) | undefined;
  /**
   * 注入注册表载体（Windows）：调用方读到值就传进来，没读到传 `undefined`。
   * 抛异常表示**载体坏了**——那与"没有策略"必须分开（见 `LoadManagedPolicyResult`）。
   */
  readonly registryValues?: (() => ManagedPolicyRegistryValues | undefined) | undefined;
  /**
   * 注入托管偏好载体（macOS）：语义与注册表载体完全一样，只是值是原生类型。
   * 两个载体的**优先级按传入顺序**：先注册表、再偏好；同一台机器上不会同时存在这两个平台。
   */
  readonly preferenceValues?: (() => ManagedPolicyPreferenceValues | undefined) | undefined;
}

export type LoadManagedPolicyResult =
  | { readonly kind: "none" }
  | {
      readonly kind: "loaded";
      readonly policy: ManagedPolicy;
      /** 载体说明：文件路径，或 `registry:HKLM\...`。 */
      readonly path: string;
      /**
       * 两个载体同时存在时的提示：**文件优先于注册表**（显式写下这条规则，而不是发明一套
       * "两份策略怎么合并"的语义）。运维看到它就知道该删掉一个。
       */
      readonly shadowedRegistry: boolean;
    }
  /**
   * 文件存在但读不了/解析不了。**调用方应当拒绝启动**：把"策略读坏了"降级成"没有策略"，
   * 等于给攻击者一个把约束关掉的开关（改坏那个文件即可）。
   */
  | { readonly kind: "invalid"; readonly path: string; readonly reason: string };

export function loadManagedPolicy(input: LoadManagedPolicyInput = {}): LoadManagedPolicyResult {
  const location = resolveManagedPolicyFilePath(input);
  if (!location.path || !location.exists) return loadManagedPolicyFromCarriers(input);

  const read = input.readFile ?? ((path: string) => readFileSync(path, "utf8"));
  let text: string;
  try {
    text = read(location.path);
  } catch (error) {
    return {
      kind: "invalid",
      path: location.path,
      reason: `策略文件读不到：${error instanceof Error ? error.message : String(error)}`,
    };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return {
      kind: "invalid",
      path: location.path,
      reason: `策略文件不是合法 JSON：${error instanceof Error ? error.message : String(error)}`,
    };
  }

  const parsed = parseManagedPolicy(raw);
  if (!parsed.ok) return { kind: "invalid", path: location.path, reason: parsed.reason };

  // 文件与另一个载体（注册表 / 托管偏好）同时存在时以**文件**为准，但要把这件事说出来：
  // 静默选一个会让运维改了半天另一个载体却"没有变化"。
  let shadowedRegistry = false;
  for (const carrier of carrierReaders(input)) {
    try {
      shadowedRegistry = carrier.read() !== undefined;
    } catch {
      // 读另一个载体失败不影响"文件策略已生效"这个事实，因此只降级成"影子载体未知"。
      shadowedRegistry = false;
    }
    if (shadowedRegistry) break;
  }
  return { kind: "loaded", path: location.path, policy: parsed.policy, shadowedRegistry };
}

/** 一个"第二载体"：读到值就返回解析结果，没有策略返回 `undefined`，**抛异常表示载体坏了**。 */
interface PolicyCarrier {
  /** 报"策略来自哪"用的标签（进日志、doctor 与错误信息）。 */
  readonly label: string;
  readonly read: () => ManagedPolicyParse | undefined;
  readonly describe: string;
}

/**
 * 收集调用方注入的载体：注册表（Windows）与托管偏好（macOS）。
 *
 * 顺序就是优先级：同一台机器上只会存在其中一个，但顺序写死在这里，省得调用方去猜。
 */
function carrierReaders(input: LoadManagedPolicyInput): readonly PolicyCarrier[] {
  const carriers: PolicyCarrier[] = [];
  const registryValues = input.registryValues;
  if (registryValues) {
    carriers.push({
      describe: "注册表策略",
      label: `registry:${MANAGED_POLICY_REGISTRY_KEY}`,
      read: () => {
        const values = registryValues();
        return values === undefined ? undefined : policyFromRegistryValues(values);
      },
    });
  }
  const preferenceValues = input.preferenceValues;
  if (preferenceValues) {
    carriers.push({
      describe: "托管偏好策略",
      label: `preferences:${MACOS_POLICY_PREFERENCES_DOMAIN}`,
      read: () => {
        const values = preferenceValues();
        return values === undefined ? undefined : policyFromPreferenceValues(values);
      },
    });
  }
  return carriers;
}

/**
 * 没有策略文件时才看另一个载体；它坏了同样报 `invalid`（坏的载体不能当成没有策略）。
 *
 * 两个载体的报错文案都带上"是哪一个"（`describe` + 标签）：不然管理员面对一句
 * "读不到"根本不知道该去查注册表还是查描述文件。
 */
function loadManagedPolicyFromCarriers(input: LoadManagedPolicyInput): LoadManagedPolicyResult {
  const carriers = carrierReaders(input);
  // 没注入任何载体（平台不对，或调用方没接）时就是"没有策略"。
  if (carriers.length === 0) return { kind: "none" };
  let matched: { readonly carrier: PolicyCarrier; readonly parsed: ManagedPolicyParse | undefined } | undefined;
  for (const carrier of carriers) {
    let parsed: ManagedPolicyParse | undefined;
    try {
      parsed = carrier.read();
    } catch (error) {
      return {
        kind: "invalid",
        path: carrier.label,
        reason: `${carrier.describe}读不到：${error instanceof Error ? error.message : String(error)}`,
      };
    }
    if (parsed !== undefined) {
      matched = { carrier, parsed };
      break;
    }
  }
  if (!matched || matched.parsed === undefined) return { kind: "none" };
  const { carrier, parsed } = matched;
  return parsed.ok
    ? { kind: "loaded", path: carrier.label, policy: parsed.policy, shadowedRegistry: false }
    : { kind: "invalid", path: carrier.label, reason: parsed.reason };
}

/**
 * 带缓存的加载（生产路径用它）。
 *
 * 缓存键包含"显式路径 / 平台"与"接了哪些载体"，所以注入式的测试之间不会互相污染。
 */
export function loadManagedPolicyCached(input: LoadManagedPolicyInput = {}): LoadManagedPolicyResult {
  const location = resolveManagedPolicyFilePath(input);
  const carriers = `${input.registryValues === undefined ? "" : "registry"}+${input.preferenceValues === undefined ? "" : "preferences"}`;
  const key = `${location.path ?? "(none)"}|${carriers}`;
  const cached = managedPolicyCache.get(key);
  if (cached) return cached;
  const result = loadManagedPolicy(input);
  managedPolicyCache.set(key, result);
  return result;
}

/** 仅供测试：清掉缓存（缓存是刻意的跨调用状态，用例需要能重置它）。 */
export function resetManagedPolicyCache(): void {
  managedPolicyCache.clear();
}
