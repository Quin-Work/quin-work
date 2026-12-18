/**
 * 启动器 / 截图画布 / 录屏悬浮条的 Electron 冒烟脚本（最小主进程桩 + 真实渲染层与 preload）。
 *
 * 前置：已构建 `out/renderer`（vite build）与 `out/preload/{launcher,captureSurface}.cjs`。
 * 运行：`npx electron packages/desktop/scripts/launcher-capture-smoke.mjs`
 */
import { app, BrowserWindow, ipcMain, nativeImage } from "electron";
import { writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const desktopRoot = resolve(scriptDir, "..");
const rendererDir = join(desktopRoot, "out", "renderer");
const preloadDir = join(desktopRoot, "out", "preload");
const resultPath =
  process.env.QUIN_LAUNCHER_SMOKE_RESULT_PATH ??
  join(desktopRoot, "out", "launcher-smoke-result.json");

const errors = [];
const results = { submitCalls: [], saveCalls: [], pinManagerActions: [] };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 关掉每个测试窗口时不退出应用（Electron 无监听时会自动退出）。
app.on("window-all-closed", () => undefined);
app.on("activate", () => undefined);

function watch(win, label) {
  win.webContents.on("console-message", (_event, level, message) => {
    if (level >= 3) errors.push(`[${label}] console error: ${message}`);
  });
  win.webContents.on("render-process-gone", (_event, details) => {
    errors.push(`[${label}] render gone: ${details.reason}`);
  });
}

function makeFrozenPng(width, height) {
  const buffer = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    buffer[i * 4] = 230;
    buffer[i * 4 + 1] = 240;
    buffer[i * 4 + 2] = 255;
    buffer[i * 4 + 3] = 255;
  }
  const image = nativeImage.createFromBitmap(buffer, { width, height });
  const png = image.toPNG();
  return {
    width,
    height,
    png: new Uint8Array(png.buffer, png.byteOffset, png.byteLength),
    scaleFactor: 1,
  };
}

ipcMain.handle("quin:launcher-renderer-ready", () => undefined);
ipcMain.handle("quin:screenshot-renderer-ready", () => undefined);
ipcMain.handle("quin:launcher-get-state", () => ({
  shortcut: "AltRight",
  platform: process.platform,
  launcherEnabled: true,
  screenshotEnabled: true,
  screenshotShortcut: "F1",
  recordingEnabled: true,
  recordingShortcut: "",
  ocrMode: "local",
  onboardingSeen: true,
  projects: [{ path: "C:\\proj\\demo", name: "demo" }],
  defaultWorkspacePath: "C:\\proj\\demo",
  soundEnabled: false,
}));
ipcMain.handle("quin:launcher-submit-task", (_event, payload) => {
  results.submitCalls.push({ prompt: payload?.prompt, workspacePath: payload?.workspacePath });
  return {
    requestId: payload?.requestId ?? "",
    ok: true,
    taskId: "task-smoke",
    sessionId: "session-smoke",
    workspacePath: payload?.workspacePath ?? "",
  };
});
ipcMain.handle("quin:launcher-open-task", () => ({ ok: true }));
ipcMain.handle("quin:launcher-list-slash-commands", (_event, payload) => ({
  requestId: payload?.requestId ?? "",
  ok: true,
  commands: [{ name: "/review", description: "代码审查" }],
}));
ipcMain.handle("quin:launcher-onboarding-seen", () => undefined);
ipcMain.handle("quin:launcher-hide", () => undefined);
ipcMain.handle("quin:launcher-transcribe-voice", (_event, payload) => ({
  requestId: payload?.requestId ?? "",
  ok: false,
  error: "smoke",
}));
ipcMain.handle("quin:screenshot-capture-freeze", () => makeFrozenPng(800, 600));
ipcMain.handle("quin:screenshot-save", (_event, request) => {
  results.saveCalls.push({ copyOnly: Boolean(request?.copyOnly) });
  return { ok: true };
});
ipcMain.handle("quin:screenshot-cancel", () => undefined);
ipcMain.handle("quin:screenshot-history-list", () => []);
ipcMain.handle("quin:screenshot-history-pin", () => ({ ok: true }));
ipcMain.handle("quin:screenshot-history-delete", () => []);
ipcMain.handle("quin:screenshot-pin", () => ({ ok: true }));
ipcMain.handle("quin:screenshot-pin-manager-list", () => [
  { id: "pin_smoke_1", width: 100, height: 80, scale: 1, opacity: 1 },
]);
ipcMain.handle("quin:screenshot-pin-manager-action", (_event, request) => {
  results.pinManagerActions.push(request);
  return { ok: true, savedPaths: ["smoke-pin.png"] };
});
ipcMain.handle("quin:screenshot-ocr", () => ({ ok: true, mode: "local", text: "" }));
ipcMain.handle("quin:screenshot-scroll-start", () => ({ ok: false, error: "smoke" }));
ipcMain.handle("quin:screenshot-scroll-stop", () => ({ ok: true }));
ipcMain.handle("quin:screenshot-onboarding-seen", () => undefined);
ipcMain.handle("quin:recording-renderer-ready", () => ({ ok: true, status: "idle" }));
ipcMain.handle("quin:recording-state", (_event, state) => {
  results.recordingState = state;
});
ipcMain.handle("quin:recording-stop", () => ({ ok: true }));

