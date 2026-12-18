# Quin Work 桌面启动器（Launcher）设计文档

- 日期：2026-12-16
- 状态：待评审
- 参考（仅行为/功能参考，不复制代码、商标、素材、字体、私有接口与遥测）：
  - Kimi 启动器逆向资料：`C:\Users\Aut-Design\AppData\Local\Programs\Kimi\kimi-launcher-reverse\`
  - Snow Shot 截图工具功能参考：`C:\Users\Aut-Design\Desktop\snow-shot`（GPL-3.0-or-later，**只参考功能行为，界面不参考、不复用任何代码/模型/资源**）
- 目标仓库：`D:\projects\Quin\quin-work`

## 1. 背景与目标

复刻 Kimi 桌面启动器的核心能力，并以 **Quin Work 自有品牌、视觉体系与能力链路** 落地：

1. **全局热键唤起**：按下即弹出全屏透明层 + 居中偏下 600px 胶囊；再次按下（400ms 内松手）收起；主窗聚焦时把热键转发给工作区。
2. **胶囊直接下单**：在启动器里输入文本/附件/听写/截图结果，提交后**正式进入 Quin Work 任务列表**——走 Host 的真实建任务通路，生成真实会话、标题、排序与侧栏广播，并可从启动器跳转到该任务。
3. **长按语音听写**：按住热键 ≥ 400ms 进入听写。**直接复用 Quin Work 现有语音体系**（按 Quin Work 语音设置走本地语音引擎或远程 ASR，不在启动器内另建一套 ASR 路由）。
4. **启动器内拖拽截图 + 独立截图工具**：冻结屏幕、选区、暗幕、尺寸徽标、放大镜取色，以及标注工具栏、复制回填附件、保存、下载、取消、OCR（默认本地离线，可切远程）、贴图、滚动截图、长图编辑。截图同时作为**独立截图工具**（不依赖启动器）使用，可取代 PixPin 等工具。
5. **全平台热键**：Windows、macOS、Linux 都必须实现（各平台差异见第 5 节）。
6. **独立截图工具**：在设置中提供独立的启用开关与快捷键（默认 `F1`，可改键），按下直接冻结屏幕进入截图/标注流程，**不强制回填输入框**，默认复制并退出（行为可配置），可保存/贴图/OCR/滚动截图。截图功能面参考 Snow Shot（只参考功能，界面按 Quin 视觉体系自行设计）。
7. **OCR 本地/远程可切换**：默认用**本地离线 OCR**；设置中提供与语音听写一致的「本地 / 远程」切换——远程识别复用用户已配置的视觉多模态模型（如豆包/DeepSeek 等 OpenAI 兼容或原生支持图像输入的模型接口，具体以各厂商官网为准），密钥进加密凭据服务，不内置任何厂商专属服务。
8. **录屏**：纳入本期范围。区域/窗口/当前显示器录制、系统音频与麦克风、暂停恢复、倒计时；导出视频（WebM/MP4）与动图（GIF/APNG/WebP）；参考 Snow Shot 的录制功能面但不参考界面。
9. **提示音**：任务完成、复制成功等提示音在全部功能开发完成后自制生成（可由用户生成或由我生成并集成），前期实现只预留统一音频资源位与触发点。

### 1.1 已拍板结论

| 编号 | 结论 |
|---|---|
| D1 | 采用「方案 A」：独立启动器窗口 + 主进程 LauncherService + Host 任务提交桥。 |
| D2 | 语音直接复用 Quin Work 现有语音配置体系（本地语音引擎 / 远程 ASR 按 Quin Work 设置解析）。 |
| D3 | 范围包含贴图、滚动截图、长图编辑，能做就做；整体分期交付。 |
| D4 | 视觉保留 600px 胶囊形态与动效，但配色、组件、圆角、图标、字体、文案全部换为 Quin Work 体系。 |
| D5 | macOS / Linux 同样实现完整热键与功能，不做只支持 Windows 的裁剪。 |
| D6 | 任务默认落入最近活跃项目并允许胶囊内切换项目；无可用项目时提示先选项目，不落临时对话。 |
| D7 | 本计划作为设计文档落盘到 `docs/superpowers/specs/`。 |
| D8 | 截图相关功能面参考 Snow Shot（`snow-shot`）的**功能实现**；不参考其界面、不复用其代码/模型/资源（GPL-3.0 独立实现边界见第 15 节）。 |
| D9 | 截图同时是**独立工具**：设置中增加截图启用开关与独立截图快捷键；独立截图不强制回填附件、默认复制，作为可替代 PixPin 的日常截图工具。启动器内拖拽截图与独立截图共用同一套捕获/标注/动作引擎。 |
| D10 | OCR 默认**本地离线**；设置中增加与本地/远程 ASR 对称的「本地 / 远程」切换。远程走用户已配置的视觉多模态模型（如豆包、DeepSeek 等，参考官网接口），不内置私有的固定服务。 |
| D11 | 录屏纳入本期（视频 + 动图），分阶段实施，功能面参考 Snow Shot。 |
| D12 | 提示音（任务完成等）在所有功能开发完成后制作并集成（用户生成或我生成）。 |

### 1.2 非目标

- 不引入任何监控/遥测/上传；不整合上游遥测（见既有硬约束）。
- 不调用 Kimi 私有接口、腾讯云 ASR、Kimi 商标/图标/字体/引导插图/提示音。
- 不改动主界面信息架构（不迁 Kimi 主界面改版）；启动器只作为附加入口。
- 不修改现有语音设置页的配置语义——启动器只消费这些设置。
- 不复制 Snow Shot 的 UI/图标/翻译文案/OCR 模型或其 GPL 代码；不接入官方运营的固定在线翻译/表格/文档识别/AI 服务（远程 OCR 仅走**用户自行配置**的模型提供方，并默认关闭，见 8.7）。
- 记录**不上传**：截图、录屏、OCR 输入与历史仅保存在本地（远程 OCR 仅在用户显式开启时由用户配置的模型提供方接收图片）。

## 2. 现状与复用面（源码探查）

| 能力 | 现状位置 | 处理 |
|---|---|---|
| 独立窗口 | `packages/desktop/src/renderer/task-popup.html`、`desktop-pet.html` 等多 HTML 入口；`desktopPet/desktopPetTaskPopupWindow.ts` 创建惯例；`vite.config.ts` 多入口、`tsup.config.ts` preload 多入口 | 新增 `launcher.html` 入口与独立 preload |
| 全局热键 | `packages/desktop/src/main/desktopVoiceGlobalHotkey.ts`、`voiceGlobalHotkeyController.ts`（Electron `globalShortcut`，仅单击触发，不能区分 down/up） | 新增启动器热键提供者抽象与平台实现 |
| 原生辅助 | `packages/desktop/native/` 仅有 C# / Swift 子进程 helper，无 N-API addon | 沿用子进程 helper 先例 |
| 输入/UI | React 19、`packages/ui`、Lexical（`packages/ui/src/LexicalChatInput.tsx`）、附件组件、斜杠命令、`theme-tokens.css`（`--color-brand`） | 复用组件与令牌，遵循 UI 组件硬约束 |
| 语音 | `packages/ui/src/v4/composer/useVoiceTranscription.ts`、`VoiceInputButton.tsx`、v4 `transcribeVoice`（`packages/shared/src/quin-protocol-v4/voice-transcription.ts`）、主进程 `voiceEngineIpc.ts` / `voiceRemoteAsrIpc.ts` | 复用现成转写链路与语音设置解析 |
| 截图/OCR | 仅整窗 `capturePage` 与会议 `desktopCapturer`；无区域截图、无 OCR | 新建 `ScreenshotService` 与平台采集/OCR helper（参考 Snow Shot 功能面） |
| 建任务 | Host 进程 `packages/desktop/src/host/index.ts` 的 cron / offPeak 派发先例；主进程与 Host 用 `HostMessageTypes` postMessage（`packages/shared/src/channels.ts`）；renderer 侧 v4 命令 `createSession`/`sendText`；`IQuinTaskService.createTask` + `sendPrompt`（`packages/services/src/session/quinTaskService.ts`） | 新增 Host 侧启动器提交消息，复用同一服务路径 |
| 主窗导航 | `APP_NAVIGATION_IPC = "quin:app-control-navigation"`（`packages/desktop/src/app-control-navigation/contract.ts`），载荷 `{workspacePath, workspaceIdentity, taskId}` | 直接复用 |
| 设置 | `AppSettings`（`packages/shared/src/protocol.ts`），持久化 `~/.quin/v2/setting.json` | 新增 `launcherEnabled` / `launcherShortcut` 等字段 |

## 3. 总体架构

```
┌──────────── 平台热键 helper（按平台选择） ─────────────┐
│ win32: WH_KEYBOARD_LL   macos: CGEventTap   x11: XGrabKey │
│ 吞键并输出 {type: "down"|"up", heldForMs}               │
└──────────────────────────┬────────────────────────────┘
                           ▼
     主进程 LauncherService（packages/desktop/src/main/desktopLauncher*.ts）
       ├─ LauncherPressController（纯 TS 状态机：400ms 长按 / tapAction / picker 守卫）
       ├─ 热键仲裁：统一协调 VoiceGlobalHotkeyController、启动器热键、独立截图热键（含平台 hook/globalShortcut）
       ├─ 窗口：透明全屏 BrowserWindow → launcher.html（独立 preload）
       ├─ 光标跟随 16ms 检测显示器切换 → setBounds + relocate
       ├─ 听写会话：dictation:start/stop 状态与事件
       └─ 任务提交桥：HostMessageTypes.LauncherSubmitTask → 等待回执 taskId
                           │ IPC (contextBridge: window.launcherAPI)
                           ▼
     启动器渲染层：React + @quin/ui（Lexical 输入、附件、Popover、Toast、Kbd）
       LauncherApp（composer / mini / capture 状态、Toast、引导卡）
         ├─ LauncherComposer（600px 胶囊）
         └─ CaptureSurface / LongImageEditor（见下：与独立截图共用同一套组件）
                           │
                           ▼
     主进程 ScreenshotService（packages/desktop/src/main/desktopScreenshot*.ts）
       ├─ 两个入口：① 启动器内拖拽（启动器已显示时，经 launcher 窗口）；② 独立截图热键（不显示胶囊）
       ├─ 冻结帧/采集：平台采集 helper（区域/焦点窗口/当前显示器/延时/滚动）
       ├─ 截图编辑/动作：标注、复制、保存、贴图、OCR、二维码、滚动截图、长图编辑、历史
       ├─ OCR 路由：本地模式 → 平台系统 OCR helper；远程模式 → Host 消息 ScreenshotOcrRemote（用户配置的视觉模型）
       ├─ 录屏：RecordingService（packages/desktop/src/main/desktopRecording*.ts）：desktopCapturer/getDisplayMedia
       │        + MediaRecorder + 系统音频/麦克风 + 编码导出（编码器选定见 P0/录屏 spike）
       └─ 独立窗口入口：capture-surface.html / recording-bar.html（独立 preload，不依赖启动器胶囊）
                           │ 主进程 → Host postMessage（UtilityProcess 消息）
                           ▼
     Host 进程（packages/desktop/src/host/index.ts）
       ├─ launcherSubmitTask：复用 v4 建会话 + 首条消息提交路径（附件同主 UI）
       ├─ launcherTranscribeVoice：复用现有语音转写路由（本地引擎 / 远程 ASR 按设置）
       ├─ screenshotOcrRemote：复用用户配置的视觉多模态模型（OCR 远程模式）
       └─ 任务落库 → 索引/标题/置顶广播 → 主窗侧栏刷新
                           │ 回执 taskId
                           ▼
     主进程：显示并聚焦主窗 → APP_NAVIGATION_IPC 导航到该任务
