# Quin Work 桌面启动器 / 截图 / 录屏 —— 交接文档（2026-12-16）

设计文档：`docs/superpowers/specs/2026-12-16-desktop-launcher-design.md`（已评审通过，范围 P0–P7 全量）。
本次实施只完成「契约 + 纯逻辑 + 主进程核心骨架 + 提示音素材」，**尚未接入 `index.ts` 装配、preload、渲染层、Host 转写/远程 OCR**。请在新会话按第 3 节继续。

## 1. 已完成并验证

| 项 | 文件 | 状态 |
|---|---|---|
| 共享契约与纯函数 | `packages/shared/src/launcher.ts` | ✅ 完成（设置类型、常量、解析器、文件名模板、胶囊坐标、DPI/选区换算、贴图缩放、远程 OCR 请求/提取、IPC 载荷类型、Host 消息 zod schema） |
| 共享导出 | `packages/shared/src/index.ts` | ✅ `export * from "./launcher.js"` |
| `AppSettings` 字段 | `packages/shared/src/protocol.ts`（`AppSettings extends LauncherSettingsFields`） | ✅ 完成 |
| 设置校验 | `packages/shared/src/validationAppSettings.ts`（引入 `launcherSettingsSchemaFields` / `launcherSettingsPatchSchemaFields` 并展开进 object/patch schema） | ✅ 完成（未跑全量类型检查，见第 4 节） |
| 通道常量 | `packages/shared/src/channels.ts`：`PlatformChannels` 新增启动器/截图/录屏通道；`PlatformChannelMap` 新增映射；`HostMessageTypes` 新增 `LauncherSubmitTask` / `LauncherTranscribeVoice` / `ScreenshotOcrRemote`；`HostResponseTypes` 新增三个对应 Result | ✅ 完成 |
| Host 消息校验 | `packages/shared/src/validation.ts`：`hostIncomingMessageSchema` 增加三条 main→host 消息；`hostResponseMessageSchema` 增加三条 host→main 回执 | ✅ 完成 |
| 单测 | `packages/shared/test/launcher.test.ts`（9 条全过，`node scripts/run-node-tests.mjs packages/shared/test/launcher.test.ts`） | ✅ 通过 |
| 按压状态机 | `packages/desktop/src/main/launcherPressController.ts` + `packages/desktop/test/launcherPressController.test.ts` | ✅ 完成，单测全过 |
| 热键仲裁 | `packages/desktop/src/main/launcherHotkeyArbitrator.ts` + `packages/desktop/test/launcherHotkeyArbitrator.test.ts` | ✅ 完成，单测全过 |
| 启动器主进程服务 | `packages/desktop/src/main/desktopLauncherService.ts` | ✅ 代码已写（窗口/热键/IPC/导航/提交桥），未在 `index.ts` 装配、未类型检查 |
| 截图主进程服务 | `packages/desktop/src/main/desktopScreenshotService.ts` | ✅ 代码已写（冻结帧/保存/下载/贴图窗口/OCR 路由/历史/独立截图窗口/滚动截图占位错误） |
| 录屏主进程服务 | `packages/desktop/src/main/desktopRecordingService.ts` | ✅ 代码已写（录屏悬浮条窗口/display-media handler/命令转发/WebM 保存；MP4/GIF/APNG/WebP 暂禁用并提示） |
| Host 提交任务 | `packages/desktop/src/host/index.ts` 新增 `LauncherSubmitTask` 分支（`createTask` + `sendPrompt`，失败/成功均回执 `LauncherSubmitTaskResult`） | ✅ 已写；**附件尚未映射到 `QuinPromptAttachment`**；`LauncherTranscribeVoice` / `ScreenshotOcrRemote` 目前回「尚未接入」可读错误 |
| 原创提示音 | `scripts/generate-launcher-sounds.mjs` → `packages/ui/src/assets/sounds/*.wav`（task-complete、copy-success、screenshot-shutter、launcher-summon、dictation-start/stop、recording-start/stop） | ✅ 已生成（纯合成、原创） |

## 2. 关键实现约定（后续照此写）

- 启动器渲染层窗口：`launcher.html` + preload `packages/desktop/src/preload/launcher.cjs`（`tsup.config.ts` 加入口；`vite.config.ts` 加 `launcher.html`、`capture-surface.html`、`recording-bar.html` 入口）。
- 启动器 preload 暴露 `window.launcherAPI`，实现通道：
  - invoke：`LauncherRendererReady / LauncherHide / LauncherRelocateReady / LauncherGetState / LauncherSubmitTask / LauncherTranscribeVoice / LauncherOpenTask`，以及截图通道 `ScreenshotRendererReady / ScreenshotCaptureFreeze / ScreenshotSave / ScreenshotDownload / ScreenshotPin / ScreenshotOcr / ScreenshotCancel / ScreenshotScrollStart / ScreenshotHistoryList`；
  - on：`LauncherSummon / LauncherWillHide / LauncherRelocate / LauncherResummon / LauncherToast / ScreenshotCaptureStart / ScreenshotFreezeResult / ScreenshotScrollState`。
