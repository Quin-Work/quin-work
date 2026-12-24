import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRecordingFileName,
  buildRemoteOcrChatBody,
  buildScreenshotFileName,
  clampPinScale,
  extractRemoteOcrText,
  formatFileNameTemplate,
  isSelectionTooSmall,
  migrateLegacyLauncherAccelerator,
  resolveFrameScale,
  resolveLauncherCapsuleStyle,
  resolveLauncherSettings,
  resolveLauncherShortcut,
  resolveLauncherShortcutBindings,
  resolveOcrSettings,
  resolveRecordingSettings,
  resolveScreenshotSettings,
  resolveShortcutBindingsOverrides,
  sanitizeFileName,
  scaleRectToDevicePixels,
  selectionFromPoints,
  stepPinScale,
} from "../src/launcher.js";

test("启动器默认快捷键按平台解析，空串视为用户禁用", () => {
  assert.equal(resolveLauncherShortcut(undefined, "win32"), "AltRight");
  assert.equal(resolveLauncherShortcut(undefined, "darwin"), "AltRight");
  assert.equal(resolveLauncherShortcut(undefined, "linux"), "Control+Shift+Space");
  assert.equal(resolveLauncherShortcut("", "win32"), "");
  assert.equal(resolveLauncherShortcut("CommandOrControl+Space", "win32"), "CommandOrControl+Space");
});

test("启动器设置解析给出安全默认值", () => {
  const settings = resolveLauncherSettings(undefined, "win32");
  assert.equal(settings.enabled, true);
  assert.equal(settings.shortcut, "AltRight");
  assert.equal(settings.onboardingSeen, false);
  assert.equal(resolveLauncherSettings({ launcherEnabled: false }, "win32").enabled, false);
});

test("截图设置解析：脏值回退、边界钳制、默认本地 OCR", () => {
  const defaults = resolveScreenshotSettings(undefined);
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.shortcut, "F1");
  assert.equal(defaults.format, "png");
  assert.equal(defaults.afterCopyAction, "exit");
  assert.equal(defaults.delaySeconds, 3);
  assert.equal(defaults.scrollIntervalMs, 200);
  assert.equal(defaults.historyRetention.maxItems, 100);

  const clamped = resolveScreenshotSettings({
    screenshotFormat: "bmp" as never,
    screenshotQuality: 500,
    screenshotDelaySeconds: -10,
    screenshotHistoryRetention: { maxItems: 0, maxDays: 999999, maxBytes: 1 },
    screenshotFileNameTemplate: "  ",
  });
  assert.equal(clamped.format, "png");
  assert.equal(clamped.quality, 100);
  assert.equal(clamped.delaySeconds, 0);
  assert.equal(clamped.historyRetention.maxItems, 1);
  assert.equal(clamped.historyRetention.maxDays, 3650);
  assert.equal(clamped.historyRetention.maxBytes, 1024);
  assert.equal(clamped.fileNameTemplate, "QuinShot_YYYY-MM-DD_HH-mm-ss");

  assert.equal(resolveOcrSettings(undefined).mode, "local");
  assert.equal(resolveOcrSettings({ ocrMode: "remote" }).mode, "remote");
  assert.equal(resolveOcrSettings({ ocrMode: "bogus" as never }).mode, "local");
});

test("录屏设置解析：音频默认系统音频开、麦克风关", () => {
  const defaults = resolveRecordingSettings(undefined);
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.regionMode, "display");
  assert.deepEqual(defaults.audio, { system: true, microphone: false });
  assert.equal(defaults.frameRate, 24);
  assert.equal(defaults.format, "webm");
  const custom = resolveRecordingSettings({
    recordingAudio: { system: false, microphone: true },
    recordingFrameRate: 999,
  });
  assert.deepEqual(custom.audio, { system: false, microphone: true });
  assert.equal(custom.frameRate, 60);
});