```

设计原则：

- **启动器/截图/录屏窗口不挂 Host 进程**：所有数据读写仍只在 Host 侧完成（远程 OCR 也经 Host 的模型调用通路），避免多服务实例并发写库。
- **状态机纯模块化**：按键状态机、窗口定位公式、提交参数拼装均为不依赖 Electron 的纯函数，假定时器单测（风格对齐 `voiceGlobalHotkeyController.ts`）。
- **单一事实来源**：「哪个语音引擎」「默认模型/模式」「最近活跃项目」全部读 Quin Work 现有设置与服务，不在启动器内另存一份。

## 4. 启动器主进程契约

### 4.1 按键状态机（行为规格）

| 初始状态 | 手势 | 结果 |
|---|---|---|
| 隐藏 | 按下热键 | 立即 `summon()` 显示启动器（隐藏态 `tapAction="none"`，松手不收起） |
| 隐藏 | 按住 ≥ 400ms | 显示后进入听写（`dictation:pressed`） |
| 隐藏 | 松手 | 结束听写并回填文本；启动器保持打开 |
| 已打开（编辑态） | 按下并在 400ms 内松手 | 收起（`dismissFromHotkey`） |
| 已打开（编辑态） | 按住 ≥ 400ms | 进入听写；松手停止听写，不收起 |
| mini 态 | 按下热键 | 恢复完整编辑态（`resummon`），不收起 |
| 主窗聚焦且工作面未被遮挡 | 按下/松手 | 不唤起，把热键 `down/up` 转发给主窗工作区 |
| picker 打开（文件/文件夹对话框） | 按下/松手 | 不收起 |

- 长按边界判定使用「定时器是否仍存在」（`timer !== null`），不比较时间戳。
- 失焦收起：`blur` 后 `setTimeout(0)` 再判断 `state.type === "active" && !state.picker && !win.isFocused()`。
- 监听基于「按下即唤起」，不允许抬起才唤起。

### 4.2 窗口

- `show:false, frame:false, resizable:false, minimizable:false, maximizable:false, fullscreenable:false, alwaysOnTop:true, skipTaskbar:true, transparent:true, movable:false, focusable:true, hasShadow:false, enableLargerThanScreen:true, backgroundColor:"#00000000"`。
- `win.setAlwaysOnTop(true, "floating")`；`setVisibleOnAllWorkspaces(true, {visibleOnFullScreen:true})`；Windows 加 `WS_EX_TOOLWINDOW`（若沿用现有窗口工具惯例）。
- 覆盖光标所在显示器 `bounds`；16ms 跟随换屏并发送 `launcher:relocate`。
- 渲染层定位：`left = round(rect.x + (rect.width - 600)/2)`，`bottom = innerHeight - (rect.y + rect.height) + 120`。
- 加载：开发 `ELECTRON_RENDERER_URL/launcher.html`，生产 `loadFile("../renderer/launcher.html")`，query 带 `theme/locale/rendererGeneration`。

### 4.3 热键设置与平台抽象

新增 `AppSettings` 字段：

- 启动器：`launcherEnabled?: boolean`（默认 `true`，Windows/macOS/Linux 一致）；`launcherShortcut?: string`（缺省按平台解析：Windows/macOS 默认右 Alt；Linux 默认 `Ctrl+Shift+Space`；可在设置页录制改键）；`launcherOnboardingSeen?: boolean`（引导卡只展示一次）。
- 独立截图工具：`screenshotEnabled?: boolean`（默认 `true`）；`screenshotShortcut?: string`（默认 `F1`，可改键/可清空）；`screenshotDelaySeconds?: number`（延时截图，默认 3）；`screenshotSaveDir?: string`（留空=系统图片目录）；`screenshotFileNameTemplate?: string`（默认 `QuinShot_{YYYY-MM-DD_HH-mm-ss}`）；`screenshotFormat?: "png" | "jpeg" | "webp"` 与质量；`screenshotAfterCopyAction`（默认复制后退出，可配置为贴图/保存/回到启动器/静默）；`screenshotPinDefaults`（置顶、初始缩放、不透明度、点击穿透、双击关闭等）；`screenshotHistoryRetention`（条数/天数/体积）；`screenshotOnboardingSeen?: boolean`（独立截图首次引导）。
- 以上均做 schema 校验与默认值迁移（`packages/shared/src/validationAppSettings.ts`），设置页新增「启动器」「截图」「OCR」「录屏」分组。
- 识别（OCR）设置：`ocrMode?: "local" | "remote"`（默认 `"local"`，本地离线优先）；`ocrRemoteProviderId?` / `ocrRemoteModel?`（远程时选用用户已配置的视觉多模态模型，缺省由现有模型/提供方解析）；密钥不进 `setting.json`，走现有加密凭据服务。`ocrLanguage?` 可选语言提示；`ocrCopyResult?` 行为。
- 录屏设置：`recordingEnabled?: boolean`（默认 `true`）；`recordingShortcut?: string`（默认空或 `Alt+F9` 一类不冲突组合，可改键/清空）；`recordingRegionMode?: "region" | "display" | "window"`（上次选择或默认全屏）；`recordingAudio?: { system: boolean; microphone: boolean }`（默认系统音频开、麦克风关）；`recordingFrameRate?`（默认 24/30）；`recordingResolution?`（默认 1080p）；`recordingFormat?: "webm" | "mp4" | "gif" | "apng" | "webp"`（编码器选型见 9.4）；`recordingCountdownSeconds?`（默认 0/3）；`recordingSaveDir?`、`recordingFileNameTemplate?`；`recordingCountdown`、鼠标/按键高亮开关（后期可选）。

热键抽象接口 `LauncherHotkeyProvider`（启动器热键复用；独立截图热键若无长按需求，可走同一热键仲裁 + `globalShortcut`/平台 hook）：

```ts
interface LauncherHotkeyProvider {
  start(binding: { accelerator: string; swallow: boolean }, emit: (e: { type: "down" | "up" }) => void): void;
  stop(): void;
  /** 能力说明：是否支持 down/up 两相、是否支持吞键 */
  describe(): { pressRelease: boolean; swallow: boolean };
}
```

- **统一热键仲裁**：现有 `VoiceGlobalHotkeyController` 的「全进程同一时刻只能持有一个热键」约束需与启动器热键、独立截图热键、录屏热键（及后续其它全局热键）统一到一个仲裁模块；冲突时后注册者得到明确拒绝结果并在 UI 提示。
- 设置变更：`launcherShortcut` 变更时 `cancelPress()` 后重绑；`launcherEnabled` 变更时 `stop()` 并递增注册代次防止竞态；`screenshotEnabled`/`screenshotShortcut` 同理（`screenshotEnabled=false` 时释放截图热键，不影响启动器内的拖拽截图）。
- 独立截图热键与启动器热键默认不冲突（`F1` vs 右 Alt）；若用户设成同一组合键，仲裁给出提示。`screenshotShortcut` 设为空字符串表示不注册全局截图键。

### 4.4 Preload / IPC 契约（`window.launcherAPI`）

- `commands`：`rendererReady / hide / openTask / selectProject / listProjects / getShortcut / getSubmitDefaults / submitTask / selectFiles / selectFolder / captureCapabilities / captureStart / captureFreeze / captureSave / captureDownload / captureExtractText / capturePin / captureCancel / scrollCapture* / relocateReady / openWorkSettings / ocrRetry`。
- `events`：`clear / willHide / resummon / relocate / captureResult / scrollCaptureChunk / scrollCaptureState / addFiles / appearance / submitState`。
- `dictation`：`commands.start / sendAudio / stop`；`events.pressed / released / result`。
- 通道常量统一加入 `packages/shared/src/channels.ts` 的 `PlatformChannels`，命名 `quin:launcher-*` / `quin:screenshot-*`；请求均带 zod 校验。
- 启动器 preload 独立文件 `packages/desktop/src/preload/launcher.ts`，`contextIsolation:true, nodeIntegration:false, sandbox:true`。
- 独立截图窗口使用独立 preload（`window.captureAPI`，通道同属 `quin:screenshot-*`）：`captureReady / captureStart / freeze / save / saveAs / download / pin / extractText / ocrRetry / scrollCapture* / cancel / finish` 与事件 `captureResult / scrollCaptureChunk / scrollCaptureState / willClose`；与 `window.launcherAPI` 共享渲染组件但通道按窗口收窄，互不越权。

## 5. 全平台热键实现

抽一条平台热键层，UI 与状态机与平台无关。

| 平台 | 主实现 | 依赖/权限 | 降级 |
|---|---|---|---|
| Windows | 新增 C# helper 子进程 `packages/desktop/native/windows-keyboard-hook/`：`SetWindowsHookExW(WH_KEYBOARD_LL)` 监听右 Alt，吞键，向主进程 stdout/管道输出 `down`/`up` | 普通权限进程无法拦截管理员（高完整性）窗口前台按键，文档写明；可在设置中改键避开冲突 | 钩子不可用时用 Electron `globalShortcut`（单击切换，听写由胶囊内麦克风按钮触发） |
| macOS | 新增 Swift helper 子进程 `packages/desktop/native/macos-keyboard-hook/`：`CGEventTapCreate` 监听 flagsChanged（右 Option keycode）并返回 `nil` 吞键，输出 `down`/`up` | 需要「辅助功能」授权（`AXIsProcessTrustedWithOptions` 提示并引导到系统设置）；沿用 `macos-window-bounds/main.swift` 的 Swift 子进程先例 | 未授权时 `globalShortcut` 单击切换 + 胶囊内麦克风按钮听写，并在设置页说明如何授权 |
| Linux（X11） | 新增 C helper `packages/desktop/native/linux-keyboard-hook/`：`XGrabKey` 在 root 窗口 grabs 右 Alt keycode 并接收 KeyPress/KeyRelease（全局吞键） | 依赖 X11 | `globalShortcut` |
| Linux（Wayland） | Wayland 合成器的安全模型不允许全局吞键；使用 Electron `globalShortcut`（点按切换），长按听写改由胶囊内麦克风按钮触发 | — | 设置页明示 Wayland 常态 |
| Linux 兜底 | 无可用输入时 `globalShortcut` 单击切换 | — | 设置页允许改为组合键 |

说明：平台 helper 均通过主进程以子进程方式启动、随主进程退出而回收；helper 协议（起停、心跳、输出 JSON 行）单独定义并有单测/集成测试。是否可走 `globalShortcut` 的能力由 `describe()` 上报，UI 按能力展示提示文案。

## 6. 语音听写（复用 Quin Work 现有语音体系）

- **引擎解析单一事实来源**：启动器不自建 ASR 路由。长按进入听写后，音频经启动器 IPC 交给主进程，主进程向 Host 发 `LauncherTranscribeVoice`；Host 侧复用现有 `transcribeVoice` 的同一实现与语音设置解析（本地语音引擎 / provider 路由 / 远程 ASR 直连配置，按 Quin Work 语音设置生效）。不复制设置值、不在渲染层做引擎判断。
- **采集与协议**：
  - 进入听写：`dictation:start`；渲染层 `getUserMedia` 采集，按现有 `useVoiceTranscription` 的采样/编码方式处理（或 16k 单声道，需与 Host 转写入口约定格式并满足单次 512 KiB 上限；超限处理见风险）。
  - 松手：`dictation:stop`；一次转写并返回 `dictation:result { type:"final"|"error", text }`，插入编辑器插入点。
  - 实时 `partial` 中间结果不阻塞本期（Quin 现有 `transcribeVoice` 为一次性返回）；后续如引擎支持流式，再在同一通道增加 `partial`。
- **UI（Quin 体系）**：麦克风按钮 36×36；听写态隐藏发送/附件按钮、占位文字「正在聆听」、Quin 品牌色波形粒子（canvas 44×44，粒子网格参数参考行为但颜色取 `--color-brand`）、胶囊外圈扩散光晕 1.5s；图标切换 220ms 交叉过渡。
- **并发防护**：`start` 异步（示例思路：`latestStart` token 让旧请求失效）；麦克风权限失败给出错误 Toast 并回退编辑态。
- **依赖**：`macOS` 需要 Info.plist 麦克风用途说明（如已有录音能力则复用现有声明）。

## 7. 任务提交（正式进入 Quin Work 任务列表）

### 7.1 Host 新增消息

`packages/shared/src/channels.ts` 的 `HostMessageTypes` 增加：

- `LauncherSubmitTask`（main → host，带 `requestId`）与结果回传类型（host → main）；
- `LauncherTranscribeVoice`（main → host，带 `requestId`）与结果回传类型。

Host 处理函数：

1. `launcherSubmitTask`：在 Host 内解析目标 workspace（`workspacePath/workspaceIdentity`）、模型（`IModelSelectionService.getView`）、`mode`、`thoughtLevel`（沿用新建会话默认），**复用 v4 会话创建与首条消息提交的同一服务路径**（`createSession` + `sendText` 的实现层），保证附件、斜杠命令、模型选择、标题生成与主 UI 一致；产出 `{ taskId, sessionId, workspacePath, workspaceIdentity }` 回执。
   - 任务**不携带** `automationId` 等伪造归属；由既有 `quinTaskIndexSyncer` 生成标题；新任务按既有 `moveGroupedTaskToTop` 置顶，并通过既有广播机制让主窗侧栏实时刷新。
   - 失败回执包含可读错误码/消息（如无工作区、无模型、会话创建失败、附件非法），启动器保留输入并可重试。
2. `launcherTranscribeVoice`：复用第 6 节语音转写路径。

### 7.2 主进程回执后的动作

- 收到 `taskId` 回执：`showMainWindow + focus`（最小化则 `restore()`；macOS 加 `app.show()`/`app.dock?.show()` 惯例）→ 通过既有 `APP_NAVIGATION_IPC` 发送 `{ workspacePath, workspaceIdentity, taskId }`，主窗 UI 的 `useAppControlNavigation` 自动 `selectTask`。
- 启动器切到 **mini 胶囊态**：显示「Quin 开始工作了」+「查看任务 →」，5 秒后自动隐藏；点击「查看任务」立即触发第 7.2 的导航并隐藏。
- 失败：Toast 显示原因，不切 mini、不清空输入。

### 7.3 提交载荷

```ts
interface LauncherSubmitTaskPayload {
  requestId: string;
  prompt: string;                       // 文本（可为空仅含附件时拒绝或允许需按 v4 规则）
  attachments: LauncherAttachment[];    // 截图、图片、拖入文件（路径或临时文件引用）
  workspacePath: string;
  workspaceIdentity?: string;
  model?: string;                       // 缺省由 Host 解析默认
  mode?: string;
  thoughtLevel?: string;
}
```

- 默认工作区：最近活跃项目（读 `AppSettings.lastActiveTaskByWorkspace` / `lastWorkspaceSession` 的当前项目，具体优先级在 P0 spike 确认）；胶囊内可切换项目（项目选择 Popover，复用/参考 `packages/ui` 既有项目选择组件）；无项目时提示先选项目。
- 附件：截图产物通过临时文件引用传递，由 Host 侧走现有附件/消息提交流程。

## 8. 截图体系（启动器内截图 + 独立截图工具）

截图功能面参考 Snow Shot（`C:\Users\Aut-Design\Desktop\snow-shot`）的功能实现；**只参考功能行为，不参考界面**（界面统一 Quin 视觉），**不复用其 GPL 代码/模型/资源**（见第 15 节）。

### 8.1 两个入口，同一套引擎

| 入口 | 触发 | 完成后行为 |
|---|---|---|
| 启动器内拖拽截图 | 启动器已显示时，在透明遮罩上按住拖拽（Kimi 行为） | 复制 → 写剪贴板并**回填为启动器附件**；取消 → 回到胶囊编辑态；也可保存/贴图/OCR/滚动/长图 |
| 独立截图工具（不依赖启动器） | 全局快捷键 `screenshotShortcut`（默认 `F1`；`screenshotEnabled=false` 时不注册）；或托盘/菜单入口 | **不强制回填输入框**；默认「复制并退出」（`screenshotAfterCopyAction` 可改为贴图/保存/回到启动器/静默），可编辑、贴图、保存、OCR、滚动截图等 |

- 两个入口共享 `ScreenshotService`（主进程）与渲染层 `CaptureSurface` / 标注编辑 / OCR 文本面板 / 滚动截图 / 长图编辑组件；差异只在于「是否显示胶囊」「默认动作」。
- 独立截图使用独立的透明全屏窗口（`capture-surface.html` + 独立 preload），不显示胶囊；选区确认后立即按动作退出（除非用户点击固定/OCR/继续编辑等）。
- 启动器窗口、独立截图窗口与录屏窗口都**不挂 Host 进程**；截图/录屏数据只在本地，不进项目目录（远程 OCR 经主进程 → Host 调用用户配置的模型）。

### 8.2 数据流

```
入口：拖拽（启动器内）或独立热键/菜单
  → captureStart → 首次移动 captureFreeze
  主进程 freezeScreen()：采集当前显示器整屏（采集实现见 8.8 / P0 spike），不含截图 UI 自身
  渲染层画冻结帧到 canvas → 选区、暗幕、尺寸徽标、放大镜（8×8→8 倍，坐标/RGB/HEX/色块/提示；
    Shift 切 RGB↔HEX，Ctrl/Cmd+C 复制色值并结束）