- 截图窗口 preload 与启动器共用或拆独立文件均可（通道同表）；录屏 preload 处理 `RecordingRendererReady / RecordingCommand / RecordingState / RecordingStop`。录屏悬浮条渲染层需用 `getDisplayMedia` + `MediaRecorder` 录制 WebM，调用 `window.quin...`? —— 新建 preload：`window.recordingAPI`，并用 `RecordingStop` 回传 `Uint8Array`。
- 启动器热键服务由 `createDesktopLauncherService(options)` 提供；`options.submitTask / transcribeVoice / requestOcrRemote` 需在主进程实现「向主窗 Host postMessage 并 await 对应 Result」。已有 `desktopHostProcess.ts` 的 host↔main 收发模式可参考（`HostResponseTypes.*` 分支与 `pending...` Promise map）；在 `desktopHostProcess.ts` 里给 `HostResponseTypes.LauncherSubmitTaskResult / LauncherTranscribeVoiceResult / ScreenshotOcrRemoteResult` 增加分支并转发给对应回调/promise。
- 主进程装配入口：`packages/desktop/src/main/index.ts`（`registerDesktopPet` 附近、`registerPlatformIpcHandlers` 附近）。创建顺序建议：`GlobalHotkeyArbitrator`（backend 用 `createElectronGlobalHotkeyBackend()` + `globalShortcut`；与 `registerDesktopVoiceGlobalHotkeyIpc` 协调）→ `createDesktopLauncherService` → `createDesktopScreenshotService` → `createDesktopRecordingService`；settings 变更时 `syncLauncherServiceSettings` 并刷新 screenshot/recording 热键。
- 主窗导航：`options.openTask` 用现成 `focusTaskNotificationWindow` 思路显示主窗，并通过 `APP_NAVIGATION_IPC`（`packages/desktop/src/app-control-navigation/contract.ts`）发送 `{ workspacePath, workspaceIdentity, taskId }`。

## 3. 待完成（按顺序）

1. **类型检查与修错**：新增代码尚未跑全量 `pnpm run typecheck`；尤其注意：
   - `desktopLauncherService.ts` 里 `settingsTheme` / `settingsLocale` 在 `ensureWindow` 之后声明（运行时安全，若 lint 报 `no-use-before-define` 需把声明上移）；
   - `desktopScreenshotService.ts` 的 `saveToDisk`：`saveAs` 分支拿到路径后会落到公共编码段写盘（已核对逻辑），但 `webp` 目前实际写的是 PNG 编码字节——需要接入真实 WebP 编码或按能力禁用；非 saveAs 分支硬编码 `writeFile(..., request.png)` 写的是 PNG 字节（若设置格式为 jpeg/webp 需统一走编码段）；
   - `isLauncherRenderer` 用 URL 判断启动器窗口较脆弱，可改为按 window id 集合；
   - `desktopRecordingService.ts` 的 `session.defaultSession.setDisplayMediaRequestHandler` 类型可能需调整；`ipcMain.handle(RecordingCommand)` 与 `handleCommand` 重复需整理；
   - `desktopScreenshotService.ts` 的 `pin` 窗口 data URL 含大图片可能受 URL 长度限制，改临时文件 + 自定义协议更稳。