test("文件名模板替换并清理非法字符", () => {
  const date = new Date(2026, 11, 16, 9, 5, 7, 42);
  assert.equal(formatFileNameTemplate("QuinShot_{YYYY-MM-DD_HH-mm-ss}", date), "QuinShot_{2026-12-16_09-05-07}");
  assert.equal(
    buildScreenshotFileName("QuinShot_{YYYY-MM-DD_HH-mm-ss}", "png", date),
    "QuinShot_{2026-12-16_09-05-07}.png",
  );
  assert.equal(
    buildScreenshotFileName("QuinShot_YYYY-MM-DD_HH-mm-ss", "png", date),
    "QuinShot_2026-12-16_09-05-07.png",
  );
  assert.equal(
    buildScreenshotFileName("QuinShot_{YYYY}", "jpeg", date),
    "QuinShot_{2026}.jpg",
  );
  assert.equal(
    buildRecordingFileName("QuinRecord_{YYYY}_{SSS}", "webm", date),
    "QuinRecord_{2026}_{042}.webm",
  );
  assert.equal(sanitizeFileName("a/b:c*?"), "a_b_c__");
});

test("胶囊定位公式与窗口尺寸换算", () => {
  const display = {
    bounds: { x: 0, y: 0, width: 1920, height: 1080 },
    workArea: { x: 0, y: 0, width: 1920, height: 1040 },
  };
  const style = resolveLauncherCapsuleStyle(display, { width: 1920, height: 1080 });
  assert.equal(style.width, 600);
  assert.equal(style.left, 660);
  assert.equal(style.bottom, 1080 - 1040 + 120);

  // 第二显示器带偏移：capsule 坐标相对窗口（即显示器 bounds）
  const second = {
    bounds: { x: 1920, y: 0, width: 1280, height: 720 },
    workArea: { x: 1920, y: 0, width: 1280, height: 720 },
  };
  assert.equal(resolveLauncherCapsuleStyle(second, { width: 1280, height: 720 }).left, 340);
});

test("选区、DPI 换算与尺寸阈值", () => {
  const rect = selectionFromPoints({ x: 20, y: 10 }, { x: 5, y: 30 });
  assert.deepEqual(rect, { x: 5, y: 10, width: 15, height: 20 });
  assert.equal(isSelectionTooSmall({ x: 0, y: 0, width: 5, height: 20 }), true);
  assert.equal(isSelectionTooSmall({ x: 0, y: 0, width: 6, height: 6 }), false);
  assert.equal(resolveFrameScale(3840, 1920), 2);
  assert.equal(resolveFrameScale(3840, 0), 1);
  assert.deepEqual(scaleRectToDevicePixels({ x: 5, y: 10, width: 100, height: 50 }, 2), {
    x: 10,
    y: 20,
    width: 200,
    height: 100,
  });
  assert.deepEqual(
    scaleRectToDevicePixels({ x: 1900, y: 1000, width: 100, height: 100 }, 2, {
      width: 3840,
      height: 2160,
    }),
    { x: 3800, y: 2000, width: 40, height: 160 },
  );
});

test("贴图缩放步进与钳制", () => {
  assert.equal(clampPinScale(0.01), 0.1);
  assert.equal(clampPinScale(9), 5);
  assert.equal(clampPinScale(Number.NaN), 1);
  assert.equal(stepPinScale(1, -100), 1.1);
  assert.equal(stepPinScale(0.1, -100), 0.2);
  assert.equal(stepPinScale(0.1, 100), 0.1);
  assert.equal(stepPinScale(5, -100), 5);
  assert.equal(stepPinScale(1, 0), 1);
});

