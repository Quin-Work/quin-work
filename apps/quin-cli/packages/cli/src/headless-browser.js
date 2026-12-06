import { createManagedCdpBrowserRuntime, } from "@quin/adapters/browser";
import { loadCliPlaywrightChromium } from "./sea-playwright-runtime.js";
export function createCliHeadlessBrowserRuntime(options, deps) {
    if (options.browserUse !== "headless")
        return undefined;
    const factory = deps.createManagedCdpBrowserRuntime ?? createManagedCdpBrowserRuntime;
    return factory({
        env: deps.env,
        executablePath: options.browserExecutable,
        loadPlaywright: loadCliPlaywrightChromium,
        // 登录态复用：没有 `browserState` 表示不复用（`--no-browser-state` 或默认文件不存在）。
        ...(options.browserState ? { storageStatePath: options.browserState.path } : {}),
    });
}