2. **主进程装配**：`index.ts`、`desktopHostProcess.ts` 增加三个回执转发与请求方法（`requestLauncherSubmitTask` / `requestLauncherTranscribeVoice` / `requestScreenshotOcrRemote`）；`tsup.config.ts` 增加 `preload/launcher.ts`、`preload/captureSurface.ts`、`preload/recordingBar.ts` 入口并生成 `.cjs`；`vite.config.ts` 增加三个 HTML 入口。
3. **preload**：按第 2 节实现三个窗口的 contextBridge API 与类型声明（`window.launcherAPI` 等），通道常量一律来自 `PlatformChannels`。
4. **渲染层**（React + `@quin/ui`/`theme-tokens.css`，组件遵守仓库 UI 硬约束；品牌名为 Quin Work）：
   - `packages/desktop/src/renderer/launcher.html` + `src/renderer/src/launcher/main.tsx`：600px 胶囊（圆角 34、`.5px` 边、`--color-brand`、rise 动画）、Lexical 输入（可复用 `packages/ui/src/LexicalChatInput.tsx` 能力或简化 textarea 封装——注意组件约束）、Enter 提交 / Shift+Enter 换行 / Esc 逐级退出、mini 态「Quin 开始工作了 / 查看任务 →」5s 自动隐藏、Toast、项目选择（可先用 `LauncherGetState` 扩展上下文）、听写 UI（麦克风、粒子波形 canvas 44×44、占位「正在聆听」、光晕）、引导卡（`launcherOnboardingSeen`）、启动器内截图（`ScreenshotCaptureStart` source launcher）。
   - `capture-surface.html` + `src/renderer/src/capture/`：冻结帧显示（Blob URL + ImageBitmap canvas）、选区/暗幕/尺寸徽标/放大镜（Shift 切 RGB/HEX、Ctrl/Cmd+C 复制色值）、8 手柄、标注工具栏（矩形/椭圆/箭头/直线/折线/画笔/高亮/文字/序号/马赛克/模糊/撤销重做/橡皮擦/裁剪基础）、复制/保存/另存/下载/取消/贴图/OCR 文本面板/滚动截图按钮（不支持时提示）。
   - `recording-bar.html` + `src/renderer/src/recording/`：`getDisplayMedia` + `MediaRecorder`（WebM），暂停/继续/停止/取消、计时、倒计时、状态回传 `RecordingState`，停止后 `RecordingStop` 上传数据；需把 `recording-bar.html` 加入 vite input。
5. **OCR 本地 helper**：`packages/desktop/native/windows-ocr/`（C# `Windows.Media.Ocr.OcrEngine`，输出 JSON 文本，`main` 中 `localOcr` 注入用 `spawn` 调用）；macOS Swift Vision helper；Linux 无则提示。`desktopScreenshotService` 的 `options.localOcr` 目前未注入 → 传入。
   - 平台采集/滚轮/热键原生 helper 源文件（win C# `WH_KEYBOARD_LL`、macOS Swift `CGEventTap`、Linux X11 C `XGrabKey`；滚动轮注入；WGC/ScreenCaptureKit 采集）也需补齐。
6. **Host 转写与远程 OCR**：
   - `LauncherTranscribeVoice`：Host 侧读取 `ISettingService` 语音设置 + `ICredentialService`，按现有 `transcribeVoice` / `useVoiceTranscription` 规则：显式启用本地引擎则用本地（Host 进程如何调用语音引擎见 `voiceEngineIpc.ts`/`VoiceEngineManager`，可能需要主进程协助走 `voiceEngineTranscribe`）；否则走 provider 路由或 `voice.remoteAsr`（`packages/desktop/src/main/meeting/meetingRemoteAsr.ts` 的 `transcribeMeetingSamplesRemote` 可复用逻辑与 WAV 编码）。
   - `ScreenshotOcrRemote`：按 `buildRemoteOcrChatBody` 构造请求，选用户配置的视觉多模态模型（`providerId`/`model` 或 `ocrRemoteProviderId`），复用 provider 凭据与代理设置（`createHostApiNetworkTransport`），返回 `extractRemoteOcrText` 的结果；错误映射可读消息。
   - `LauncherSubmitTask` 附件：把 `LauncherSubmitAttachment` 转成 `QuinPromptAttachment`（截图 image dataUrl 可落 host 临时文件再引用，或直接传附件结构，需查该类型）。
7. **设置页 + i18n**：
   - 设置页新增「启动器」「截图」「OCR」「录屏」分组（找现有 settings 页面结构与 `useSettings.update`/`appSettingsSchema` 自动联动）；字段全部走 `AppSettings` 新增键；i18n 在 `packages/ui/src/i18n/locales/zh-CN.ts`、`en-US.ts` 等 10 个语言表补齐新 key（zh-CN/en-US 为必须）。
   - 提示音集成：通过 `<audio src={…wav}>` 或 `new Audio(url)` 播放 `packages/ui/src/assets/sounds/`（确认 vite 静态资源导入方式），在任务完成、复制成功、截图快门、听写起止、录屏起止触发；设置里加「提示音」总开关（可新增 `promptSoundEnabled` 设置字段或复用现有通知设置）。
8. **验证**：`pnpm run lint`、`pnpm run architecture:check -- --changed`、`pnpm run typecheck`、全量单测（`pnpm run test:unit`）；新增单测已过三个文件；`git` 操作保持用户手动。

## 4. 注意事项 / 已知缺口

