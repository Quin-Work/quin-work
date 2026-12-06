import { readFile } from "node:fs/promises";
import {
  resolvePreinstalledToolsCatalog,
  type PreinstalledToolConfiguration,
} from "@quin/shared/preinstalled-tools";
import preinstalledToolCatalog from "#src/preinstalled-tools/catalog.json" with { type: "json" };

declare const __QUIN_PREINSTALL_TEST_BUILD__: boolean | undefined;

/**
 * 资源源没有内置默认值：上游把官方 CDN（cdn-zcode.z.ai）写死在代码里，Quin 不接官方服务，
 * 由部署方通过环境变量提供基址；未配置时所有工具仍出现在列表里，目标为 null，
 * UI 显示「未配置资源源」而不是报错（见 docs/preinstalled-tools）。
 */
const PREINSTALLED_TOOLS_CDN_BASE_URL_ENV = "QUIN_PREINSTALLED_TOOLS_CDN_BASE_URL";

/** 逗号分隔、按书写顺序使用候选基址；未配置返回空列表。 */
function resolvePreinstalledToolsCdnBaseUrls(): string[] {
  const override = process.env[PREINSTALLED_TOOLS_CDN_BASE_URL_ENV]
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return override ?? [];
}

/**
 * Main 只装配构建配置；Host 无需等待本次读取或工具初始化。
 * 返回 null 表示清单不可用：工具归属未知，预装进程不得按 catalog 回收任何入口或目录。
 * 修复原因：此前任何装配失败都在 Main 变成空列表，预装进程把它当作全部工具移出 catalog，
 * 撤销入口并删除已安装资源（含 Python 附加区）。
 */
export async function loadPreinstalledToolsCatalog(logger: {
  error(...args: unknown[]): void;
  info?(...args: unknown[]): void;
}): Promise<PreinstalledToolConfiguration[] | null> {
  try {
    const catalog: unknown =
      typeof __QUIN_PREINSTALL_TEST_BUILD__ !== "undefined" &&
      __QUIN_PREINSTALL_TEST_BUILD__ &&
      process.env.QUIN_E2E_PREINSTALLED_TOOLS_CATALOG
        ? JSON.parse(await readFile(process.env.QUIN_E2E_PREINSTALLED_TOOLS_CATALOG, "utf8"))
        : preinstalledToolCatalog;
    const downloadBaseUrls = resolvePreinstalledToolsCdnBaseUrls();
    if (downloadBaseUrls.length === 0)
      logger.info?.(
        `[preinstalled-tools] ${PREINSTALLED_TOOLS_CDN_BASE_URL_ENV} is not configured; tools are listed without a download target`,
      );
    const { tools, downloadBaseUrlsError } = resolvePreinstalledToolsCatalog(
      catalog,
      process.platform,
      process.arch,
      downloadBaseUrls,
    );
    if (downloadBaseUrlsError && downloadBaseUrls.length > 0)
      logger.error(
        `[preinstalled-tools] invalid ${PREINSTALLED_TOOLS_CDN_BASE_URL_ENV}; all tools have no target`,
        downloadBaseUrlsError,
      );
    return tools;
  } catch (error) {
    logger.error("[preinstalled-tools] invalid static target configuration", error);
    return null;
  }
}
