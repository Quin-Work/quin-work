import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

/** 手机配对服务启动所需的运行时产物位置。 */
export type ServerRuntimeAssets =
  | {
      /** 打包态：产物在 app.asar 内（electron-builder files 的 server-runtime/web-static）。 */
      packaged: true;
      repoRoot: string;
      serverEntry: string;
      webStaticRoot: string;
    }
  | {
      /** 开发态：仓库内产物 + tsx loader（wrapper 经 tsx 跑源码版 provider 配置）。 */
      packaged?: false;
      repoRoot: string;
      serverEntry: string;
      webStaticRoot: string;
      tsxLoader: string;
    };

/**
 * 解析 server 发行产物与 web 静态目录。
 *
 * - 打包态：electron-builder 把 `packages/server/dist` 与 `packages/web/dist` 以 FileSet 打进
 *   `app.asar/server-runtime`、`app.asar/web-static`（见 electron-builder.config.js 的 files）。
 *   必须放在 asar 内：入口 bundle 的裸依赖（yaml / undici / node-pty …）要沿 asar 根
 *   node_modules 解析，放到 extraResources 会解析不到。
 * - 开发态：仍是仓库布局（`packages/server/dist`、`packages/web/dist`、`node_modules/tsx`）。
 *
 * 都找不到时返回 null（调用方如实报 `server runtime assets not found`，不静默退化）。
 */
export function resolveServerAssets(): ServerRuntimeAssets | null {
  const resourcesPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  if (resourcesPath) {
    const appRoot = join(resourcesPath, "app.asar");
    const serverEntry = join(appRoot, "server-runtime", "entry-http.js");
    const webStaticRoot = join(appRoot, "web-static");
    if (existsSync(serverEntry) && existsSync(webStaticRoot)) {
      return { packaged: true, repoRoot: appRoot, serverEntry, webStaticRoot };
    }
  }
  const candidates: Array<{ root: string }> = [
    { root: process.cwd() },
    { root: join(process.cwd(), "..", "..") },
    { root: join(import.meta.dirname, "..", "..", "..", "..") },
  ];
  for (const { root } of candidates) {
    const serverEntry = join(root, "packages", "server", "dist", "entry-http.js");
    const webStaticRoot = join(root, "packages", "web", "dist");
    const tsxLoader = join(root, "node_modules", "tsx", "dist", "loader.mjs");
    if (existsSync(serverEntry) && existsSync(webStaticRoot) && existsSync(tsxLoader)) {
      return { repoRoot: root, serverEntry, webStaticRoot, tsxLoader };
    }
  }
  return null;
}

/**
 * 手机页是 `packages/web/dist` 的**静态构建**：dist 陈旧时页面会一直显示旧品牌/图标
 * （图标文件名不变，浏览器与 Service Worker 都会继续用缓存），而日志里只有「server 就绪」，
 * 排查时很容易误当成前端代码没生效。这里把「dist 比 web 源码旧」显式警告出来。
 */
export function warnIfWebStaticBuildIsStale(
  assets: Pick<ServerRuntimeAssets, "repoRoot" | "webStaticRoot">,
  logger: { warn: (...args: unknown[]) => void },
): void {
  try {
    const indexPath = join(assets.webStaticRoot, "index.html");
    if (!existsSync(indexPath)) return;
    const distMtimeMs = statSync(indexPath).mtimeMs;
    const sourceMtimeMs = statSync(
      join(assets.repoRoot, "packages", "web", "src", "main.tsx"),
    ).mtimeMs;
    if (distMtimeMs + 1000 < sourceMtimeMs) {
      logger.warn(
        `[mobile-pairing] web 静态构建早于源码（dist=${new Date(distMtimeMs).toISOString()}），手机页可能是旧版本；先跑 pnpm --filter @quin/web build`,
      );
    }
  } catch {
    // 诊断失败不影响配对服务本身。
  }
}