- 当前新增的主进程服务**尚未被 `index.ts` import/装配**，因此不影响现有构建，但功能尚不会运行。
- `desktopScreenshotService.ts` 保存分支有明确待修 bug（`saveAs` 提前 return 未写盘、jpeg/webp 编码只做了 jpeg/png 粗处理），务必先修。
- `desktopRecordingService.ts` 中 `RecordingCommand` 扩展字段（countdownSeconds/frameRate/audio）未写入 shared 类型，渲染层读取时按宽类型处理；建议在 `launcher.ts` 增加 `RecordingRendererCommand` 类型。
- 滚动截图按设计中 P5 交付，目前主进程返回“尚未提供滚轮注入能力”的可读错误；不要假装完成。
- 提示音为 Node 脚本合成原创音效，已落盘；无第三方素材/版权问题。
- Snow Shot 只参考功能，不复用其 GPL 代码/模型/资源；Kimi 资料只参考行为。
- 不要执行 git 操作（不建分支/不提交/不 stash/不 reset）；版本号遵循 Quin Work SemVer（低两位归零、不回收），由用户在发布时手动处理。

## 5. 续作结果（2026-12-16 第二会话）

### 已完成
- 主进程服务修复：`desktopScreenshotService` 剪贴板改用 `ClipboardItem`、保存编码按扩展名（PNG/JPEG，WebP 明确不支持）、贴图改用临时 html+png 文件、授权渲染窗口按启动器/独立截图白名单、独立截图 `capture-start` 改为等 `ScreenshotRendererReady` 后投递；`desktopRecordingService` 重写命令/状态/停止协议（WebM 保存、倒计时、暂停、取消）；`desktopLauncherService` 补 `getWindow`、`LauncherHide` 允许渲染层主动隐藏、听写状态在首帧后补发、`LauncherOnboardingSeen`/`LauncherDictation` 通道。
- 主进程装配：`index.ts` 创建统一 `GlobalHotkeyArbitrator`（语音热键也接入）、`createLauncherHostBridge`、启动器/截图/录屏服务、设置变更刷新热键、退出释放；`requestAppNavigation` 用于回执任务后导航。
- Preload：`preload/launcher.ts`、`captureSurface.ts`、`recordingBar.ts` 与 tsup/vite 入口、三个 HTML 页。
- 渲染层：`launcher/`（600px 胶囊、Textarea 输入、项目 Popover、附件、听写粒子/采样、mini 态、引导卡、Toast、内嵌截图）、`capture/`（冻结帧/选区/手柄/暗幕/尺寸徽标/放大镜取色/标注/文字/OCR 面板/动作）、`recording/`（getDisplayMedia + MediaRecorder WebM、系统音频+麦克风混音、暂停/恢复/倒计时/导出）。
- Host：`launcherHostHandlers.ts` 实现任务提交（附件映射 `QuinPromptAttachment`，截图写临时文件）、远程 ASR 转写、远程 OCR（OpenAI 兼容接口，密钥凭据键 `launcher-ocr-remote`/OCR 地址模型设置）。本地听写在主进程复用同一 `VoiceEngineManager`（渲染层解码 16k Float32 采样）。
- 提示音：`launcherSounds.ts` 接入 8 个原创 wav，触发任务完成/复制/快门/唤起/听写/录屏起止；设置 `promptSoundEnabled`。
- 设置页：「启动器」「截图」「OCR」「录屏」四分组（标准件 Switch/Slider/Select/Input/Button），全部语言表补齐对应 i18n key（zh-CN 中文，其余语言暂英文）。
- 原生 helper 源码（未编译/未接线）：`native/windows-ocr`、`native/macos-ocr`（含构建脚本）、`native/*-keyboard-hook`、`native/*-capture`。

### 已知缺口 / 后续
- 平台键盘钩子 helper 未构建/接线：长按热键听写目前需在启动器内点麦克风按钮；热键唤起/收起走 Electron globalShortcut（仲裁器统一）。
- 采集仍走 `desktopCapturer`（非 WGC/ScreenCaptureKit）；滚动截图保持明确「暂不支持」；WebP 截图导出与 MP4/GIF/APNG/WebP 录屏禁用并提示。
- 贴图仅基础窗口（拖动、Esc/双击关闭）；滚轮缩放/不透明度/点击穿透/多贴图/贴图历史未实现。
- 录屏区域/窗口模式设置已持久化，但录制目前按默认显示器整屏采集（区域裁剪/窗口源未接线）；`screenshotAfterCopyAction="launcher"` 按退出处理。
- 远程 OCR 使用设置中的 OpenAI 兼容地址/模型 + 凭据服务，不按 `ocrRemoteProviderId` 从模型提供方列表解析。
- 全量单测 8 处失败为既有无关问题（`packages/quin-server-cli/test/coreHttp.test.ts` zod 不认识 `managedWorktrees`、`meetingMainView.test.tsx` 缺 ServiceProvider、`meetingSettingsSection.test.tsx` 假定引擎 ready）。

