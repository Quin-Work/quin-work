/**
 * Web 侧的 PWA 提示装配（PRD-Luan-Work.md FR-8.2 / FR-8.4）。
 *
 * 这一层只做三件事，且刻意不含任何 UI：
 * 1. 把"可安装 / 有新版本 / 是否 iOS 手动指引"变成一个可订阅的小状态；
 * 2. 注册 Service Worker，并把"等待中的新版本"接进那个状态；
 * 3. 暴露两个动作：安装、刷新到新版本。
 *
 * 为什么单独一层：UI 组件（`@luan/ui` 的 `PwaAffordance`）要是纯粹展示的，
 * 而浏览器 API（`beforeinstallprompt` / `navigator.serviceWorker`）只在 web 里存在——
 * 混在一起会让组件无法被 web 与桌面共用。
 */

import {
  isIosSafari,
  createPwaInstallController,
  type PwaInstallController,
} from "./pwaInstall.js";
import {
  applyServiceWorkerUpdate,
  observeServiceWorkerUpdate,
  type ServiceWorkerContainerLike,
} from "./pwaUpdate.js";

export interface WebPwaSnapshot {
  /** 现在该不该显示"安装"提示（浏览器给了事件、且用户没在冷却期里关过）。 */
  readonly install: boolean;
  /** iOS Safari：没有自动安装，只能显示手动指引。 */
  readonly installHintOnly: boolean;
  /** 有新版本在等待接管。 */
  readonly update: boolean;
}

export interface WebPwaAffordanceStore {
  readonly controller: PwaInstallController;
  applyUpdate(): void;
  dispose(): void;
  dismissInstall(): void;
  getSnapshot(): WebPwaSnapshot;
  install(): Promise<"accepted" | "dismissed" | null>;
  subscribe(listener: () => void): () => void;
}

export function createWebPwaAffordanceStore(input: {
  readonly window: Window & typeof globalThis;
  readonly navigator: Navigator;
  readonly now?: (() => number) | undefined;
}): WebPwaAffordanceStore {
  const listeners = new Set<() => void>();
  let updateAvailable = false;
  let snapshot: WebPwaSnapshot = { install: false, installHintOnly: false, update: false };

  const controller = createPwaInstallController({
    storage: input.window.localStorage,
    window: input.window,
    navigator: input.navigator,
    // `matchMedia` 必须**绑定调用**：把 `window.matchMedia` 当裸函数传给别处会以 undefined 为
    // receiver 调用，浏览器直接抛 `Illegal invocation`（生产构建才走到这条路，dev 不注册 SW 所以看不出来）。
    matchMedia: (query) => input.window.matchMedia(query),
    ...(input.now === undefined ? {} : { now: input.now }),
  });

  const iosSafari = isIosSafari(input.navigator.userAgent);
  const recompute = (): void => {
    const install = controller.isOfferable();
    const next: WebPwaSnapshot = {
      // iOS 上没有安装事件可等，指引本身就是"可安装"的表达。
      install,
      installHintOnly: iosSafari && !install,
      update: updateAvailable,
    };
    const changed =
      next.install !== snapshot.install ||
      next.installHintOnly !== snapshot.installHintOnly ||
      next.update !== snapshot.update;
    snapshot = next;
    if (changed) {
      for (const listener of listeners) listener();
    }
  };

  controller.subscribe(recompute);
  recompute();

  const serviceWorker = input.navigator.serviceWorker as unknown as
    | ServiceWorkerContainerLike
    | undefined;
  if (serviceWorker !== undefined && typeof serviceWorker.addEventListener === "function") {
    void input.navigator.serviceWorker.ready.then((registration) => {
      observeServiceWorkerUpdate({
        container: serviceWorker,
        registration,
        onChange: (available) => {
          updateAvailable = available;
          recompute();
        },
      });
    });
  }

  return {
    applyUpdate() {
      void input.navigator.serviceWorker.ready.then((registration) => {
        applyServiceWorkerUpdate({
          container: serviceWorker as ServiceWorkerContainerLike,
          registration,
          reload: () => input.window.location.reload(),
        });
      });
    },

    controller,
    dismissInstall() {
      controller.dismiss();
    },

    dispose() {
      controller.dispose();
      listeners.clear();
    },

    getSnapshot() {
      return snapshot;
    },

    async install() {
      return await controller.promptInstall();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
