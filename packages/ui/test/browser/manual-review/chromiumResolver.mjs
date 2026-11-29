import { existsSync } from "node:fs";

/**
 * 视觉评审脚本的浏览器解析。
 *
 * 这些脚本用 playwright-core 打开真实 Chromium 截图比对；playwright-core 不自带浏览器，
 * 所以按「显式环境变量 → 本机 Chrome/Edge → playwright 缓存」的顺序找一个可执行文件。
 * 都找不到时回落到 `channel: "chrome"`，把「本机没装浏览器」的报错交回 playwright，
 * 保留它自带的安装提示，而不是让脚本静默跳过（这些用例的价值就在于真的渲染一次）。
 */
const CANDIDATES = [
  process.env.CHROME_EXECUTABLE_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
];

export function resolveChromiumExecutable() {
  for (const candidate of CANDIDATES) {
    if (candidate && existsSync(candidate)) return candidate;
  }
  return undefined;
}

export function chromiumLaunchOptions() {
  const executablePath = resolveChromiumExecutable();
  return executablePath === undefined ? { channel: "chrome" } : { executablePath };
}

/**
 * 预热 fixture：Vite 首次访问要做依赖预构建，冷启动常超过用例里的 10s 导航超时。
 * 这里先开一页把 `/fixture` 打热再跑用例；预热失败不影响结果（真正的失败仍由用例暴露）。
 */
export async function warmUpFixture(browser, origin, search = "locale=en-US&theme=light") {
  let page;
  try {
    page = await browser.newPage();
    await page.goto(`${origin}fixture?${search}`, { waitUntil: "load", timeout: 60_000 });
    // 等首屏渲染完成，确保 React 与样式都真的跑过一遍。
    await page.waitForTimeout(500);
  } catch {
    // 预热只是加速，失败时交回给用例本身。
  } finally {
    await page?.close();
  }
}