### 续作第二段（同日补充）
- 热键后端升级：新增 `desktopHotkeyBackend.ts`，优先拉起平台键盘钩子 helper（down/up 两相 + 吞键），缺失/组合键/启动失败自动回退 Electron `globalShortcut`；只带 `trigger` 的调用方在首次 down 触发一次。索引已改用该后端；同时新增 `build-{windows,macos,linux}-keyboard-hook.mjs` 与打包 `extraResources` 映射（`keyboard-hook/`）。
- 打包补齐：`prepare:windows-ocr` / `prepare:macos-ocr`、`prepare:*‑keyboard-hook` 已接入 `prepare-runtime-assets.mjs` 与 electron-builder `extraResources`（`ocr/`、`keyboard-hook/`，缺失时脚本降级跳过）。
- 托盘入口：`desktopTray` 新增「截图」「开始录屏」（`tray.menu.screenshot` / `tray.menu.startRecording`，zh-CN/en-US），`index.ts` 接入服务回调（截图按当前设置校验 enabled 与延时；录屏走 `handleHotkey`）。
- 远程 OCR 端点修正：`resolveChatCompletionsEndpoint` 兼容 `.../v1`、`.../api/v3`（豆包火山方舟）与完整 `/chat/completions`。
- 新增单测 `packages/desktop/test/launcherHostHandlers.test.ts`（8 条全过）：附件映射、提交任务、远程 ASR、远程 OCR 路由与错误提示。
- 贴图窗口读取 `screenshotPinDefaults`（默认缩放/不透明度/点击穿透/双击关闭）；OCR 成功后按 `ocrCopyResult` 自动写入剪贴板（本地/远程两路）。

## 6. 续作第三段（2026-12-17）

### 已完成
- **启动器增强**
  - 主窗聚焦热键转发：新增 `PlatformChannels.LauncherHotkeyForwarded`（`LauncherHotkeyForwardPayload`），主窗 preload / `desktopPlatform` / `IPlatformService` 接线，`useLauncherHotkeyTrigger` 接入 `VoiceInputButton`：主窗聚焦按启动器热键 = 切换输入框语音听写（不受语音热键开关限制）。
  - 启动器窗口拖拽文件 / 粘贴图片：启动器 preload 新增 `pathForFile`（`webUtils.getPathForFile`）；`LauncherApp` 在可见时挂 `dragover/drop/paste`，有真实路径按文件引用、无路径的图片读为 dataUrl 附件。
  - 独立截图「复制后回到启动器」：`screenshotAfterCopyAction="launcher"` 真正生效——新通道 `ScreenshotOpenLauncher` → `desktopLauncherService.presentWithAttachment` → `LauncherAttach` → 启动器附件列表。
- **录屏设置落地**：`recordingShowCursor` 传入 `getDisplayMedia` 的 `cursor` 约束；录屏悬浮条 `setContentProtection(true)` 不入镜。
- **独立截图首次引导**：`ScreenshotCaptureStartPayload.onboardingCard`（`screenshotOnboardingSeen` 未见过时）→ `CaptureSurface` 引导卡 → 新通道 `ScreenshotOnboardingSeen` 写回设置。
- **截图历史 UI**：`ScreenshotHistoryList` 返回 96px 缩略图 data URL；新增 `ScreenshotHistoryPin` / `ScreenshotHistoryDelete`；`CaptureSurface` 工具栏历史按钮 + 历史面板（贴图 / 删除记录；只删索引不删已保存文件）。
- **贴图增强**：新增 `preload/pin.ts`（`window.pinAPI`）；贴图窗口改为 pinAPI 驱动：
  - 手动拖动（`dragStart/dragMove/dragEnd`，避免 `-webkit-app-region` 吞掉滚轮/右键事件）；
  - 滚轮缩放 10%–500%，以光标为锚点；右键菜单放大/缩小/复位缩放；不透明度 ±10%（命令 `ScreenshotPinCommand` 更新 CSS opacity）；点击穿透切换（按住 Alt 移入可解除）；复制图片；另存 PNG；关闭；Esc/双击关闭。
- **滚动截图真实实现（P5）**
  - 新增 `packages/shared/src/scrollCapture.ts`：`computeScrollAdvance` 重叠匹配纯函数（阈值/采样可配）；
  - 新增 `packages/desktop/src/main/desktopScrollInjector.ts`：调用平台 capture helper 注入滚轮（Wayland/缺 helper 返回 null → 可读「不可用」提示）；
  - `desktopScreenshotService` 滚动主循环：`desktopCapturer` 按选区设备像素裁剪采集 → 与上一帧重叠匹配 → `ScreenshotScrollFrame` 推送帧（PNG + 新增行数 advance）→ 注入滚轮 → 间隔后下一帧；停止原因 `user / max-frames / error / no-motion`；期间给截图窗口加内容保护排除 UI；新增 `ScreenshotScrollStop` 通道；
  - `CaptureSurface` 按 `advance` 拼接长图画布，显示进度条与「停止」，结束后弹出长图结果面板（复制 / 保存 / 贴图 / 丢弃）；工具栏滚动截图按钮复用该流程（传 `displayId`）；
  - 新增 i18n 键（10 语对齐）：`launcher.capture.history`、`historyEmpty`、`historyDelete`、`historyLoadFailed`、`onboardingTitle`、`onboardingBody`、`scrollRunning`、`scrollStop`、`scrollResult`、`scrollDiscard`。
