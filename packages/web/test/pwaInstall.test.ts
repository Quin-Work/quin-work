import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  PWA_INSTALL_DISMISS_KEY,
  createPwaInstallController,
  isIosSafari,
  isRunningStandalone,
  shouldOfferInstall,
  type BeforeInstallPromptEventLike,
} from "../src/pwaInstall.js";
import {
  PWA_SKIP_WAITING_MESSAGE,
  applyServiceWorkerUpdate,
  resolveUpdateAvailable,
} from "../src/pwaUpdate.js";

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, "..");

/**
 * PWA 的安装提示与更新提示（PRD FR-8.4 / FR-8.2）。
 *
 * 两件事都容易做错、而且错了很难被发现：
 * ① 安装提示的**骚扰面**——装好了还劝装、关掉了还每次刷新都弹；
 * ② 更新策略——静默 `skipWaiting()` 会让界面与缓存不同代（"点了没反应"的经典成因）。
 */

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

function fakePromptEvent(outcome: "accepted" | "dismissed") {
  const calls = { preventDefault: 0, prompt: 0 };
  const event: BeforeInstallPromptEventLike & { preventDefault: () => void } = {
    preventDefault: () => {
      calls.preventDefault += 1;
    },
    prompt: async () => {
      calls.prompt += 1;
    },
    userChoice: Promise.resolve({ outcome }),
  };
  return { calls, event };
}

test("该不该提示：独立窗口、没有安装事件、冷却期内的关闭——三种情况都不提示", () => {
  const base = { dismissedAt: null, hasPromptEvent: true, now: 1_000, standalone: false };
  assert.equal(shouldOfferInstall(base), true);
  assert.equal(shouldOfferInstall({ ...base, standalone: true }), false, "装好了还劝装最没品");
  assert.equal(
    shouldOfferInstall({ ...base, hasPromptEvent: false }),
    false,
    "没有事件就别假装能装",
  );
  assert.equal(
    shouldOfferInstall({ ...base, dismissedAt: 999_000, now: 1_000_000 }),
    false,
    "昨天刚关掉，今天又弹就是骚扰",
  );
  assert.equal(
    shouldOfferInstall({ ...base, dismissedAt: 1_000 - 8 * 24 * 60 * 60 * 1000 }),
    true,
    "冷却期（7 天）过后可以再问一次",
  );
});

test("独立窗口判定：iOS 的 navigator.standalone 与 display-mode 都要认", () => {
  assert.equal(isRunningStandalone({ navigator: { standalone: true } }), true);
  assert.equal(
    isRunningStandalone({ matchMedia: (query) => ({ matches: query.includes("standalone") }) }),
    true,
  );
  assert.equal(isRunningStandalone({ matchMedia: () => ({ matches: false }) }), false);
  assert.equal(isRunningStandalone({}), false);
});

test("iOS 判定：iPhone/iPad 的 Safari 要指引，其它 iOS 浏览器也走指引（系统只认 Safari）", () => {
  assert.equal(
    isIosSafari("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1"),
    true,
  );
  assert.equal(
    isIosSafari("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Version/17.0 Safari"),
    true,
  );
  assert.equal(
    isIosSafari("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) CriOS/119"),
    false,
    "Chrome on iOS",
  );
  assert.equal(isIosSafari("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120"), false);
});

test("控制器：拦下浏览器自带提示，用户点我们按钮时才 prompt；关掉后进冷却", async () => {
  const storage = memoryStorage();
  const listeners: string[] = [];
  const handlers = new Map<string, (event: unknown) => void>();
  let clock = 5_000;
  const controller = createPwaInstallController({
    now: () => clock,
    storage,
    window: {
      addEventListener: (type, listener) => {
        handlers.set(type, listener);
      },
      removeEventListener: (type) => {
        handlers.delete(type);
      },
    },
  });
  controller.subscribe(() => listeners.push("changed"));

  assert.equal(controller.isOfferable(), false, "还没有安装事件");
  const { calls, event } = fakePromptEvent("accepted");
  handlers.get("beforeinstallprompt")?.(event);
  assert.equal(calls.preventDefault, 1, "必须拦下浏览器自己的迷你条，否则我们说话不算话");
  assert.equal(controller.isOfferable(), true);
  assert.ok(listeners.length >= 1);

  assert.equal(await controller.promptInstall(), "accepted");
  assert.equal(calls.prompt, 1);
  assert.equal(controller.isOfferable(), false, "同一个事件不该被 prompt 两次");

  // 再收到一次事件（浏览器重发），用户这次关掉 → 进冷却期。
  handlers.get("beforeinstallprompt")?.(fakePromptEvent("dismissed").event);
  controller.dismiss();
  assert.equal(controller.isOfferable(), false);
  assert.equal(storage.getItem(PWA_INSTALL_DISMISS_KEY), "5000");

  clock += 8 * 24 * 60 * 60 * 1000;
  assert.equal(controller.isOfferable(), true, "冷却期过后可以再问");
});

