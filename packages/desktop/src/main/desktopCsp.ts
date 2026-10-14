import { app, type Session } from "electron";
import {
  buildAppContentSecurityPolicy,
  cspHeaderName,
  resolveCspEnforcement,
  resolveCspMode,
} from "@luan/shared";

/**
 * 给 Electron renderer 装 CSP（PRD-Luan-Work.md FR-6.11 的"三处"之一）。
 *
 * 为什么走 `onHeadersReceived` 而不是在 `index.html` 里写 `<meta http-equiv>`：
 *
 * 1. **report-only 只能是响应头**——meta 形式没有 report-only 变体，而 PRD 的验收要求
 *    先观察再收紧；
 * 2. dev 与 prod 的策略不同（Vite HMR 需要放宽），meta 会被打进静态 HTML，改不了；
 * 3. 同一份策略文本在桌面/Web/自托管三处共用（`@luan/shared` 的 `buildAppContentSecurityPolicy`），
 *    走响应头才能保证三处真的同源。
 *
 * **只对文档响应注入**：给 JSON/图片响应加 CSP 没有意义，而且会让"某个接口的响应头"
 * 看起来像被我们改过。`mainFrame`/`subFrame` 覆盖 renderer 与将来可能的沙箱 iframe。
 */

const DOCUMENT_RESOURCE_TYPES = new Set(["mainFrame", "subFrame"]);

/** 只依赖 `info` 与 `warn`：与 `desktopNetworkPolicy` 一样按需收窄接口，避免为主进程引一整套日志类型。 */
interface DesktopCspLogger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
}

export interface DesktopCspOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly isDevelopment?: boolean;
  readonly logger?: DesktopCspLogger;
}

export function applyDesktopContentSecurityPolicy(
  targetSession: Session,
  options: DesktopCspOptions = {},
): void {
  const mode = resolveCspMode({ isDevelopment: options.isDevelopment ?? !app.isPackaged });
  const enforcement = resolveCspEnforcement(options.env ?? process.env);
  const headerName = cspHeaderName(enforcement);
  const policy = buildAppContentSecurityPolicy({ enforcement, mode });

  targetSession.webRequest.onHeadersReceived((details, callback) => {
    if (!DOCUMENT_RESOURCE_TYPES.has(details.resourceType)) {
      callback({ responseHeaders: details.responseHeaders });
      return;
    }
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        [headerName]: [policy],
      },
    });
  });

  options.logger?.info(`[desktop-csp] ${headerName} installed (${mode})`);
}