- **原生 helper 构建/打包**：`native/windows-capture/quin-capture.csproj`；`scripts/build-{windows,macos,linux}-capture.mjs`；`prepare:*‑capture` 接入 `prepare-runtime-assets.mjs`；`electron-builder.config.js` 补齐 win/mac 的 `capture/`（+ rollout Linux `capture/` 与 `keyboard-hook/` 映射）。
- **单测**：新增 `packages/desktop/test/captureAnnotationBounds.test.ts`（2 条）、`packages/shared/test/scrollCapture.test.ts`（4 条）。

### 本轮验证
- `pnpm run typecheck` 通过；`pnpm run lint` 0 errors；`pnpm run architecture:check -- --changed` OK；`pnpm run i18n:check` 通过。
- Windows capture helper 实际构建成功（`dotnet publish` → `resources/capture/quin-capture.exe`），`foreground` 命令返回 JSON 正常。
- 定向单测：shared/desktop 启动器与截图相关 33 条通过 + 新增 6 条通过。
- 全量单测复跑：2537 个文件通过、3 个文件失败共 8 条，与既有已知无关失败完全一致（`coreHttp.test.ts` 5 条、`meetingMainView.test.tsx` 2 条、`meetingSettingsSection.test.tsx` 1 条）。

### 续作补充（同日）
- **远程 OCR provider 解析**：`handleScreenshotOcrRemote` 在专用地址/模型/密钥缺失时，按 `ocrRemoteProviderId`（或请求 `providerId`）调用 Host 注入的 `resolveProvider` 从 `IProviderSettingsService` 视图解析 baseUrl、首个可用模型与 API Key（密钥仍优先取 `launcher-ocr-remote` 凭据）。新增两条单测（解析成功带 Authorization；解析失败可读提示）。
- **录屏区域模式**：`recordingRegionMode="region"` 时先经 `desktopScreenshotService.pickRegion()` 复用独立截图窗口冻结屏并框选（`ScreenshotCaptureStartPayload.source="region"`、新通道 `ScreenshotRegionSelected`，Esc/取消返回 null）；`desktopRecordingService` 传入区域与显示器尺寸；`RecordingBar` 用 canvas 按选区裁剪整屏视频轨（含音频混音/光标约束/暂停恢复）。`recordingRegionMode="window"` 暂按当前显示器整屏录制（未实现窗口级采集，文档注明）。窗口模式仍是缺口。
- **i18n 真实翻译**：8 个非中英语言表（es/hi/id/ja/ko/pt/ru/tr）中约 195 个启动器/截图/OCR/录屏相关键已从英文占位翻为对应语言；`i18n:check`/`lint` 通过。
- **渲染层构建验证**：`pnpm --filter @quin/desktop exec vite build` 通过，`launcher.html`、`capture-surface.html`、`recording-bar.html` 均产出到 `out/renderer/`。

### 续作补充（2026-12-17 第二轮：收尾尾巴）
- **录屏窗口模式**：`recordingRegionMode="window"` 时 `desktopRecordingService` 用原生 `Menu` 列出 `desktopCapturer` window sources 让用户选择（取消返回空闲）；`setDisplayMediaRequestHandler` 按 `pendingWindowSourceId` 返回 window source；`RecordingCommand.start` 新增 `windowSourceId`。窗口源不提供系统音频 loopback（`audio` 约束仅 screen 源生效），麦克风仍可用。
- **录屏导出全格式**：
  - 共享 `supportedRecordingFormats()` 返回 WebM/MP4/GIF/APNG/WebP；`RecordingRendererStartOptions.format`、`RecordingStopRequest.format` 生效，设置页不再禁用任何格式（i18n 更新 10 语：formatHint/formatNoteHint/formatNoteValue + format.mp4/gif/apng/webp）。
  - MP4 走 `MediaRecorder`（探测 `video/mp4;codecs=avc1...`，不可用时给出可读错误）；GIF/APNG/WebP 先录 WebM，停止后用隐藏 `<video>` 逐帧 seek 采样（≤12fps、≤300 帧、GIF 最长边 ≤640）并转码。
  - 新增 `packages/desktop/src/renderer/src/recording/animatedFormats.ts`（纯函数）：`encodeGif`（6×6×6 调色板 + 自研 LZW + NETSCAPE 循环）、`muxApng`（IHDR/acTL/fcTL/IDAT/fdAT/IEND + CRC32）、`muxAnimatedWebp`（VP8X/ANIM/ANMF）。新增 3 条单测（`packages/desktop/test/animatedFormats.test.ts`，含 GIF LZW 往返解码、APNG chunk 结构、WebP 容器结构）。
