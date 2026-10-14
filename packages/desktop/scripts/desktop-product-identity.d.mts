/**
 * desktop-product-identity.mjs 的类型声明。
 *
 * 该脚本是构建期身份解析的单一来源，被 main 直接 import；main 的 tsconfig 未开 allowJs，
 * 且 scripts/ 在 rootDir(src) 之外，所以补一份只描述公开导出的声明文件。
 * 字段形状与脚本里的 PRODUCTION_IDENTITY / PREVIEW_IDENTITY 保持一致。
 */

export interface DesktopProductIdentity {
  flavor: "production" | "preview";
  appId: string;
  productName: string;
  linuxExecutableName: string;
  linuxPackageName: string;
  cuaHelperInstallVariant: string | null;
}

export interface DesktopRuntimeContext {
  isPackaged?: boolean;
}

export declare const QUIN_PREVIEW_IDENTITY_ENV: string;

export declare const desktopProductIdentities: Readonly<
  Record<DesktopProductIdentity["flavor"], DesktopProductIdentity>
>;

export declare function isPreviewIdentityRequested(env?: NodeJS.ProcessEnv): boolean;

export declare function resolveDesktopProductFlavor(
  env?: NodeJS.ProcessEnv,
): DesktopProductIdentity["flavor"];

export declare function resolveDesktopProductIdentity(
  env?: NodeJS.ProcessEnv,
): DesktopProductIdentity;

export declare function resolveDesktopArtifactSuffix(env?: NodeJS.ProcessEnv): "" | "_TEST";

export declare function resolveWindowsAppUserModelIdForFlavor(
  flavor: DesktopProductIdentity["flavor"],
  runtime?: DesktopRuntimeContext,
): string;

export declare function resolveWindowsAppUserModelId(
  env?: NodeJS.ProcessEnv,
  runtime?: DesktopRuntimeContext,
): string;