test("远程 OCR 请求构造与响应提取", () => {
  const body = buildRemoteOcrChatBody({ model: "vision-model", imageBase64: "AAAA" });
  assert.equal(body.model, "vision-model");
  const messages = body.messages as Array<{ role: string; content: unknown[] }>;
  assert.equal(messages[0]?.role, "user");
  assert.match(JSON.stringify(messages[0]?.content), /data:image\/png;base64,AAAA/);
  assert.match(JSON.stringify(messages[0]?.content), /识别图片中的所有文字/);

  assert.equal(extractRemoteOcrText({ choices: [{ message: { content: " 你好 " } }] }), "你好");
  assert.equal(
    extractRemoteOcrText({ choices: [{ message: { content: [{ text: "A" }, { text: "B" }] } }] }),
    "AB",
  );
  assert.equal(extractRemoteOcrText({}), "");
  assert.equal(extractRemoteOcrText(null), "");
});

test("旧 launcherShortcut 迁移到内核绑定格式", () => {
  assert.equal(migrateLegacyLauncherAccelerator("AltRight", "win32"), "AltRight");
  assert.equal(
    migrateLegacyLauncherAccelerator("Control+Shift+Space", "linux"),
    "CmdOrCtrl+Shift+Space",
  );
  assert.equal(migrateLegacyLauncherAccelerator("Control+Alt+A", "win32"), "CmdOrCtrl+Alt+a");
  assert.equal(migrateLegacyLauncherAccelerator("Control+Alt+A", "darwin"), "Ctrl+Alt+a");
  assert.equal(migrateLegacyLauncherAccelerator("Super+Space", "darwin"), "CmdOrCtrl+Space");
  assert.equal(migrateLegacyLauncherAccelerator("Super+Space", "win32"), null);
  assert.equal(migrateLegacyLauncherAccelerator("Control+Escape", "win32"), null);
  assert.equal(migrateLegacyLauncherAccelerator("Control+Plus", "win32"), "CmdOrCtrl+=");
  assert.equal(migrateLegacyLauncherAccelerator("", "win32"), null);
});

test("resolveLauncherShortcutBindings 优先级：shortcutBindings 覆盖 > 旧 launcherShortcut > 平台默认", () => {
  assert.deepEqual(resolveLauncherShortcutBindings(undefined, "win32"), ["AltRight"]);
  assert.deepEqual(resolveLauncherShortcutBindings(undefined, "linux"), [
    "CmdOrCtrl+Shift+Space",
  ]);
  assert.deepEqual(resolveLauncherShortcutBindings({ launcherShortcut: "" }, "win32"), []);
  assert.deepEqual(
    resolveLauncherShortcutBindings({ launcherShortcut: "Control+Alt+A" }, "win32"),
    ["CmdOrCtrl+Alt+a"],
  );
  assert.deepEqual(
    resolveLauncherShortcutBindings(
      { shortcutBindings: { openLauncher: ["F9"] }, launcherShortcut: "Control+Alt+A" },
      "win32",
    ),
    ["F9"],
  );
  assert.deepEqual(
    resolveLauncherShortcutBindings({ shortcutBindings: { openLauncher: [] } }, "win32"),
    [],
  );
  assert.deepEqual(
    resolveLauncherShortcutBindings(
      { shortcutBindings: { openLauncher: ["not-legal!!"] } },
      "linux",
    ),
    ["CmdOrCtrl+Shift+Space"],
  );
});

test("resolveShortcutBindingsOverrides 把旧 launcherShortcut 折算为 openLauncher 覆盖", () => {
  assert.equal(resolveShortcutBindingsOverrides(undefined, "win32"), undefined);
  assert.deepEqual(resolveShortcutBindingsOverrides({ launcherShortcut: "" }, "win32"), {
    openLauncher: [],
  });
  assert.deepEqual(resolveShortcutBindingsOverrides({ launcherShortcut: "AltRight" }, "win32"), {
    openLauncher: ["AltRight"],
  });
  assert.deepEqual(
    resolveShortcutBindingsOverrides(
      { shortcutBindings: { openLauncher: ["F9"] }, launcherShortcut: "AltRight" },
      "win32",
    ),
    { openLauncher: ["F9"] },
  );
});
