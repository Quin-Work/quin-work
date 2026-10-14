/**
 * Service Worker 更新提示（PRD-Quin-Work.md FR-8.2：「明确更新策略——新版本提示而非静默替换」）。
 *
 * 为什么不能静默替换：静默 `skipWaiting()` 会让新 SW 立刻接管，而用户手里这一屏还是旧代码——
 * 于是"点了没反应 / 界面与数据对不上"这类最难查的问题就出现了（缓存与代码不同代）。
 * 正确做法是：新版本进入 **waiting**，界面上明说"有新版本，刷新后生效"，用户点了才接管。
 *
 * 三件事各管一段：
 * - `observeServiceWorkerUpdate`：把"是否有等待中的新版本"变成一个可订阅的状态；
 * - `applyServiceWorkerUpdate`：用户同意后发消息让它接管，并在 `controllerchange` 时刷新一次
 *   （**只刷新一次**：接管会触发一次 controllerchange，重复刷新会进死循环）；
 * - 两者都不关心 UI 长什么样。
 */

export interface WaitingServiceWorkerLike {
  postMessage(message: unknown): void;
}

export interface ServiceWorkerRegistrationLike {
  readonly waiting: WaitingServiceWorkerLike | null;
  readonly installing?: {
    readonly state?: string;
    addEventListener(type: string, l: () => void): void;
  } | null;
  addEventListener?(type: string, listener: () => void): void;
  update?(): Promise<unknown>;
}

export interface ServiceWorkerContainerLike {
  readonly controller: unknown;
  addEventListener(type: string, listener: () => void): void;
}

/** 让等待中的新版本接管（由 SW 里的 message 处理器响应）。 */
export const PWA_SKIP_WAITING_MESSAGE = { type: "quin-skip-waiting" } as const;

/**
 * 是否存在"等待接管"的新版本。三种情况都算：
 * - 打开页面时就已经有 waiting（上次没刷新）；
 * - 正在安装的那个进入 `installed` 且页面已被旧 SW 接管（真正的升级路径）；
 * - 后续再有 install 完成（连续两次发布）。
 */
export function resolveUpdateAvailable(input: {
  readonly registration: ServiceWorkerRegistrationLike;
  readonly hasController: boolean;
}): boolean {
  if (input.registration.waiting !== null) return true;
  const installingState = input.registration.installing?.state;
  return installingState === "installed" && input.hasController;
}

export function observeServiceWorkerUpdate(input: {
  readonly registration: ServiceWorkerRegistrationLike;
  readonly container: ServiceWorkerContainerLike;
  readonly onChange: (available: boolean) => void;
}): () => void {
  const hasController =
    input.container.controller !== null && input.container.controller !== undefined;
  const emit = (): void => {
    input.onChange(resolveUpdateAvailable({ hasController, registration: input.registration }));
  };

  input.registration.addEventListener?.("updatefound", emit);
  const installing = input.registration.installing;
  // 只挂 `statechange`，不摘：那条监听随这次安装结束就失去意义（install 状态不会再变回去），
  // 摘它需要记住同一个函数引用，收益不抵复杂度。
  installing?.addEventListener("statechange", emit);
  if (input.registration.waiting !== null) emit();
  return () => undefined;
}

/** 让新版本接管，并在接管完成时刷新**一次**。 */
export function applyServiceWorkerUpdate(input: {
  readonly registration: ServiceWorkerRegistrationLike;
  readonly container: ServiceWorkerContainerLike;
  readonly reload: () => void;
}): boolean {
  const waiting = input.registration.waiting;
  if (waiting === null) return false;
  let reloaded = false;
  input.container.addEventListener("controllerchange", () => {
    if (reloaded) return;
    reloaded = true;
    input.reload();
  });
  waiting.postMessage(PWA_SKIP_WAITING_MESSAGE);
  return true;
}