async function runLauncherSmoke() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    show: true,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: join(preloadDir, "launcher.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  watch(win, "launcher");
  await win.loadFile(join(rendererDir, "launcher.html"), {
    query: { theme: "system", locale: "zh-CN", rendererGeneration: "0" },
  });
  await wait(800);
  win.webContents.send("quin:launcher-summon", {
    rect: { x: 0, y: 0, width: 900, height: 700 },
    windowSize: { width: 900, height: 700 },
    summonGeneration: 1,
    onboardingCard: false,
  });
  await wait(500);
  results.launcherRendered = await win.webContents.executeJavaScript(`(() => {
    const textarea = document.querySelector("textarea");
    return {
      hasTextarea: Boolean(textarea),
      buttons: [...document.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")).filter(Boolean),
    };
  })()`);
  await win.webContents.executeJavaScript(`(() => {
    const textarea = document.querySelector("textarea");
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    setter.call(textarea, "@de");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await wait(300);
  results.atSuggestion = await win.webContents.executeJavaScript(
    `document.body.innerText.includes("demo") && document.body.innerText.includes("切换项目")`,
  );
  await win.webContents.executeJavaScript(`(() => {
    const textarea = document.querySelector("textarea");
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    setter.call(textarea, "/re");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await wait(600);
  results.slashSuggestion = await win.webContents.executeJavaScript(
    `document.body.innerText.includes("/review") && document.body.innerText.includes("代码审查")`,
  );
  await win.webContents.executeJavaScript(`(() => {
    const textarea = document.querySelector("textarea");
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    setter.call(textarea, "冒烟测试任务");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await wait(200);
  await win.webContents.executeJavaScript(`(() => {
    const textarea = document.querySelector("textarea");
    textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  })()`);
  await wait(600);
  results.launcherMiniAfterSubmit = await win.webContents.executeJavaScript(
    `document.body.innerText.includes("Quin 开始工作了")`,
  );
  results.launcherSubmitCallCount = results.submitCalls.length;

  win.webContents.send("quin:screenshot-capture-start", {
    source: "launcher",
    displayId: 1,
    delaySeconds: 0,
    soundEnabled: false,
  });
  await wait(1200);
  results.launcherCaptureCanvas = await win.webContents.executeJavaScript(
    `Boolean(document.querySelector("canvas"))`,
  );
  win.destroy();
  await wait(200);
}

async function runCaptureSmoke() {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    show: true,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: join(preloadDir, "captureSurface.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  watch(win, "capture");
  await win.loadFile(join(rendererDir, "capture-surface.html"), {
    query: { theme: "system" },
  });
  await wait(600);
  win.webContents.send("quin:screenshot-capture-start", {
    source: "standalone",
    displayId: 1,
    delaySeconds: 0,
    afterCopyAction: "exit",
    soundEnabled: false,
    onboardingCard: true,
    suggestedSelection: { x: 40, y: 40, width: 240, height: 160 },
  });
  await wait(1300);
  results.captureReady = await win.webContents.executeJavaScript(`({
    hasCanvas: Boolean(document.querySelector("canvas")),
    dragHint: document.body.innerText.includes("拖拽框选截图区域"),
    foregroundButton: document.body.innerText.includes("前景窗口"),
  })`);
  // 真实鼠标输入事件触发 React 指针事件：拖拽出选区。
  win.webContents.sendInputEvent({ type: "mouseMove", x: 120, y: 120 });
  win.webContents.sendInputEvent({ type: "mouseDown", x: 120, y: 120, button: "left", clickCount: 1 });
  await wait(80);
  for (let i = 1; i <= 8; i += 1) {
    win.webContents.sendInputEvent({ type: "mouseMove", x: 120 + i * 30, y: 120 + i * 20 });
    await wait(25);
  }
  win.webContents.sendInputEvent({ type: "mouseUp", x: 360, y: 280, button: "left", clickCount: 1 });
  await wait(500);
  results.captureToolbar = await win.webContents.executeJavaScript(`({
    hasCopy: Boolean(document.querySelector('button[aria-label="复制"]')),
    hasSaveAs: document.body.innerText.includes("另存为"),
  })`);
  await win.webContents.executeJavaScript(`(() => {
    document.querySelector('button[aria-label="复制"]')?.click();
  })()`);
  await wait(600);
  results.captureCopyCalled = results.saveCalls.some((call) => call.copyOnly);
  win.destroy();
  await wait(200);
}

async function runPinManagerSmoke() {
  const win = new BrowserWindow({
    width: 560,
    height: 640,
    show: true,
    frame: false,
    backgroundColor: "#ffffff",
    webPreferences: {
      preload: join(preloadDir, "pinManager.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  watch(win, "pin-manager");
  await win.loadFile(join(rendererDir, "pin-manager.html"), { query: { theme: "system" } });
  await wait(800);
  results.pinManagerRendered = await win.webContents.executeJavaScript(`({
    hasTitle: document.body.innerText.includes("贴图管理"),
    hasItem: document.body.innerText.includes("pin_smoke_1"),
  })`);
  await win.webContents.executeJavaScript(`(() => {
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((b) => b.textContent.trim() === "全选")?.click();
  })()`);
  await wait(200);
  await win.webContents.executeJavaScript(`(() => {
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((b) => b.textContent.trim() === "保存所选")?.click();
  })()`);
  await wait(300);
  results.pinManagerSaveActions = results.pinManagerActions.filter((a) => a.action === "save").length;
  win.destroy();
  await wait(200);
}

app.whenReady().then(async () => {
  try {
    await runLauncherSmoke();
    await runCaptureSmoke();
    await runPinManagerSmoke();
  } catch (error) {
    errors.push(`fatal: ${error instanceof Error ? error.stack || error.message : String(error)}`);
  }
  const ok =
    errors.length === 0 &&
    results.launcherRendered?.hasTextarea === true &&
    results.atSuggestion === true &&
    results.slashSuggestion === true &&
    results.launcherSubmitCallCount >= 1 &&
    results.launcherMiniAfterSubmit === true &&
    results.launcherCaptureCanvas === true &&
    results.captureReady?.hasCanvas === true &&
    results.captureReady?.foregroundButton === true &&
    results.captureToolbar?.hasCopy === true &&
    results.captureToolbar?.hasSaveAs === false &&
    results.captureCopyCalled === true &&
    results.pinManagerRendered?.hasTitle === true &&
    results.pinManagerRendered?.hasItem === true &&
    results.pinManagerSaveActions >= 1;
  const summary = { ok, errors, results };
  await writeFile(resultPath, JSON.stringify(summary, null, 2), "utf8");
  console.log(JSON.stringify(summary, null, 2));
  app.exit(ok ? 0 : 1);
});
