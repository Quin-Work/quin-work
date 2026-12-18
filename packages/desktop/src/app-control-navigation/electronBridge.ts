import { ipcMain, type BrowserWindow, type UtilityProcess, type IpcMain, type WebContents } from "electron";
import type { AppNavigationResult, AppNavigationTarget } from "#src/app-control-navigation/contract.js";

interface IpcMainEventLike {
  sender: WebContents;
}
import { createAppControlNavigationWindow } from "#src/app-control-navigation/windowBridge.js";
import {
  APP_NAVIGATION_IPC,
  appNavigationHostMessageSchema,
  appNavigationRendererIpcSchema,
  type AppControlNavigationWindow,
  type AppNavigationSource,
} from "#src/app-control-navigation/contract.js";

const surfaces = new WeakMap<BrowserWindow, AppControlNavigationWindow>();
const registered = new WeakSet<object>();
function windowSurface(win: BrowserWindow): AppControlNavigationWindow {
  const current = surfaces.get(win);
  if (current) return current;
  const surface = createAppControlNavigationWindow({
    uiTarget: `window:${win.id}`,
    send: (message) => {
      if (win.isDestroyed() || win.webContents.isDestroyed()) throw new Error("window-closed");
      win.webContents.send(APP_NAVIGATION_IPC, message);
    },
  });
  surfaces.set(win, surface);
  // 同一窗口只创建一次 surface 与监听器。reload 只失效 renderer generation，不替换 owner。
  const invalidate = () => surface.invalidate();
  win.webContents.on("render-process-gone", invalidate);
  // 以主框架导航提交为准，不用 did-start-navigation：Electron 对被 will-navigate 拦截的导航
  // （主窗口导航守卫，如点击 Mermaid 外链）仍先发 did-start-navigation，页面却没有替换，
  // 当前 renderer 不会重新登记，之后的 App 控制导航会一直返回 renderer-unavailable。
  // did-navigate 只在主框架跨文档导航提交时触发，reload 与真实页面替换照常失效。
  win.webContents.on("did-navigate", invalidate);
  win.once("closed", () => {
    surface.dispose();
    surfaces.delete(win);
  });
  return surface;
}

/** IPC sender 决定窗口，payload 不接受自报 windowId。手机没有这条 Electron 通道。 */
export function registerAppControlNavigationIpc(
  ipcMain: Pick<IpcMain, "on">,
  fromWebContents: (contents: WebContents) => BrowserWindow | null,
): void {
  if (registered.has(ipcMain)) return;
  registered.add(ipcMain);
  ipcMain.on(APP_NAVIGATION_IPC, (event, payload: unknown) => {
    const win = fromWebContents(event.sender);
    if (!win || event.senderFrame !== event.sender.mainFrame) return;
    const parsed = appNavigationRendererIpcSchema.safeParse(payload);
    if (!parsed.success) return;
    const message = parsed.data;
    const surface = windowSurface(win);
    if (message.type === "register") surface.register(message.generation);
    else if (message.type === "unregister") surface.unregister(message.generation);
    else surface.complete(message);
  });
}

/** 缺省使用可信 Host→window 绑定；显式目标只从 Main 当前窗口注册表解析。 */
export function bindAppControlNavigationHost(
  win: BrowserWindow,
  host: UtilityProcess,
  findWindow: (id: number) => BrowserWindow | null = (id) => (id === win.id ? win : null),
): () => void {
  const pending = new Map<string, AppControlNavigationWindow>();
  const source: AppNavigationSource = {
    reply: (message) => {
      pending.delete(message.requestId);
      host.postMessage(message);
    },
  };
  const receive = (payload: unknown) => {
    const parsed = appNavigationHostMessageSchema.safeParse(payload);
    if (!parsed.success) return;
    const message = parsed.data;
    if (message.type === "app-navigation-cancel") {
      pending.get(message.requestId)?.cancel(source, message.requestId);
      return;
    }
    const explicit = message.uiTarget?.match(/^window:([1-9][0-9]*)$/u);
    const target = message.uiTarget ? (explicit ? findWindow(Number(explicit[1])) : null) : win;
    if (!target || target.isDestroyed()) {
      source.reply({
        type: "app-navigation-result",
        requestId: message.requestId,
        result: { status: "unavailable", reason: "ui-target-unavailable" },
      });
      return;
    }
    const surface = windowSurface(target);
    pending.set(message.requestId, surface);
    surface.open(source, message);
  };
  host.on("message", receive);
  return () => {
    host.removeListener("message", receive);
    for (const surface of new Set(pending.values())) surface.detach(source);
    pending.clear();
  };
}

function waitForRendererGeneration(win: BrowserWindow, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ipcMain.removeListener(APP_NAVIGATION_IPC, onIpc);
      win.removeListener("closed", done);
      resolve();
    };
    // 主窗首帧阶段还没登记 generation：收到 renderer 的 register 后立刻继续，不干等满超时。
    // register 经 ipcMain 到达（renderer → main），按 sender 过滤到目标窗口。
    const onIpc = (event: IpcMainEventLike, payload: unknown) => {
      if (event.sender !== win.webContents) return;
      const parsed = appNavigationRendererIpcSchema.safeParse(payload);
      if (parsed.success && parsed.data.type === "register") done();
    };
    const timer = setTimeout(done, timeoutMs);
    ipcMain.on(APP_NAVIGATION_IPC, onIpc);
    win.once("closed", done);
  });
}

/**
 * 主进程直接请求某个窗口导航到目标任务（启动器提交成功后的 `openTask`）。
 * renderer 尚未登记 generation 时等待其首个 register 事件后重试，避免主窗刚创建就失败。
 */
export async function requestAppNavigation(
  win: BrowserWindow,
  target: AppNavigationTarget,
  options: { timeoutMs?: number; waitRendererMs?: number; requestId?: string } = {},
): Promise<AppNavigationResult> {
  const timeoutMs = Math.max(options.timeoutMs ?? 3000, 100);
  const waitRendererMs = Math.max(options.waitRendererMs ?? 12000, 0);
  if (win.isDestroyed()) return { status: "unavailable", reason: "window-closed" };
  const requestId = options.requestId ?? `main-nav-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const waitRegistration = waitForRendererGeneration(win, waitRendererMs);
  const tryOpen = (): Promise<AppNavigationResult> =>
    new Promise((resolve) => {
      if (win.isDestroyed()) {
        resolve({ status: "unavailable", reason: "window-closed" });
        return;
      }
      let settled = false;
      const finish = (result: AppNavigationResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      const timer = setTimeout(
        () => finish({ status: "unavailable", reason: "renderer-timeout" }),
        timeoutMs,
      );
      const surface = windowSurface(win);
      surface.open(
        {
          reply: (message) => finish(message.result),
        },
        { type: "app-navigation-open", requestId, target },
      );
    });
  const first = await tryOpen();
  if (first.status === "opened" || first.reason !== "renderer-unavailable") return first;
  await waitRegistration;
  if (win.isDestroyed()) return { status: "unavailable", reason: "window-closed" };
  return tryOpen();
}