test("更新判定：waiting 就是有新版；installing 到 installed 且已被旧 SW 接管才算升级", () => {
  const container = { controller: {}, addEventListener: () => undefined } as never;
  assert.equal(
    resolveUpdateAvailable({ hasController: true, registration: { waiting: {} } } as never),
    true,
  );
  assert.equal(
    resolveUpdateAvailable({
      hasController: true,
      registration: { installing: { state: "installed" }, waiting: null },
    } as never),
    true,
  );
  assert.equal(
    resolveUpdateAvailable({
      hasController: false,
      registration: { installing: { state: "installed" }, waiting: null },
    } as never),
    false,
    "首次安装不是「有新版本」",
  );
  assert.equal(
    resolveUpdateAvailable({
      hasController: true,
      registration: { installing: { state: "installing" }, waiting: null },
    } as never),
    false,
  );
  void container;
});

test("接管：只刷新一次（controllerchange 会再触发一次刷新的话就成死循环了）", () => {
  const posted: unknown[] = [];
  const controllerChangeHandlers: (() => void)[] = [];
  let reloads = 0;
  const applied = applyServiceWorkerUpdate({
    container: {
      addEventListener: (type, listener) => {
        if (type === "controllerchange") controllerChangeHandlers.push(listener);
      },
      controller: {},
    },
    registration: { waiting: { postMessage: (message: unknown) => posted.push(message) } },
    reload: () => {
      reloads += 1;
    },
  });
  assert.equal(applied, true);
  assert.deepEqual(posted, [PWA_SKIP_WAITING_MESSAGE]);
  controllerChangeHandlers[0]?.();
  controllerChangeHandlers[0]?.();
  assert.equal(reloads, 1, "接管只刷新一次");

  assert.equal(
    applyServiceWorkerUpdate({
      container: { addEventListener: () => undefined, controller: {} },
      registration: { waiting: null },
      reload: () => undefined,
    }),
    false,
    "没有等待中的版本就什么都不做",
  );
});

test("Service Worker：不允许静默接管，只在界面要求时 skipWaiting", async () => {
  const sw = await readFile(join(webRoot, "public/sw.js"), "utf8");
  // 注释里会提到 skipWaiting（说明"为什么不调"），所以断言只针对**代码行**。
  const code = sw
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      return !trimmed.startsWith("*") && !trimmed.startsWith("//") && !trimmed.startsWith("/*");
    })
    .join("\n");
  // 消息处理器就排在 install 与 activate 之间，取更近的那个边界，别把它的 skipWaiting 算进 install。
  const installStart = code.indexOf('addEventListener("install"');
  const messageStart = code.indexOf('addEventListener("message"');
  const activateStart = code.indexOf('addEventListener("activate"');
  const installBlock = code.slice(
    installStart,
    Math.min(messageStart === -1 ? activateStart : messageStart, activateStart),
  );
  assert.equal(
    installBlock.includes("skipWaiting"),
    false,
    "install 里不许 skipWaiting（那正是静默替换，FR-8.2 明确不要）",
  );
  assert.match(sw, /luan-skip-waiting/u, "要认界面发来的接管请求");
  assert.match(sw, /addEventListener\("message"/u);
  // 边界仍然成立：会话与实况数据不进缓存。
  assert.match(sw, /\/api\//u);
  assert.match(sw, /\/ws\//u);
});

test("Web 入口：只在生产注册 SW，并挂上 PWA 提示", async () => {
  const main = await readFile(join(webRoot, "src/main.tsx"), "utf8");
  assert.match(main, /registerWebServiceWorker\(\)/u);
  assert.match(main, /<WebPwaAffordance \/>/u, "提示要真的挂进渲染树");

  const affordance = await readFile(join(webRoot, "src/WebPwaAffordance.tsx"), "utf8");
  assert.match(affordance, /import\.meta\.env\.PROD/u, "开发态不注册：否则改完刷新看到的是旧壳");
  assert.match(affordance, /"serviceWorker" in navigator/u, "浏览器不支持时不该造提示");
});