松手：宽高 < 6px → finish("dismiss") 收起；否则进入编辑态
编辑态工具条：
  ├─ 复制 → 写剪贴板（独立入口默认退出；启动器入口回填附件）
  ├─ 保存 / 另存 → 写 screenshotSaveDir（模板见 8.9）
  ├─ 取消 / Esc → 回到上一级（启动器输入框 / 直接退出）
  ├─ 固定到屏幕 → capturePin → 贴图窗口（8.5）
  ├─ 滚动截图 → scrollCaptureStart(selection) → 滚轮注入 + 重复采集 + 拼接 → 长图编辑器（8.6）
  ├─ 提取文字 → OCR（8.7）→ 文本面板（loading/ready/empty/failed；编辑/复制/重试）
  └─ 其他工具：裁剪、二维码、贴图剪贴板内容等（按阶段，见第 11 节）
```

### 8.3 关键规格

- 坐标单位：选区是 CSS 像素，冻结帧是设备像素；`frameScale = frozen.width / innerWidth`，所有导出/尺寸/取色/裁剪都乘 `frameScale`。多屏 + 125%/150%/200% 缩放与 HDR（如平台支持）分别验证。
- 选区描边 2px（用 Quin 品牌色，不复用 Kimi 色值），8 个手柄可拖动缩放；暗幕用中性半透明遮罩；尺寸徽标 `tabular-nums`；放大镜读数区为深色底白字（取 Quin 深色 token）。
- 选区支持：矩形（基础）、固定比例、复用上次选区、拖出/输入坐标；徒手/多边形/曲线列为后续可选（按 8.4 阶段）。
- Esc 逐级退出：先退 OCR 面板/文字编辑，再取消选区，最后退出截图；启动器入口则回到胶囊。
- `Shift` / `Ctrl+C` / `Cmd+C` 取色行为保持；输入法 `isComposing` 时不触发提交。

### 8.4 功能面（参考 Snow Shot，按阶段落地 → 见第 11 节）

| 功能族 | 本期范围（分期见第 11 节） |
|---|---|
| 采集模式 | 区域框选（矩形、固定比例）、**焦点窗口**、**当前显示器（全屏）**、**延时截图**、**上次选区复用**、滚动长截图 |
| 标注工具 | 选择/移动/缩放、矩形/椭圆等形状、箭头/直线/折线、画笔/高亮、马赛克、高斯模糊、文字（字体/字号/颜色/描边/气泡对齐基础项）、序号、撤销/重做、橡皮擦（元素）、放大镜/聚光灯/激光笔（演示类，P5 可选） |
| 标注后动作 | 复制（可设复制后动作）、保存/另存为、下载、取消、固定到屏幕、OCR、二维码（可选）、滚动截图、打印（可选）、裁剪 |
| 贴图（见 8.5） | 缩放(滚轮 10–500%，以鼠标为中心)、移动/缩放/旋转/翻转、不透明度、点击穿透、置顶、多贴图管理、贴图历史/恢复上次关闭、复制/保存、文字贴图、OCR 并复制文字 |
| OCR/识别（见 8.7） | 默认本地离线 OCR；设置可切远程（用户配置的视觉多模态模型）；文本面板编辑/复制/重试；二维码解码（可选，P7 评估） |
| 滚动/长图（见 8.6） | 自动滚动采集、拼接进度/停止、长图标注编辑器、保存/复制/贴图/下载 |
| 历史 | 本地截图历史（缩略图列表、按时间保留、重新编辑/贴图/保存/删除、条数/天数/体积上限）—— P4/P5 |
| 图片处理（后续可选） | 拼接/分割/压缩、编辑已有图片、全屏画布 —— P6 可选，按时间与价值排序 |

### 8.5 贴图窗口

参考 Snow Shot 的贴图能力（只参考行为）：
- 每次贴图创建独立无边框置顶窗口（透明背景、`skipTaskbar`），支持：
  - 拖动移动、边框缩放、旋转/翻转/复位；
  - 滚轮缩放 10%–500%（以鼠标位置为中心、步进约 10%）、中键复位；
  - 不透明度 10%–100%、点击穿透（按住修饰键临时或设置切换）、置顶/锁定；
  - 双击关闭（可配置）、右键菜单（复制、保存、OCR、复制文字、标注、关闭等）；
  - 多贴图：拖动排序、批量选择、全选、批量保存/复制、批量关闭；
  - 贴图历史：记录最近关闭的贴图，支持「恢复上次关闭」（默认快捷键可设）、清理；本地存储，按 `screenshotHistoryRetention` 保留上限；
  - 复制文字：OCR 后复制原文文本；文字贴图（把剪贴板文本作为贴图显示，最大宽度约 1024、字号 16 起，按 Quin 视觉）；
  - 贴图剪贴板内容：可固定剪贴板中的图片/文本。
- 贴图图片不写入项目目录；可使用应用数据临时目录，关闭/清理时回收。

### 8.6 滚动截图与长图编辑

- 主进程向目标窗口发送滚轮输入（Win `SendInput`；macOS `CGEventCreateScrollWheelEvent`；Linux X11 XTest），每次滚动后重新采集选区区域；渲染层按重叠区对齐拼接成一张长图，显示进度/停止提示条。
- 拼接完成后进入**长图编辑器**（复用同一套标注工具栏与导出链路），可保存为附件、下载或复制。
- 平台不支持滚轮注入（如 Wayland）时给出明确提示并禁用该按钮；自动滚动间隔与「工具栏是否入镜」作为设置项（默认 200ms、不拍入）。
- 长图编辑器的导出选项跟随全局导出设置（PNG/JPEG/WebP 与质量）。

### 8.7 OCR（本地离线优先，可切远程模型）

**模式切换**：设置页「OCR」分组提供 `ocrMode: "local" | "remote"`，默认 **本地离线**；语义与语音听写的「本地语音引擎 / 远程 ASR」对称。可在 OCR 面板提供同样的切换入口或只跟随设置（默认跟随设置，面板显示当前模式）。

| 模式 | 实现 | 说明 |
|---|---|---|
| 本地（默认） | Windows：C# helper 子进程 `packages/desktop/native/windows-ocr/`，调用 `Windows.Media.Ocr.OcrEngine`；macOS：Swift helper 子进程（Vision `VNRecognizeTextRequest`）；Linux：无系统 OCR 时禁用本地模式并提示，可选 Tesseract（后续增量） | 离线、不联网；无语言包时回显可读原因；按平台能力上报 |
| 远程（可选） | 主进程 → Host 新消息 `ScreenshotOcrRemote`（带 requestId）→ 复用现有模型提供方/凭据体系调用**用户已配置**的视觉多模态模型（如豆包/火山方舟、DeepSeek 等，具体接口与图像入参格式以各厂商官网最新文档为准；优先走仓库现有的 OpenAI 兼容 provider 适配，如某厂商不支持图像输入则按能力禁用/提示） | 用户显式开启并配置后才发送选区图片；密钥存现有加密凭据服务，不落 `setting.json`；不内置任何官方账号/密钥；请求超时、失败、无视觉能力模型均给出可读错误 |

- 远程 OCR 只发送**选区裁切后的 PNG**（不含全屏其它内容），沿用现有 provider 凭据与代理/网络设置；不上传 OCR 结果到其它地方。
- 两种模式返回统一结果结构 `{ text, blocks?, mode, providerId?, modelId? }`，文本面板（loading/ready/empty/failed；编辑/复制/重试）不感知底层模式；切换模式后重试即按新模式执行。
- 不引入在线翻译/表格/文档识别/AI 视觉模型（Snow Shot 的「视觉模型转换表格/Markdown/LaTeX」不在范围）；不复制 Snow Shot 的 PaddleOCR 模型。
- 二维码解码：可选能力，仅在本仓库依赖合规审查通过后加入；不做在线识别。
- OCR 仅处理选区 PNG（内存/临时文件），不落项目目录。

### 8.8 采集后端与跨平台

- **采集后端（P0 spike 验证）**：Electron `desktopCapturer` 可做整屏/整窗初步采集；「焦点窗口」「当前显示器」「排除自身窗口」「HDR/高 DPI」需要评估平台原生采集 helper（Windows 优先 WGC/DXGI；macOS ScreenCaptureKit；Linux X11 XGetImage / PipeWire portal）或先用 `desktopCapturer` 降级。选定结论记录到实现注释/ADR。
- **采集 UI 窗口排除自身**：截图前一瞬需要保证冻结帧不含截图 UI（隐藏/透明化/原生排除句柄等方案由 P0 验证选定），并保证选区与导出不混入 UI。
- **焦点窗口检测**：Win `GetForegroundWindow`（新 helper 或扩展）；macOS `CGWindowListCopyWindowInfo`（需屏幕录制权限）；Linux X11 `_NET_ACTIVE_WINDOW`。
- **权限**：macOS 屏幕录制（ScreenCaptureKit/desktopCapturer）与辅助功能分别在设置页提示授权路径；未授权给出可读错误而不是静默失败。
- **延时截图**：倒计时可在工具栏/系统托盘提示，到点自动进入选区/全屏；期间窗口不抢焦点。

### 8.9 独立截图工具设置（新增 `AppSettings` 字段，见 4.3）

- 总开关 `screenshotEnabled` 与截图快捷键 `screenshotShortcut`（默认 `F1`，可改键/清空）；
- 截图后行为 `screenshotAfterCopyAction`（默认「复制并退出」；可选「贴图」「保存」「静默」「回到启动器」）；
- 保存目录/文件名模板/格式（PNG 默认，JPEG/WebP 及质量）/是否自动复制；
- 贴图默认项（初始缩放/不透明度/点击穿透/双击关闭/恢复上次关闭）；
- 延时秒数（默认 3）、滚动截图间隔（默认 200ms）、是否把工具栏拍入长图（默认否）；
- 历史保留上限；首次使用引导（`screenshotOnboardingSeen`）。
- 开关关闭时：释放独立截图热键与托盘入口，但启动器内拖拽截图仍可用。

### 8.10 明确不纳入本期

- 在线翻译、表格识别、LaTeX、Markdown、文档识别、AI 转换（均需外部固定在线服务/模型，非用户自配 OCR 场景）；
- MCP 工具暴露（Snow Shot 的 MCP 能力）；
- 云上传、AirDrop 等外部分享渠道；
- 录屏相关的在线发布/云分享与直播推流（本地录屏见第 9 节）。

## 9. 录屏（视频与动图）

功能面参考 Snow Shot 的录屏能力（只参考功能，不参考界面，不复用其 GPL 代码、编码器或资源）。

### 9.1 入口与窗口

- 独立全局热键 `recordingShortcut`（默认不占用常用冲突键，可改键/清空，纳入统一热键仲裁）；托盘/菜单入口。
- 录制模式：区域框选、当前显示器（全屏）、焦点窗口/应用窗口。
- 选定后倒计时（默认 0 或 3 秒，可配）→ 开始录制；录制中显示独立悬浮工具条 `recording-bar.html`（独立 preload，不依赖启动器胶囊/主窗）：计时、暂停/继续、停止、取消。
- 悬浮条本身不被录进画面（参照截图排除自身 UI 的方式，P0/录屏 spike 验证）。

### 9.2 音频

- **系统音频**与**麦克风**独立开关（默认系统音频开、麦克风关）：复用仓库现有 `meetingSystemAudio.ts` 的 `desktopCapturer` + `audio: "loopback"` 能力（Windows 原生 loopback；macOS 14.2+ 支持系统音频，需要屏幕录制权限）；麦克风走 `getUserMedia`。
- 可混音为单音轨或双音轨分离（默认分离关）；无音频权限时给出可读错误并允许仅视频录制。
- macOS 需要麦克风用途说明与屏幕录制授权提示；Linux Wayland 系统音频依赖 portal，能力不足时按能力上报。

### 9.3 录制行为

- 帧率默认 24/30、分辨率 1080p（按采集源自适应），可配置；录制中暂停/继续不丢失已录内容。
- 停止后进入预览/导出确认：保存、复制、打开所在目录、重新录制、丢弃；错误中断给出可恢复提示。
- 可选项（P7）：显示鼠标光标、鼠标点击/滚动高亮、键盘按键提示、摄像头叠加、跟随鼠标缩放。

### 9.4 导出与编码

- **基线**：Chromium `MediaRecorder` 产出 WebM（VP8/VP9 + Opus），可直接保存 WebM。
- **MP4（H.264/AAC）与 GIF/APNG/WebP** 需要编码方案：编码器选型在 P0/录屏 spike 中评估（仓库现有能力 / 系统自带编码器 / 可引入的开源编码组件，需通过许可证与打包审查），确定后实现；若某格式未获批则按能力禁用并说明原因，WebM 基线不受阻塞。
- 保存目录/文件名模板/画质（默认系统「视频」目录，模板可配，如 `QuinRecord_{YYYY-MM-DD_HH-mm-ss}`）；可选后期裁剪/变速/分段（P7）。
- 不自动上传、不写项目目录；录制文件仅保存在用户配置的本地目录。

### 9.5 设置

见 4.3 录屏字段；设置页「录屏」分组：启用开关、快捷键、默认模式、系统音频/麦克风、帧率/分辨率/格式/画质、倒计时、保存目录/模板、鼠标/按键高亮等。

## 10. 视觉与品牌（Quin Work 体系）

- **形态保留**：600px 胶囊、圆角 34、`.5px` 描边、进出场 `rise` 0.24s `cubic-bezier(.2,0,0,1)`（`translateY(10px) scale(.98)`）、composer ↔ mini 过渡（高度 0.18s / 宽度 0.32s / cell 透明度 0.24s）、Popover 圆角 24、Toast 胶囊。圆角/间距如与 Quin 既有 token 存在明确映射，优先取 Quin token。
- **配色/令牌**：全部取 `packages/ui/src/theme-tokens.css` 的 Quin 令牌（主色 `--color-brand`，浅色 sky-400、深色 sky-500），不引入 Kimi 的 `--Colors-KMBlue` 等变量；暗色/亮色两套均适配。
- **组件**：“Quin 现成组件 → 上游自绘 → 按同风格新增标准件”顺序；禁止原生控件（含 datalist）；Toast 用 `components/ui/toast.tsx`，Popover 用 `components/ui/popover.tsx`，键帽提示用 `kbd.tsx`/`ControlShortcutBadge` 风格。
- **输入**：Lexical 编辑器或复用 `LexicalChatInput` 能力（Enter 发送、Shift+Enter 换行、粘贴图片、拖拽文件、`/` 命令、附件条、项目 Popover）。
- **素材**：不使用 Kimi 图标、`MiSans` 字体、引导插图、音视频；Quin 头像/logo 用仓库内自有 SVG（如 `D:\projects\Quin\quin-logo`、`quin-work-svg` 既有素材）；提示音自制或不做；字体用系统默认。
- **文案进 i18n**：新增 key 到 `packages/ui/src/i18n/locales/`（zh-CN、en-US 等全部语言表），如「Quin 开始工作了」「查看任务」「正在聆听」「拖拽截图」等。品牌名统一 “Quin Work”。
- 引导卡（首次唤起）：600×309、圆角 34，标题/说明/分页点按形态复刻，插图与文案自制；只显示一次（`launcherOnboardingSeen`）。
- **提示音（留到全部功能开发完成后制作）**：本期先预留统一音频资源目录与触发点（如任务完成、复制成功、截图快门、开始/结束听写等，最终清单收尾阶段确认）；全部功能完成后由用户生成或由我生成**原创/免版权**音效并集成，不复用 Kimi/Snow Shot 或任何第三方素材；未生成前相关触发静默并可通过设置关闭提示音。

## 11. 分阶段实施

### P0 技术验证 spike（全部通过才进 UI；任一项给出降级对策）

1. 透明全屏窗口在多屏 + 125%/150% 缩放下的点击/定位/DPI 行为。
2. 三平台热键 helper：win32 C#、macOS Swift（含授权探测）、Linux X11 C 子进程的 `down/up` + 吞键；`globalShortcut` 降级；统一热键仲裁原型（启动器 / 独立截图 / 录屏 / 现有语音热键不互抢）。
3. 截图采集后端对比：`desktopCapturer` vs 平台原生采集（Win WGC/DXGI、macOS ScreenCaptureKit、Linux X11）——覆盖整屏、焦点窗口、排除自身 UI、HDR/高 DPI；选定方案并写入实现注释/ADR。
4. 截图采集不含启动器/独立截图窗口自身（隐藏/透明化/原生排除句柄等方案对比）。
5. Host `LauncherSubmitTask`：主窗隐藏/未聚焦时也能 createTask + 首条消息提交成功，任务出现在索引/广播/标题生成；`LauncherTranscribeVoice` 按语音设置走通本地与远程两条路径；远程 OCR 模型调用通路验证（`ScreenshotOcrRemote`，OpenAI 兼容图像输入；确认豆包/DeepSeek 等官方最新接口与图像能力，以实际为准）。
6. 录屏 spike：`desktopCapturer`/`getDisplayMedia` + `MediaRecorder` 录制 WebM 基线；系统音频 loopback（Win/macOS/Linux）与麦克风；编码导出 MP4/GIF/APNG/WebP 的编码器选型、许可证与打包可行性。
7. 确认平台 helper（热键/采集/OCR/滚轮注入）的打包、签名、杀软行为（沿用 `native/` 现有构建脚本惯例）。

### P1 MVP：启动器唤起 + 胶囊 + 任务入列 + 设置骨架

- 主进程：`desktopLauncher*.ts`（窗口、LauncherService、press 状态机、设置字段与默认迁移、IPC 注册、光标跟随、失焦收起、热键仲裁与设置变更）、启动器 preload 与 tsup 入口、vite 多入口。
- Host：`LauncherSubmitTask` 处理与回执、广播/导航联动。
- 渲染层：`launcher.html` + `src/renderer/src/launcher/`（LauncherApp、胶囊、Lexical 输入、项目选择、附件基础、提交、mini 态、Toast、错误提示）。
- 主进程：收到回执后主窗聚焦 + `APP_NAVIGATION_IPC` 导航。
- 设置：`AppSettings` 字段、校验（`validationAppSettings.ts`）、设置页「启动器」「截图」「OCR」「录屏」四组框架（开关/改键/平台能力提示/i18n）；独立截图/录屏热键先注册但功能随 P3/P6 上线。
- 验收：隐藏态按下唤起→输入→提交→任务出现在侧栏并置顶、可跳转；再按 400ms 内松手收起；主窗聚焦时转发工作区；无项目时提示；设置字段持久化与默认迁移正确。

### P2 语音听写

- 状态机 400ms 判定、dictation 事件、`LauncherTranscribeVoice` Host 链路、按 Quin Work 语音设置走本地引擎/远程 ASR。
- UI：麦克风按钮/波形粒子（品牌色）/「正在聆听」/光晕；松手后转写结果插入输入点；并发与失败处理。
- 验收：长按 ≥400ms 进入听写；松手不收起；本地与远程两种配置各验一遍；错误路径不丢输入。

### P3 截图核心引擎（两入口共用）+ 基础标注 + 独立截图

- 采集模式：区域框选（矩形、固定比例）、当前显示器（全屏）、焦点窗口、延时截图、上次选区复用。
- 渲染层：拖拽选区、暗幕、尺寸徽标、放大镜取色（Shift / Ctrl+C）、手柄缩放、Esc 层级、<6px 视为点击空白收起；DPI 换算。
- 独立截图入口：`screenshotShortcut`（默认 `F1`）唤起独立截图窗口；默认「复制并退出」；设置开关关闭后释放热键；托盘入口。
- 标注工具栏（基础）：选择/移动/缩放、矩形/椭圆等形状、箭头/直线/折线、画笔/高亮、文字、序号、马赛克/模糊、撤销/重做、橡皮擦（元素）；裁剪基础。
- 动作闭环：复制（启动器入口回填附件；独立入口默认复制并退出）、保存/另存为（目录/模板/格式设置）、下载、取消；Toast 与错误提示。
- 验收：多屏 + DPI 下坐标与导出像素正确；启动器内截图回填并随任务提交；独立热键截图后复制即可退出，不依赖启动器与主窗；F1 与其它热键冲突有提示。

### P4 贴图、OCR（本地 + 远程）、截图历史

- 贴图窗口（参考 8.5）：拖动/缩放/旋转翻转、滚轮缩放 10–500%、不透明度、点击穿透、置顶/锁定、双击关闭/右键菜单、多贴图管理、贴图剪贴板内容、文字贴图、贴图历史与恢复上次关闭。
- OCR 本地模式：平台系统 OCR helper（Win C# `Windows.Media.Ocr`、macOS Vision、Linux 禁用/可选）→ 文本面板（loading/ready/empty/failed，编辑/复制/重试）；贴图 OCR 复制文字。
- OCR 远程模式：`ocrMode="remote"` + Host `ScreenshotOcrRemote`（用户配置的视觉多模态模型，复用提供方/凭据体系）；OCR 设置分组（本地/远程切换、模型/提供方选择、语言、复制行为）；失败/无视觉模型/超时提示；远程仅发送选区 PNG。
- 截图历史：本地列表（缩略图、保留上限、重新编辑/贴图/保存/删除）。
- 验收：本地与远程两模式各跑通并可按设置切换；无语言包/无权限/无远程配置有可读提示；关闭后临时文件与进程回收。

### P5 滚动截图/长图编辑 + 启动器增强

- 滚动截图（平台滚轮注入 + 重叠拼接 + 进度/停止）与长图编辑器（同套标注与导出）。
- `/` 斜杠命令面板、`@`/项目、附件拖拽与粘贴图片、首次引导卡（启动器与独立截图各一张）。
- 验收：滚动截图在支持平台完成长图保存/复制/贴图；不支持平台给出明确提示；启动器各项增强回归通过。

### P6 录屏（视频与动图）

- 入口与热键：`recordingShortcut` + 托盘/菜单，统一热键仲裁；独立录制悬浮条窗口。
- 采集模式：区域框选、当前显示器、焦点窗口；倒计时；暂停/继续/停止/取消；悬浮条不拍入画面。
- 音频：系统音频（复用 `meetingSystemAudio` loopback 能力）与麦克风独立开关、可选双轨/混音；权限错误可读提示。
- 导出：WebM 基线；按 P0 选型实现 MP4（H.264/AAC）与 GIF/APNG/WebP（未获批格式按能力禁用并说明）；保存目录/模板/画质设置。
- 验收：三平台在支持范围内录制/暂停/停止/保存可用；系统音频与麦克风分别验证；不残留录制中窗口/媒体流。

### P7 录屏增强 + 收尾（提示音、引导、可选进阶）

- 录屏增强（按时间）：显示光标、鼠标点击/滚动高亮、键盘按键提示、摄像头叠加、跟随鼠标、后期裁剪/变速、中断恢复；
- 提示音制作与集成：全部功能完成后由用户生成或我生成原创音效（任务完成、复制成功等，清单收尾确认）并接入统一触发点；设置可关闭；
- 可选进阶（另行确认）：图片拼接/分割/压缩、编辑已有图片、全屏画布；演示类标注（放大镜/聚光灯/激光笔/水印/滤镜效果）、打印；二维码解码（依赖合规审查通过后）；实时 partial 听写；录屏逐帧/分段与更多输出选项；
- 验收：全部 P0–P6 验收项回归；提示音触发正确且可关；无功能遗漏与进程/临时文件残留。

每个阶段完成即跑既有验证（见第 13 节）与对应验收清单。

## 12. 涉及文件（预估）

- `packages/shared/src/channels.ts`（`PlatformChannels` 新增 `quin:launcher-*`、`quin:screenshot-*`、`quin:recording-*`；`HostMessageTypes` 新增 `LauncherSubmitTask`、`LauncherTranscribeVoice`、`ScreenshotOcrRemote` 及回执类型）
- `packages/shared/src/protocol.ts`、`packages/shared/src/validationAppSettings.ts`（启动器/截图/OCR/录屏设置字段与校验）
- `packages/desktop/src/main/desktopLauncher*.ts`（窗口/服务/状态机/IPC/听写/提交桥）、`desktopScreenshot*.ts`（采集/选区/贴图/OCR/滚动/历史/独立截图窗口）、`desktopRecording*.ts`（录屏采集/音频/编码/悬浮条窗口）、`desktopGlobalHotkeyArbitrator.ts`（统一热键仲裁）、`index.ts` 装配
- `packages/desktop/native/windows-keyboard-hook/`、`native/macos-keyboard-hook/`、`native/linux-keyboard-hook/`
- `packages/desktop/native/windows-capture/`、`native/macos-capture/`、`native/linux-capture/`（按 P0 选型落地）
- `packages/desktop/native/windows-ocr/`、`native/macos-ocr/`、滚轮注入 helper（按平台/阶段）
- `packages/desktop/src/preload/launcher.ts`、`preload/captureSurface.ts`、`preload/recordingBar.ts`（或按窗口拆分/合并）、`tsup.config.ts`
- `packages/desktop/src/renderer/launcher.html`、`capture-surface.html`、`recording-bar.html`、`src/renderer/src/launcher/**`、`src/renderer/src/capture/**`、`src/renderer/src/recording/**`、`vite.config.ts`
- `packages/desktop/src/host/index.ts`（`LauncherSubmitTask`、`LauncherTranscribeVoice`、`ScreenshotOcrRemote` 处理）
- `packages/ui/src/i18n/locales/*`（新文案 key）；如需新增标准件则放 `packages/ui/src/...` 并遵守组件约束
- 提示音资源位（收尾阶段加入，如 `packages/ui/src/assets/sounds/` 或桌面 renderer 静态资源目录；原创音效）
- `packages/desktop/src/main/voiceGlobalHotkeyController.ts` 附近的热键仲裁整合
- 测试：新增 `*.test.ts` 与既有单测/架构检查配套

## 13. 测试、验证与风险

### 13.1 验证

- 单测（不依赖 Electron 的纯模块）：按键状态机 400ms 边界/tapAction/picker 守卫/注册代次、热键仲裁、窗口定位公式与多屏 DPI 换算、提交载荷拼装、Host 提交处理器、转写路由、设置默认与校验、截图导出/选区/坐标换算、贴图缩放/不透明度/点击穿透状态机、滚动拼接重叠计算、文件名模板；OCR 模式路由（local/remote）与远程请求构造/错误映射；录屏状态机（倒计时/录制/暂停/停止/取消）、音轨混音与导出参数、录制文件名模板。
- 集成/契约测试：新增 IPC 通道 zod 校验、HostMessageTypes 往返、热键仲裁冲突拒绝、截图动作（复制/保存/贴图/回填）链路、`ScreenshotOcrRemote` 的 provider 能力校验、录屏采集与导出回执。
- E2E（如现有 Playwright Electron 设施可承载）：唤起→输入→任务入列→跳转；独立截图热键→选区→复制退出；启动器内截图回填提交；OCR 本地/远程切换；录屏开始/暂停/停止并产出文件。
- 每个阶段完成跑：`pnpm run lint`、`pnpm run architecture:check -- --changed`、`pnpm run typecheck`、全量单测（按 pre-push 本地必须跑通的既有要求）。
- 真机验收：Windows 10/11 多屏 + 125%/150%；macOS（辅助功能与屏幕录制/麦克风授权流程、未授权降级）；Linux X11 与 Wayland 降级路径；关闭启动器/截图/录屏后不残留热键、hook、helper 进程与媒体流。

### 13.2 风险与对策

| 风险 | 对策 |
|---|---|
| 右 Alt 与 AltGr/输入法冲突；`F1` 与其它应用/系统冲突 | 可改键、可关闭、可清空截图键；默认键解析参考键盘环境探测思路；设置页说明与冲突提示 |
| 管理员窗口收不到低层钩子（UIPI） | 文档写明；可改键；不要求提权运行 |
| helper 杀软误报/签名/打包 | P0 验证现有 `native/` 构建与打包流程可承载；失败则降级 `globalShortcut` 并保留按钮触发 |
| 抓屏包含启动器/截图 UI 本身或黑屏 | P0 对比方案（隐藏窗口/透明度/原生排除句柄/平台采集）；选型写入 ADR 或实现注释 |
| 采集后端能力差异（HDR、窗口捕获、DPI） | P0 对比 `desktopCapturer` 与原生 helper，按能力上报与降级；验收覆盖多屏与缩放 |
| Wayland 不允许全局吞键/全局抓屏/滚轮注入 | 明确能力降级（globalShortcut 单击、portal 抓屏、禁用滚轮注入），UI 给出可读提示 |
| macOS 权限（辅助功能/屏幕录制/麦克风） | 设置页说明授权路径；未授权给出可读错误与重试入口，不静默失败 |
| 录音超 512 KiB / MediaRecorder 扩展名限制 | 与 Host 转写入口约定采样格式，长按时长上限提示；超限截断或分片需在 P2 验证 |
| 主窗未启动或未聚焦时提交/导航 | P0 用隐藏主窗验证 Host 提交；导航前先唤起主窗（restore/show/focus 惯例） |
| 截图临时文件/贴图历史占用磁盘 | 应用数据目录存储 + 保留上限 + 退出清理；不写入项目目录与用户文档 |
| 热键冲突（启动器/独立截图/录屏/语音） | 统一热键仲裁，冲突明确反馈 |
| 远程 OCR 隐私与费用 | 默认本地离线；远程仅在用户显式切换并已配置视觉模型时发送**选区 PNG**；复用现有凭据与网络设置，不内置服务；失败/超时/模型无视觉能力有可读提示；不落盘额外图片 |
| 远程 OCR 厂商接口差异 | 优先走现有 OpenAI 兼容 provider 适配；豆包/DeepSeek 等按官网最新接口核对（图像入参、模型名、鉴权），不支持图像的模型在选项中标记不可用 |
| 录屏编码器（MP4/GIF/APNG/WebP）许可与打包 | P0/录屏 spike 评估仓库现有能力/系统编码器/开源组件并过许可证审查；未获批格式禁用并说明，WebM 基线始终可用 |
| 录屏系统音频/权限（macOS、Wayland、Linux） | 复用 `meetingSystemAudio` loopback 能力；权限/能力不足时允许仅视频或给出明确提示；不静默失败 |
| 录屏文件体积与中断残留 | 保留上限/提示；暂停/停止/异常退出清理媒体流与临时分片；中断文件尽量可恢复（P7） |
| 开源合规：Snow Shot GPL-3.0、Kimi 逆向资料 | 仅行为参考，独立实现；不复制代码/模型/字体/图标/文案/音效；新增第三方依赖先过许可证审查 |
| 版本递增 | 依 Quin Work SemVer 规则按内容递增（低两位归零、版本号不回收）；不执行任何 git 操作，提交由用户手动 |
| 品牌/合规 | 不复制 Kimi/Snow Shot 素材、字体、商标、私有接口与遥测；提示音原创生成；全部 Quin 自有 |
| 范围膨胀（截图 + 录屏功能面广） | 按第 11 节阶段交付；P7 可选进阶另行确认，不阻塞 P1–P6；每阶段独立验收 |

## 14. 待实现时确认的细节（非阻塞）

- 最近活跃项目的精确读取优先级（`lastActiveTaskByWorkspace` 与 `lastWorkspaceSession` 的取用顺序）。
- 附件临时文件的生命周期（创建、Host 取用、任务创建后或取消后清理）。
- 贴图窗口采用「一图一窗」还是单窗多实例，沿用仓库现有窗口单例惯例择一。
- 斜杠命令在启动器中是否与主 UI 完全同表（默认复用 `slashCommands.ts` 的定义来源）。
- 独立截图后默认退出 vs 停在编辑态：按 D9 采用「复制并退出」，是否再提供「停在工具条」预设项在实现时确认设置枚举。
- 二维码解码依赖选型与许可证（默认不进本期，P7 评审后决定）。
- 远程 OCR 的默认推荐模型与 URL/模型名示例：实现时对照豆包（火山方舟）、DeepSeek 等官网文档确认，不在代码中硬编码私有服务。
- 提示音清单与生成方式（用户生成或我生成）在 P7 收尾阶段确认。
- 录屏导出编码器的最终选型（按 P0 spike 结果）与可支持的格式矩阵。

## 15. 开源合规与参考边界

- **Kimi 启动器逆向资料**：仅参考交互行为与协议形态；不复制其代码、商标、K/MiSans 字体、引导插图、提示音，不调用其私有接口、腾讯云 ASR 或任何遥测。
- **Snow Shot（`C:\Users\Aut-Design\Desktop\snow-shot`）**：GPL-3.0-or-later 项目。本期只把它的**功能清单与行为**（含截图、贴图、OCR、滚动、录屏）作为需求参考，界面另按 Quin 视觉设计；**禁止**粘贴、改写或链接其 GPL 源码，**不复制**其 PaddleOCR 模型、图标、翻译文案（含 B 站翻译等在线服务）及录屏相关实现/资源。
- **远程 OCR 模型**：只对接用户自行配置的视觉多模态模型提供方（如豆包/DeepSeek 等，按其官网公开 API 接入），不内置账号/密钥，不替代也不代理官方服务；默认关闭。
- **所有新增能力**（采集/OCR/滚轮/键盘/热键/录屏 helper）在 Quin Work 仓库内独立实现，新增第三方依赖需通过仓库许可证与架构审查；录屏编码器选型同样过审查。
- **提示音**：全部功能完成后原创生成并集成，不复用任何第三方或 Kimi/Snow Shot 音效素材。
- **不上传、不接入固定在线截图服务**；截图、录屏与历史仅保存在本地（用户配置的保存目录或应用数据目录），用户可清理。