- **原生采集后端（Windows）**：新增 `desktopNativeCapture.ts`，冻结帧先尝试 capture helper（Windows GDI）+ `screen.dipToScreenRect` 物理矩形；仅当返回 PNG 尺寸 == 显示器 bounds×scaleFactor 时采用，否则回退 `desktopCapturer`；macOS/Linux 仍走 desktopCapturer（选型结论写入文件头 ADR）。
- **启动器 `/` 与 `@`**：`LauncherComposer` 增加建议面板——文本为 `/...`（无空白）时显示斜杠命令提示（命令由工作区 Agent 解析；未接 Host 命令列表）；末尾 `@query` 时按项目名/路径过滤 `runtime.projects`，↑/↓ 选择、Enter/Tab 应用（切换项目并删掉 @token）、Esc 关闭、可点击。新增 i18n 键 `launcher.suggest.projectTitle` / `launcher.suggest.slashHint`（10 语）。
- **CSP 修复**：`launcher.html` / `capture-surface.html` / `recording-bar.html` 增加 `font-src 'self' data:`（@quin/ui 内联 woff2 字体此前被默认 `default-src 'self'` 拦截，冒烟测试发现）。
- **真实 Electron 冒烟验证**：新增 `packages/desktop/scripts/launcher-capture-smoke.mjs`（最小主进程桩 + 真实构建产物 out/renderer + out/preload，用 `npx electron ...` 运行）。通过项（`ok: true`、无 console error）：
  - 启动器渲染（Textarea + 附件/截图/听写/发送按钮）、`@de` 项目建议面板、输入任务 Enter 提交（IPC 收到 prompt/workspace）→ mini 胶囊出现、启动器内截图冻结帧 canvas 渲染；
  - 独立截图画布：冻结帧 canvas、首次引导卡（独立截图工具）、拖拽提示；真实鼠标拖拽选区后工具栏出现（复制/另存为），点击复制触发 `ScreenshotSave{copyOnly:true}`；
  - 录屏悬浮条：空闲态渲染、倒计时命令显示「倒计时 2」。
  - 运行前提：先 `pnpm --filter @quin/desktop exec vite build`，并用 esbuild（或 tsup）产出 `out/preload/{launcher,captureSurface,recordingBar}.cjs`。

### 续作补充（2026-12-17 第三轮：清尾巴 + 冒烟窗口透明修复）
- **窗口透明/无边框**：主进程里 `desktopLauncherService`、`desktopScreenshotService`（独立截图/区域选区）、`desktopRecordingService` 的窗口一直是 `frame:false` + `transparent:true` + `backgroundColor:"#00000000"`；用户看到的「带标题栏的启动器/截图窗口」来自 `scripts/launcher-capture-smoke.mjs` 里的冒烟测试窗口（当时忘了加无边框透明选项），已给三个测试窗口补上 `frame:false / transparent:true / backgroundColor transparent / hasShadow:false / skipTaskbar:true`。
- **`/` 斜杠命令真接入**：
  - 新 Host 消息 `LauncherListSlashCommands` / 回执 `LauncherListSlashCommandsResult`（shared 类型 + zod schema + validation 联合 + Host bridge `listSlashCommands` + main `PlatformChannels.LauncherListSlashCommands` + launcher preload/bridge）。
  - Host 侧订阅 `taskService.onDynamicWorkspaceEvent({workspacePath})` 等待 `workspace_slash_commands_update`（2.5s 超时回落空列表），不阻塞启动器。
  - 启动器输入 `/...` 时 150ms 防抖调用 Host 取命令列表；`LauncherComposer` 显示可过滤命令面板（↑/↓/Enter/Tab 应用为 `/命令 `，Esc 关闭）；列表为空时显示原提示文案。
- **焦点窗口 / 全屏取景**：`desktopNativeCapture` 新增 `createForegroundSelection`（截图窗口弹出前调用 helper `foreground`，DIP/物理像素启发式换算并裁剪到显示器范围）；`ScreenshotCaptureStartPayload.suggestedSelection` 传给画布，未锁定提示条新增「前景窗口」「全屏」按钮，一键选区并进入编辑态（新增 i18n `launcher.capture.foregroundWindow` / `launcher.capture.fullscreen`，10 语）。
- **窗口录制音频**：窗口 source 分支也按 `pendingAudio.system` 传 `audio:"loopback"`（平台不支持时该轨为空，不影响画面与麦克风）。
- **贴图历史/文字贴图**：贴图关闭时把 png/scale/opacity 记入内存历史（最多 5 张）；托盘新增「恢复上次关闭的贴图」与「剪贴板文字贴图」（`tray.menu.restorePin` / `tray.menu.textPin`，desktopMenu zh-CN/en-US）；文字贴图是轻量无边框卡片窗口（拖动、Esc/双击关闭）。
- **冒烟脚本扩展**：新增断言 `/re` 过滤出 Host 返回的 `/review / 代码审查`；独立截图 start 带 `suggestedSelection` 时出现「前景窗口」按钮。最终结果 `ok:true`、无 console error。

