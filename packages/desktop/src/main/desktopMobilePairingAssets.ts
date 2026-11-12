import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

/** 手机配对服务启动所需的 repo 内产物位置。 */
export interface ServerRuntimeAssets {
  repoRoot: string;
  serverEntry: string;
  webStaticRoot: string;
  tsxLoader: string;
}

/**
 * 解析 server 发行产物、web 静态目录与 tsx loader。开发态在仓库内；打包后三者都应随
 * resources 下发（当前桌面发行未包含 server 包，缺失时如实报错，不静默退化）。
 */
export function resolveServerAssets(): ServerRuntimeAssets | null {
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
