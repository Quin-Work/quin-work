import type { LuanRuntimeEnv } from "./runtimeEnv.js";

export type LuanEnv = "test" | "production";
/** 安装包身份：决定应用名、app id、Electron 数据目录与更新策略；与后端环境 `LuanEnv` 是两个轴。 */
export type LuanProductFlavor = "production" | "preview";
export type ArmsRumEnv = "local" | "prod";

// 非构建环境（如 e2e 测试的 mocha）下 define 不存在，用 typeof 检查 + fallback 避免 ReferenceError
declare const __LUAN_ENV__: string;
declare const __LUAN_PRODUCT_FLAVOR__: string;
declare const __LUAN_ARMS_RUM_ENDPOINT__: string;
declare const __LUAN_TELEMETRY_REPORT_ENDPOINT__: string;
declare const __LUAN_AUTO_UPDATE_ENABLED__: boolean;

export function normalizeLuanEnv(value: string | undefined): LuanEnv {
  return value?.trim().toLowerCase() === "production" ? "production" : "test";
}

export const LUAN_ENV = normalizeLuanEnv(
  typeof __LUAN_ENV__ !== "undefined" ? __LUAN_ENV__ : undefined,
);

/**
 * 身份缺省跟随后端环境（test → preview，production → production）。
 * 桌面构建通过 `LUAN_PREVIEW_IDENTITY=1` 显式注入 preview，得到连接生产后端的 Preview 包；
 * 未注入 define 的 bundle（web、CLI、测试）沿用旧的单轴语义。
 */
export function normalizeLuanProductFlavor(
  value: string | undefined,
  luanEnv: LuanEnv,
): LuanProductFlavor {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "production" || normalized === "preview") {
    return normalized;
  }
  return luanEnv === "production" ? "production" : "preview";
}

export const LUAN_PRODUCT_FLAVOR = normalizeLuanProductFlavor(
  typeof __LUAN_PRODUCT_FLAVOR__ !== "undefined" ? __LUAN_PRODUCT_FLAVOR__ : undefined,
  LUAN_ENV,
);
export const LUAN_APP_VERSION_ENV = "LUAN_APP_VERSION" as const;
export const LUAN_BUILD_COMMIT_ID_ENV = "LUAN_BUILD_COMMIT_ID" as const;

// ── 运行时环境变量（不经过编译打包，启动时从 process.env 读取） ──
// 启用调试模式，值为 inspect-brk 的端口号，如 LUAN_DEBUG=9230
export const RUNTIME_LUAN_DEBUG =
  typeof process !== "undefined" ? process.env.LUAN_DEBUG : undefined;

/**
 * 遥测总开关（PRD-Luan-Work.md FR-3.6）。
 *
 * **默认关闭**，这是 PRD 的硬要求（"遥测默认关闭 + 首次运行显式询问 + 设置页开关"）。
 * 此前这里是写死的 `true`：虽然端点未配置时不会真的上报，但那让"默认关闭"变成
 * 一句依赖运维配置的承诺，而不是代码事实。
 *
 * 现在两条路都要求**显式**：编译期这里是 false，运行时还要有端点
 * （`LUAN_TELEMETRY_REPORT_ENDPOINT` / `LUAN_ARMS_RUM_ENDPOINT`）并且环境变量
 * `LUAN_TELEMETRY=1/on/true` 明确打开。设置页开关落地后会接管这一层。
 */
const telemetryEnvFlag = (() => {
  if (typeof process === "undefined") return "";
  return String(process.env.LUAN_TELEMETRY ?? "")
    .trim()
    .toLowerCase();
})();

export const LUAN_TELEMETRY_ENABLED: boolean =
  telemetryEnvFlag === "1" || telemetryEnvFlag === "true" || telemetryEnvFlag === "on";

/** 数仓事件上报端点：由运行时环境变量提供，未配置即停用，构建产物不内嵌。 */
export const LUAN_TELEMETRY_REPORT_ENDPOINT =
  typeof process !== "undefined" ? (process.env.LUAN_TELEMETRY_REPORT_ENDPOINT ?? "") : "";

/** ARMS RUM 接入端点：由运行时环境变量提供，未配置即停用，构建产物不内嵌。 */
export const LUAN_ARMS_RUM_ENDPOINT =
  typeof process !== "undefined" ? (process.env.LUAN_ARMS_RUM_ENDPOINT ?? "") : "";

// ── 构建期可选能力（见 docs/desktop/build-time-optional-capabilities.md），未注入时一律关闭 ──
/** 桌面自动更新是否启用。 */
export const LUAN_AUTO_UPDATE_ENABLED: boolean =
  typeof __LUAN_AUTO_UPDATE_ENABLED__ !== "undefined" ? __LUAN_AUTO_UPDATE_ENABLED__ : false;

/** 将本地运行态与编译期 LUAN_ENV 映射为 ARMS 控制台识别的上报环境标签 */
export function mapLuanEnvToArmsRumEnv(runtimeEnv: LuanRuntimeEnv): ArmsRumEnv {
  return runtimeEnv !== "development" && LUAN_ENV === "production" ? "prod" : "local";
}