### 续作补充（2026-12-17 第四轮：贴图批量管理 + macOS/Linux 原生采集 + 真机启动发现）
- **贴图批量管理**：新增 `pin-manager.html` + `src/renderer/src/pin-manager/main.tsx` + `preload/pinManager.ts`（tsup/vite 入口已加）；窗口列出当前打开的贴图（缩略图/尺寸/缩放/不透明度），支持全选/取消全选、批量复制、批量保存（图片目录 `QuinPin_<ts>_<n>.png`）、批量关闭、单张关闭、HTML5 拖拽排序（同步 Map 顺序与窗口层级 `moveTop`）。新通道 `ScreenshotPinManagerList` / `ScreenshotPinManagerAction`；托盘新增「贴图管理」入口（`tray.menu.pinManager`）；i18n 10 语 `pinManager.*`；`@quin/ui` 导出 `Checkbox` 组件并用于管理页（未用原生 input）。
- **macOS/Linux 原生冻结帧采集**：
  - `desktopNativeCapture.ts` 支持三平台：Windows 保持 GDI helper + dipToScreenRect + 尺寸校验回退；macOS 新增 helper 命令 `capture-display --display <id> --out`（CoreGraphics `CGDisplayCreateImage(displayID)` 整屏，PNG）；Linux X11 走 helper `capture`（XGetImage 区域输出 PPM/P6），TS 侧解析 PPM → `deflateSync` 编码 PNG（`parsePpmP6` / `encodePngFromRgb`）；Wayland 或 helper 缺失/尺寸不符时回退 desktopCapturer。
  - `native/macos-capture/main.swift` 增加 `capture-display` 分支；`build-*-capture.mjs` 已接入打包。
- **真机启动发现（关键缺陷修复）**：`pnpm run dev:desktop` 启动日志出现
  - `[hotkey] globalShortcut.register threw AltRight TypeError: conversion failure from AltRight` → 启动器热键注册失败。根因：Electron globalShortcut 不接受单修饰键 `AltRight`，且此前 dev 环境没有构建键盘钩子 helper。
  - 修复：`desktopHotkeyBackend.ts` 新增 `toGlobalShortcutAccelerator`（AltLeft/AltRight 回退为合法组合键 `Alt+Shift`，unregister 同步兼容）；跑 `build-windows-keyboard-hook.mjs` 产出 `resources/keyboard-hook/quin-keyboard-hook.exe`（dev 态优先走 helper：右 Alt 0xA5）。重启后端确认无 hotkey 报错日志，`quin-keyboard-hook.exe` 进程已运行（--vk 0xA5 启动器 / --vk 0x70 F1 截图）。
  - 其它启动日志 `Quin Built-in client-config: invalid response` / `ENOTFOUND www.quinwork.com` 为当前无外网环境既有网络失败，与本功能无关。

### 仍存在的缺口（后续）
- 采集后端仍为 `desktopCapturer`（capture helper 仅为滚轮注入构建并接线；freezeScreen 未切换到原生采集；焦点窗口/全屏采集模式未做）。
- 录屏「窗口」模式已接 desktopCapturer window source（系统音频 loopback 仅 screen 源可用）；MP4 依赖 Chromium H.264 支持（不可用时运行时给出可读错误）；WebP/APNG/GIF 转码为 12fps 上限、300 帧上限。
- 启动器 `/` 命令列表依赖 Host 侧工作区 Agent 预热推送（2.5s 超时后回落为提示文案）；`@` 项目选择已完成。
- 采集后端：Windows 冻结帧优先原生 helper（尺寸不符/失败回退 desktopCapturer）；macOS/Linux 仍 desktopCapturer；焦点窗口/全屏以「选区按钮」形式提供（非独立取景流程）。
- 贴图多贴图管理（批量选择/排序/批量保存）与二维码解码未做；贴图历史仅在内存保留最近 5 张。
- 真机验证：已用 `scripts/launcher-capture-smoke.mjs` 验证启动器（含 @ 项目、/ 命令、提交→mini、内嵌截图）、独立截图画布（引导、前景窗口按钮、拖拽、复制）、录屏悬浮条（空闲、倒计时）；主进程全局热键/托盘/贴图/滚动截图/区域与窗口录制/全链路仍待完整应用内走查。
