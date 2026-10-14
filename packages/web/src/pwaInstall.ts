/**
 * PWA 安装提示（PRD-Quin-Work.md FR-8.4）。
 *
 * 浏览器只在"这个站点可安装"时才发 `beforeinstallprompt`，而且**只发一次**、默认会被浏览器自己的
 * 迷你信息条接管。要自己决定什么时候提示，就必须在事件里 `preventDefault()` 把它留下，
 * 等用户点我们的按钮时再 `prompt()`——这是这一层的全部要点。
 *
 * 四条刻意的取舍：
 * - **已经在独立窗口里跑就绝不提示**（`display-mode: standalone` / iOS 的 `navigator.standalone`）：
 *   装好了还劝装，是最没品的提示；
 * - **关掉之后有冷却期**（默认 7 天）：不冷却就等于每次刷新都骚扰一次；
 * - **没有可安装事件就不提示**（桌面浏览器、Safari 桌面版都不会发）：不猜、不假装能装；
 * - **iOS Safari 另说**：它永远不发 `beforeinstallprompt`，只能给"分享 → 添加到主屏幕"的人话指引——
 *   所以这里区分"能一句话装好"与"要手动几步"，UI 才能说对话。
 */

/** 浏览器给的安装事件（`BeforeInstallPromptEvent` 的最小面，便于单测注入）。 */
export interface BeforeInstallPromptEventLike {
  prompt(): Promise<void>;
  userChoice: Promise<{ readonly outcome: "accepted" | "dismissed" }>;
}

export const PWA_INSTALL_DISMISS_KEY = "quin.pwa.install.dismissedAt";
export const PWA_INSTALL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

/** 独立窗口运行 = 已安装（iOS 用 `navigator.standalone`，其余用 `display-mode`）。 */
export function isRunningStandalone(input: {
  readonly matchMedia?: ((query: string) => { readonly matches: boolean }) | undefined;
  readonly navigator?: { readonly standalone?: boolean } | undefined;
}): boolean {
  if (input.navigator?.standalone === true) return true;
  return input.matchMedia?.("(display-mode: standalone)").matches === true;
}

/** iOS/iPadOS 上的 Safari：能力上不支持自动安装，只能给手动指引。 */
export function isIosSafari(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/u.test(ua) || (ua.includes("macintosh") && ua.includes("mobile"));
  if (!isIos) return false;
  // 其它 iOS 浏览器（Chrome/Firefox/Edge 都是 WebKit 壳）也走同一套指引：系统只认 Safari 的"添加到主屏幕"。
  return !/crios|fxios|edgios/u.test(ua);
}

/**
 * 现在该不该显示安装提示。`dismissedAt` 是用户上次关掉的时刻（毫秒；没关过就是 null）。
 */
export function shouldOfferInstall(input: {
  readonly dismissedAt: number | null;
  readonly now: number;
  readonly standalone: boolean;
  readonly hasPromptEvent: boolean;
  readonly cooldownMs?: number | undefined;
}): boolean {
  if (input.standalone) return false;
  if (!input.hasPromptEvent) return false;
  const cooldownMs = input.cooldownMs ?? PWA_INSTALL_COOLDOWN_MS;
  if (input.dismissedAt === null) return true;
  return input.now - input.dismissedAt >= cooldownMs;
}

export interface PwaInstallController {
  /** 关掉提示（记冷却期）。 */
  dismiss(): void;
  dispose(): void;
  /** 当前是否该显示提示。 */
  isOfferable(): boolean;
  /** 调起浏览器的安装对话框；返回用户的选择（没有事件可调时返回 null）。 */
  promptInstall(): Promise<"accepted" | "dismissed" | null>;
  /** 订阅状态变化（拿到安装事件、安装完成、关闭提示）。 */
  subscribe(listener: () => void): () => void;
}

/** 最小存储面（localStorage 的行为子集；注入便于单测与隐私模式）。 */
export interface PwaInstallStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function createPwaInstallController(input: {
  readonly storage: PwaInstallStorage;
  readonly now?: (() => number) | undefined;
  /** 供测试注入的窗口面；缺省不接管事件（纯逻辑模式）。 */
  readonly window?:
    | {
        addEventListener(type: string, listener: (event: unknown) => void): void;
        removeEventListener?(type: string, listener: (event: unknown) => void): void;
        matchMedia?: ((query: string) => { readonly matches: boolean }) | undefined;
      }
    | undefined;
  readonly navigator?:
    | { readonly standalone?: boolean | undefined; readonly userAgent?: string | undefined }
    | undefined;
  /** `window.matchMedia` 的绑定版本（直接把裸函数传进来会抛 `Illegal invocation`，见 pwaWiring）。 */
  readonly matchMedia?: ((query: string) => { readonly matches: boolean }) | undefined;
  readonly cooldownMs?: number | undefined;
}): PwaInstallController {
  const now = input.now ?? Date.now;
  const listeners = new Set<() => void>();
  let promptEvent: BeforeInstallPromptEventLike | null = null;

  const notify = (): void => {
    for (const listener of listeners) listener();
  };

  const readDismissedAt = (): number | null => {
    const raw = input.storage.getItem(PWA_INSTALL_DISMISS_KEY);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  };

  const canOfferNow = (): boolean =>
    shouldOfferInstall({
      dismissedAt: readDismissedAt(),
      hasPromptEvent: promptEvent !== null,
      now: now(),
      standalone: isRunningStandalone({
        ...(input.navigator?.standalone === undefined
          ? {}
          : { navigator: { standalone: input.navigator.standalone } }),
        ...(input.matchMedia ? { matchMedia: input.matchMedia } : {}),
      }),
      ...(input.cooldownMs === undefined ? {} : { cooldownMs: input.cooldownMs }),
    });

  const onBeforeInstallPrompt = (event: unknown): void => {
    const candidate = event as Partial<BeforeInstallPromptEventLike> & {
      preventDefault?: () => void;
    };
    if (typeof candidate.prompt !== "function" || typeof candidate.userChoice !== "object") return;
    // 拦下浏览器自己的迷你条：什么时候提示由产品决定（用户点我们的按钮再 prompt）。
    candidate.preventDefault?.();
    promptEvent = candidate as BeforeInstallPromptEventLike;
    notify();
  };

  const onInstalled = (): void => {
    promptEvent = null;
    notify();
  };

  input.window?.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  input.window?.addEventListener("appinstalled", onInstalled);

  return {
    dismiss() {
      input.storage.setItem(PWA_INSTALL_DISMISS_KEY, String(now()));
      notify();
    },

    dispose() {
      input.window?.removeEventListener?.("beforeinstallprompt", onBeforeInstallPrompt);
      input.window?.removeEventListener?.("appinstalled", onInstalled);
      listeners.clear();
    },

    isOfferable: canOfferNow,

    async promptInstall() {
      const event = promptEvent;
      if (event === null) return null;
      await event.prompt();
      const choice = await event.userChoice;
      // 装好之后浏览器还会发 `appinstalled`；这里先把事件清掉，避免同一个事件被 prompt 两次。
      promptEvent = null;
      notify();
      return choice.outcome;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
