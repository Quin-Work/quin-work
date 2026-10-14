export type QuinEnv = "test" | "production";
/** 安装包身份：决定应用名、app id、Electron 数据目录与更新策略；与后端环境 `QuinEnv` 是两个轴。 */
export type QuinProductFlavor = "production" | "preview";

// 非构建环境（如 e2e 测试的 mocha）下 define 不存在，用 typeof 检查 + fallback 避免 ReferenceError
declare const __QUIN_ENV__: string;
declare const __QUIN_PRODUCT_FLAVOR__: string;
declare const __QUIN_AUTO_UPDATE_ENABLED__: boolean;

export function normalizeQuinEnv(value: string | undefined): QuinEnv {
  return value?.trim().toLowerCase() === "production" ? "production" : "test";
}

export const QUIN_ENV = normalizeQuinEnv(
  typeof __QUIN_ENV__ !== "undefined" ? __QUIN_ENV__ : undefined,
);

/**
 * 身份缺省跟随后端环境（test → preview，production → production）。
 * 桌面构建通过 `QUIN_PREVIEW_IDENTITY=1` 显式注入 preview，得到连接生产后端的 Preview 包；
 * 未注入 define 的 bundle（web、CLI、测试）沿用旧的单轴语义。
 */
export function normalizeQuinProductFlavor(
  value: string | undefined,
  quinEnv: QuinEnv,
): QuinProductFlavor {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "production" || normalized === "preview") {
    return normalized;
  }
  return quinEnv === "production" ? "production" : "preview";
}

export const QUIN_PRODUCT_FLAVOR = normalizeQuinProductFlavor(
  typeof __QUIN_PRODUCT_FLAVOR__ !== "undefined" ? __QUIN_PRODUCT_FLAVOR__ : undefined,
  QUIN_ENV,
);
export const QUIN_APP_VERSION_ENV = "QUIN_APP_VERSION" as const;
export const QUIN_BUILD_COMMIT_ID_ENV = "QUIN_BUILD_COMMIT_ID" as const;

// ── 运行时环境变量（不经过编译打包，启动时从 process.env 读取） ──
// 启用调试模式，值为 inspect-brk 的端口号，如 QUIN_DEBUG=9230
export const RUNTIME_QUIN_DEBUG =
  typeof process !== "undefined" ? process.env.QUIN_DEBUG : undefined;

// ── 构建期可选能力（见 docs/desktop/build-time-optional-capabilities.md），未注入时一律关闭 ──
/** 桌面自动更新是否启用。 */
export const QUIN_AUTO_UPDATE_ENABLED: boolean =
  typeof __QUIN_AUTO_UPDATE_ENABLED__ !== "undefined" ? __QUIN_AUTO_UPDATE_ENABLED__ : false;
