# Quin Work 桌面宠物 · 设计规格

- 日期：2026-10-18
- 状态：待实施
- 素材：`D:\projects\Quin\quin-logo\小囊动画资源`（240×240 WebP，帧数与动作已齐备）
- 参考：OfficeAce Desktop Pet 规格（复刻目标）
- 平台：Windows / macOS / Linux（三平台均启用）

## 1. 背景与目标

为 Quin Work 增加桌面宠物「小囊」：透明置顶悬浮窗，播放待机、走动、睡眠、任务、开箱登场等动画；透明区域点击穿透，宠物身体可拖拽、可右键打开菜单；任务运行时在宠物侧面显示不抢焦点的任务气泡，并支持在气泡内完成权限授权与向用户提问。

### 1.1 目标

1. 三平台可运行：透明窗口、置顶、点击穿透、拖拽、位置持久化。
2. 完整状态机：intro / idle / walk / sleep / task，含优先级与互斥。
3. 任务气泡：单任务、多任务折叠、多任务展开三种形态，以及完整交互卡。
4. 设置页新增「桌面宠物」分区与显示开关。
5. 健壮降级：素材/渲染失败时本次会话停用，不污染用户偏好。

### 1.2 非目标

- 不新增监控/遥测。
- 不修改现有任务执行语义；宠物只消费任务状态与交互请求。
- 不重制现有动画素材。
- 不实现语音、养成、喂食等扩展玩法。

## 2. 关键决策

| 决策项 | 结论 | 理由 |
| --- | --- | --- |
| 平台范围 | 三平台全部启用 | 产品要求跨平台；规格中「仅 win32」作废 |
| 素材基准 | 现有 240×240，不重采样 | 12 个 webp 帧数与规格逐项吻合；alpha 包络天然对齐 |
| 任务数据来源 | 主窗口渲染层聚合，经主进程转发 | 主进程只有 runningTaskCount，拿不到标题/完成态/交互 payload |
| 交互卡 | 完整交互卡（permission + userInput） | 用户明确要求；复用 `resolveInteraction` 命令链路 |
| 气泡降级 | 临时订阅失败时显示「打开主窗口处理」 | 会话连接不可用时的最后兜底 |
| 宠物渲染页 | 独立轻量 Vite 多页入口 | 不加载完整 App，内存与启动成本低；安全边界窄 |
| 位置持久化 | 独立 `desktop-pet.json` | 窗口移动频繁，避免高频写 settings.json |

## 3. 架构

```
┌──────────────────────────────── 主窗口渲染层 (React) ────────────────────────────────┐
│  App 根挂载 useDesktopPetTaskBridge                                                   │
│   sessions index ──► 任务摘要(threadId/title/status)                                  │
│   attention 会话 ──► 按需订阅 snapshot ──► pendingInteractions 完整 payload           │
│         │ syncTasks (节流 250ms)                    ▲ resolveInteraction             │
└─────────┼───────────────────────────────────────────┼────────────────────────────────┘
          ▼                                           │
┌──────────────────────────── 主进程 desktopPet 模块 ─┴───────────────────────────────┐
│  状态聚合 / 窗口管理 / 几何与钳制 / 热区轮询 / 持久化                                 │
│  ├─ 宠物窗口 (transparent, alwaysOnTop, 240×240×scale)                                │
│  ├─ 右键菜单窗口 (324×169)                                                            │
│  └─ 任务气泡窗口 (≤388×736)                                                           │
└───────────────────────────────────────────────────────────────────────────────────────┘
          ▲ IPC 白名单 window.desktopPet（contextBridge）
          ▼
┌──────────────── 独立轻量渲染页：desktop-pet / task-popup / pet-menu ─────────────────┐
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 职责边界

- **主窗口渲染层**：唯一持有完整任务快照与会话连接的一侧。负责任务摘要聚合、attention 会话的 snapshot 订阅、`resolveInteraction` 发送，以及「打开任务」导航。
- **主进程**：窗口生命周期、几何、热区、持久化、任务状态合并与校验、气泡显隐策略、开场/睡眠/走动的调度。
- **宠物渲染页**：纯表现层 + 渲染状态机；不持有任何任务连接，不直接访问 agent 服务。
- **气泡渲染页**：任务列表与交互卡 UI；通过 preload 白名单回传动作。

## 4. 文件组织

### 4.1 shared

- `packages/shared/src/desktop-pet.ts`
  - `PetTaskStatus = "running" | "completed" | "error" | "attention"`
  - `PetInteraction`（permission / userInput 的投影）
  - `PetTask`（`threadId`、`title`、`status`、可选 `interaction`、`attentionCount`）
  - `DesktopPetState`、`DesktopPetTaskPopupState`、`DesktopPetActionResult`
  - 限制常量：`PET_TASK_ID_MAX_CHARS = 128`、`PET_TASK_TITLE_MAX_CHARS = 200`、`PET_POPUP_MAX_WIDTH = 388`、`PET_POPUP_MAX_HEIGHT = 736`
- `packages/shared/src/channels.ts`
  - 新增 `DesktopPetChannels`（见 §10）

### 4.2 main

```
packages/desktop/src/main/desktopPet/
  index.ts                    # registerDesktopPet：设置订阅、powerMonitor、screen、崩溃降级
  desktopPetWindow.ts         # 宠物窗口创建/销毁/重绘
  desktopPetMenuWindow.ts     # 右键菜单窗口
  desktopPetTaskPopupWindow.ts# 任务气泡窗口
  desktopPetGeometry.ts       # 缩放、可见包络、默认位置、钳制、跨屏重算（纯函数）
  desktopPetHitTest.ts        # 热区加载、帧索引、50ms 轮询
  desktopPetTaskBridge.ts     # 多窗口任务合并、校验、气泡显隐、礼花触发
  desktopPetStore.ts          # ~/.quin/v2/desktop-pet.json 读写
```

### 4.3 preload

- `packages/desktop/src/preload/desktopPet.ts`：三窗口共用；只暴露规格中的白名单方法。
- `packages/desktop/src/preload/index.ts`：主窗口 preload 增加 `desktopPet.getState()`、`desktopPet.sendTaskSnapshot()`。

### 4.4 renderer

```
packages/desktop/src/renderer/
  desktop-pet.html
  task-popup.html
  pet-menu.html
  src/desktop-pet/
    main.tsx
    PetStage.tsx
    usePetStateMachine.ts
    usePetDrag.ts
    petAnimations.ts
  src/task-popup/
    main.tsx
    TaskPopup.tsx
    InteractionCard.tsx
    taskPopupTypes.ts
  src/pet-menu/
    main.tsx
    PetMenu.tsx
  public/desktop-pet/
    assets/*.webp          # 12 个动画 + 1 个 steps 精灵图
    hitmaps/*.json         # 11 份逐帧热区（含 celebrate 的身体连通域）；loading-sprite 在气泡内不参与主窗口命中
```

- `vite.config.ts` 的 `build.rollupOptions.input` 增加三个 HTML 入口。

### 4.5 ui

- `packages/ui/src/desktopPet/useDesktopPetTaskBridge.ts`
- `packages/ui/src/settings/DesktopPetSettingsSection.tsx`
- 修改：
  - `src/lib/settingsNavigation.ts`：`SettingsSectionId` 增加 `"desktopPet"`
  - `src/settings/settingsPageConfig.ts`：图标 `PawPrint`、`titleId: "settings.desktopPet.title"`、`groupId: "basics"`
  - `src/SettingsPage.tsx`：挂载 `DesktopPetSettingsSection`
  - `src/i18n/locales/zh-CN.ts`、`en-US.ts`：新增所有文案

### 4.6 scripts

- `scripts/generate-desktop-pet-hitmaps.py`：Pillow 逐帧 alpha bbox，生成热区 JSON；产物提交仓库。

## 5. 窗口与几何

### 5.1 宠物窗口

```ts
new BrowserWindow({
  frame: false,
  transparent: true,
  resizable: false,
  movable: true,
  closable: false,
  skipTaskbar: true,
  alwaysOnTop: true,
  hasShadow: false,
  backgroundColor: "#00000000",
  show: false,
  webPreferences: {
    preload: desktopPetPreloadPath,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    backgroundThrottling: false,
    devTools: false,
  },
})
```

- 加载方式：开发态 `ELECTRON_RENDERER_URL/desktop-pet.html`，生产态 `loadFile(out/renderer/desktop-pet.html)`；气泡与菜单同理。
- 渲染页 CSP 允许 `default-src 'self'`、`img-src 'self' data:`、`style-src 'self' 'unsafe-inline'`；动画资源全部走相对路径。
- `did-finish-load` 后 `showInactive()`。
- `resize` 事件触发 `webContents.invalidate()`，保证透明重绘。
- `setWindowOpenHandler(() => ({ action: "deny" }))`；`will-navigate` 一律 `preventDefault()`。
- macOS：`setAlwaysOnTop(true, "floating")`，`setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })`。
- Linux：创建前检测合成器（`transparent` 能力）；不支持时本次会话停用并广播。
- 三平台均监听 `webContents.render-process-gone`、`did-fail-load`；`unresponsive` 只记录日志，不触发停用。
- 拦截 `close` 事件并 `preventDefault()`，确保 `closable:false` 在无框窗口上同样成立。

### 5.2 缩放与尺寸（2026-10-18 修订：窗口容器与宠物显示解耦）

- 素材源尺寸 `240×240`。
- **宠物显示尺寸**不再放大到窗口：`petScale = clamp(0.8, 0.9 × workArea.height / 1040, 1.0)`
  - 1080p 工作区（≈1040）→ 0.9 → 216px
  - 1440p（≈1400）→ 1.0（上限）→ 240px
  - 4K 同样封顶 1.0 → 240px
- **透明窗口尺寸** = `round(petSize × 1.6)`；四周透明边距 `padding = (windowSize - petSize) / 2`
  - 1080p → 216 × 1.6 ≈ 346px 窗口，单侧 65px 透明边距
- 宠物图片在窗口内居中，占窗口的 `1 / 1.6 = 62.5%`；四周透明区域仍可穿透。
- 可见包络取自每段动画的 union alpha bbox（约 `{left:24, top:20, right:221, bottom:233}`）；定位、钳制、菜单/气泡锚点均以「窗口原点 + padding + 包络 × petScale」为准，而非窗口矩形。

### 5.3 默认位置

- 主显示器工作区右下角，可见包络右下角内缩 8px：
  ```ts
  win.x = workArea.x + workArea.width - round(envelope.right × scale) - 8;
  win.y = workArea.y + workArea.height - round(envelope.bottom × scale) - 8;
  ```

### 5.4 持久化与跨屏

- `~/.quin/v2/desktop-pet.json`：
  ```json
  {
    "introCompleted": false,
    "bounds": { "displayId": 12345, "x": 1600, "y": 700, "width": 288, "height": 288 }
  }
  ```
- 启动时按 `displayId` 找显示器；找不到用主屏并重新计算默认位置。
- 拖拽落点显示器与当前不同 → 按落点工作区重算 scale 与窗口尺寸。
- `screen.on("display-removed" | "display-metrics-changed")` → 重新钳制并保持可见包络在工作区内。

### 5.5 位置钳制

```ts
// 以可见包络为准
envelope.x = win.x + round(envelope.left × scale)
envelope.y = win.y + round(envelope.top × scale)
// 保证 envelope 完全落在 workArea 内
win.x = clamp(win.x, workArea.x - envelope.left × scale,
              workArea.x + workArea.width - envelope.right × scale)
win.y = clamp(win.y, workArea.y - envelope.top × scale,
              workArea.y + workArea.height - envelope.bottom × scale)
```

## 6. 动画资源与热区

### 6.1 资源清单

| 资源 | 用途 | 帧数 | 时长 |
| --- | --- | --- | --- |
| gift-intro.webp | 首次启动开箱登场 | 262 | ≈10875ms（最短播放硬下限） |
| idle-intro.webp | 登场 → 待机过渡 | 9 | ≈375ms |
| idle-standing.webp | 站立待机（循环） | 48 | 循环 |
| idle-walking.webp | 走动 | 48 | 播放 10s |
| sleep-start / loop / end | 入睡 / 循环 / 醒来 | 138 / 40 / 86 | 5750 / 1667 / 3583ms |
| task-start / loop / end | 任务开始 / 循环 / 收尾 | 120 / 78 / 43 | 5000 / 3250 / 1792ms |
| task-loading-sprite.webp | 气泡内转圈 | 15（16×240 steps） | 1s 循环 |
| celebrate.webp | 任务完成礼花（橙色小囊 + 礼花粒子） | 96 | 4s，单次 |

### 6.2 动画切换

- 每段动画一个绝对定位 `<img>` 叠放，`body[data-mode]` + opacity 切换。
- 切换前必须 `imageReady(src)`：设置 `src` → `load`/`error` → `decode()`。
- 所有异步回调校验 `generation`（自增计数）；过期回调直接丢弃。
- 失败：`assetError()` → 主进程本次会话停用。

### 6.3 热区 JSON

- 生成脚本读取每个 webp 的每一帧，取 alpha 通道 bbox，内缩 2px 防止边缘误触。
- 输出：
  ```json
  { "animation": "idle-standing", "frames": [[24,22,219,231], ...] }
  ```
- 下标 = `floor(playedMs × 24 / 1000)`；循环动画取模，非循环取 `min(frames.length - 1, index)`。
- `gift-intro` 同样按 240×240 源坐标；不再使用规格中的 129px 画布偏移。
- **celebrate 例外**：它是「橙色小囊本体 + 左上角礼花粒子」的完整动画。逐帧 alpha bbox 会被礼花撑大到 `(16,11)–(213,233)`，粒子间隙会吞掉透明区点击。因此：
  - 逐帧取**最大连通域**（身体）的 bbox，排除礼花粒子，生成 `celebrate.json`（96 帧）；
  - 实测身体包络在 `x 38–211, y 33–219` 内随弹跳变化，命中矩形随之逐帧更新；
  - 礼花粒子区域保持穿透；
  - 仍然参与命中，不会出现「庆祝期间点不到宠物」。
- **垂直对齐校准**：celebrate 身体底部在源像素 219，而 idle/task 系列底部在 233，直接切换会向上跳约 14px。渲染层为 celebrate 层加 `translateY(14px)`（随 scale 缩放），使可见包络底部与其他动画一致。
- 加载失败回退默认矩形 `[24, 20, 224, 236]`。

### 6.4 穿透轮询

- 渲染层在帧边界通过 `hitTestFrame(animation, frameIndex)` 上报（≈24 次/秒）。
- 渲染层图片固定占窗口 62.5% 并居中；热区换算必须先减去 padding，再除以 petScale。
- 主进程每 50ms：
  1. 若拖拽中 → `setIgnoreMouseEvents(false)`。
  2. 取 `screen.getCursorScreenPoint()`；不在窗口矩形内 → 直接穿透。
  3. 换算源像素：`(cursor - winOrigin - padding) / petScale`（图片在窗口内居中，四周有透明边距）。
  4. 命中当前帧矩形 → `setIgnoreMouseEvents(false)`；否则 `setIgnoreMouseEvents(true, { forward: true })`。
- 500ms 未收到帧上报 → 使用默认矩形。
- 仅在「穿透状态发生变化」时调用 `setIgnoreMouseEvents`，避免高频系统调用。

## 7. 渲染层状态机

```ts
type BaseMode = "loading" | "intro" | "idle";
type IdlePhase = "standing" | "loading-walk" | "walking" | "transition" | "paused";
type TaskPhase = "idle" | "start" | "loop" | "end";
type SleepPhase = "awake" | "start" | "loop" | "end";
```

### 7.1 优先级

`intro > task > sleep > walk > idle`

主进程只向渲染层推送事实：`taskRunningCount`、`taskCompletionToken`（每次检测到完成边沿自增）、`sleepRequested`。渲染层据此推进 `taskPhase` / `sleepPhase`；`introStarted` / `walkStarted` / `walkEnded` 用于主进程在渲染层计时异常时兜底。

### 7.2 规则

计时器位于渲染层；「用户交互」指宠物窗口内收到的指针/点击/拖拽事件（Electron 主进程无法监听桌面全局输入，不扩大语义）。

1. **首次启动**：无 `introCompleted` → `gift-intro`（最短 10875ms）→ `idle-intro` → `idle`；结束后 `completeIntro(gen)` 并写标记。reduced-motion 直接跳过并立即 `completeIntro(gen, true)`。
2. **走动**：待机 10 分钟无操作 → `idle-walking` 播放 10s → `standing`；窗口位置不变。任意用户交互立即取消。
3. **睡眠**：无操作 60 分钟 → `sleep-start` → `sleep-loop` 循环；唤醒请求在 loop 中挂起，播完当前循环后 `sleep-end` → `idle`。唤醒请求来自单击、拖拽或右键。
4. **任务**：`enterTaskSequence` → `task-start`(5s) → `task-loop` 循环 → 结束 → `task-end`(1.792s) → `idle`。多任务并行时 `task-end` 结束后立即重新 `start`；结束后补满一个完整 loop 再收尾。
5. **互斥**：每次状态切换先取消全部定时器并 `generation++`。
6. **reduced-motion**：所有动图替换为 canvas 首帧；`task-loop` 使用对应静态图；转圈放宽到 2s。
7. **挂起/恢复**：主进程 `powerMonitor.on("suspend")` 中断 intro/walk；`resume` 重置为 `idle`（窗口未销毁时）。
8. **礼花**：任务完成时叠加 `celebrate.webp` 播放一次；2s 内多个完成合并为一次。

## 8. 交互

### 8.1 拖拽

- `pointerdown` 记录光标与窗口比例锚点 `anchorX/anchorY`。
- `pointermove` 用 `requestAnimationFrame` 节流，经 `drag("move", { screenX, screenY })` 交给主进程 `setPosition`。
- 累计位移 > 6px 判定为真拖拽 → `dragging:true` → 渲染层 `transform: scale(0.7)`，`transform-origin: center 55%`。
- 松开 → `dragging:false`，主进程按落点显示器钳制并持久化。
- 拖拽期间强制关闭穿透。

### 8.2 单击与右键

- 单击（未达拖拽阈值）：抚摸，重置睡眠/走动计时，打断睡眠。
- 右键（`contextmenu`）：`openMenu()` → 菜单窗口。
- 主窗口失焦不自动关闭（菜单除外）。

### 8.3 右键菜单

- 独立窗口 324×169；内容卡片 300px 宽，`rounded-16px`，白底，`box-shadow: 0 2px 12px rgba(0,0,0,.16)`，12px 内边距留阴影。
- 菜单项高 36，`rounded-8`，hover `#f5f5f5`，14px `#202124`。
- 位置：宠物可见区域右侧 → 左侧 → 贴右；垂直与宠物中心对齐；整体钳制在工作区。
- 行为：`blur` 即关闭；Esc 关闭；点击菜单外关闭。
- 条目：
  1. 打开 Quin Work 窗口
  2. 分隔线 1px `rgba(240,240,240,1)`
  3. 隐藏宠物直到下次重启（会话级，不写偏好）
  4. 停用宠物（写偏好）
- 任何关闭路径（Esc / blur / 点外 / 执行条目后）先发 `menuAction("dismiss")` 再销毁窗口。

### 8.4 菜单样式例外

菜单与气泡是独立原生感的浮层，按设计稿使用固定浅色样式（非主题变量），与主应用主题解耦；设置页开关仍严格使用 UI 组件体系。

## 9. 任务气泡

### 9.1 窗口

- 最大 `388×736`（内容 720 + 每侧 8px 阴影槽）。
- 卡片 `rounded-16px`，`box-shadow: 0 2px 12px #00000029`。
- 渲染层 `ResizeObserver` → `taskPopupResize(width + 16, height + 16)`。
- 主进程校验宽 64~388、高 48~736；分辨率受限时保留自然尺寸，换大屏后还原。
- 定位：宠物可见区域右侧 8px；放不下换左侧；垂直对齐宠物身体中心并钳制。
- 显示策略：任一主窗口可见（`isVisible() && !isMinimized()`）或菜单打开 → `hide()`；否则 `showInactive()`。
- 内容硬约束（主进程二次校验）：`threadId ≤128`、`title ≤200`、`status ∈ running|completed|error|attention`。

### 9.2 三种形态

1. **单任务**：340px 单行卡片，左侧 16×16 状态图标 + 标题（超长省略）+ 关闭按钮。
   - running：15 帧 steps 转圈精灵图。
   - attention：红底数字角标（>99 → `99+`，圆角 8px，10px 白字）。
   - completed：成功图标。
   - error：警告图标。
2. **多任务折叠**：每 5s 轮播；右上角折叠按钮展开。
3. **多任务展开**：标题「任务执行」+ 收起 / 打开主窗口 / 关闭三个图标按钮；列表最大高 118px、4px 细滚动条；每行 24px 圆角、行距 2px。

### 9.3 交互回流

- 关闭 → `taskPopupDismiss` + 记录该 `threadId` 的 dismiss 时间戳；该任务发生任意状态变化（running → completed/error/attention 等）或出现新的 `threadId` 时清除记录，气泡才再次出现。
- 打开主窗口 → `taskPopupOpenMain` → 主进程恢复/聚焦主窗口。
- Esc 关闭。
- 交互卡提交 → `taskPopupAction({ threadId, interactionId, kind, answer })`。
- 结果回执 `onTaskPopupActionResult` → 气泡更新为成功 / 已处理 / 失败并显示提示文案。

### 9.4 多窗口任务合并

- 合并键为 `threadId`；同一任务被多个主窗口上报时，以最近一次上报为准，并记录该窗口的 `webContents.id`。
- `taskPopupAction` 按记录路由回上报窗口；该窗口已销毁时回执 `failed`。
- 主进程对任务列表按状态排序：`attention > error > running > completed`，同状态按最近更新倒序。

### 9.5 完整交互卡

- **permission**：标题、摘要、选项按钮（allowOnce / allowAlways / deny / custom）、可选反馈输入、提交。
- **userInput**：问题列表（单选/多选）、自由文本、提交。
- `PetInteraction` 形状（主窗口桥投影，主进程二次校验）：
  ```ts
  type PetInteraction =
    | {
        kind: "permission";
        interactionId: string;
        summary: string;
        freeText: boolean;
        options: Array<{ optionId: string; label: string; variant: "allow" | "deny" | "neutral" }>;
      }
    | {
        kind: "userInput";
        interactionId: string;
        prompt: string;
        freeText: boolean;
        questions: Array<{ question: string; header: string; multiSelect: boolean;
                           options: Array<{ value: string; label: string; description?: string }> }>;
      };
  ```
- 数据流：
  1. 主窗口桥发现 attention 任务 → 按需订阅会话 snapshot。
  2. 将 `pendingInteractions` 投影为 `PetInteraction`（只保留气泡可渲染字段）随 `syncTasks` 上报。
  3. 气泡提交 → 主进程转发 `desktop-pet:task-action` 给上报该任务的主窗口。
  4. 主窗口桥用 `acquireWorkspaceConnection` 的 transport 发送 `resolveInteraction`。
  5. ACK / 失败 → `desktop-pet:task-action-result` → 主进程 → 气泡。
- 若按需订阅失败（无连接、远端断连）→ 该任务不携带 interaction，气泡显示「打开主窗口处理」。

## 10. IPC 契约

### 10.1 宠物窗口 preload（`window.desktopPet`）

主 → 渲染：

- `onState(cb)`：`DesktopPetState`（generation、baseMode、任务是否存在、reducedMotion 等）
- `onTaskPopupState(cb)`：`DesktopPetTaskPopupState`
- `onTaskPopupActionResult(cb)`：`{ requestId, status: "success" | "handled" | "failed", message? }`（气泡窗口使用）

渲染 → 主（send）：

- `completeIntro(gen, skipped)`
- `introStarted(gen)`
- `walkStarted(gen)`
- `walkEnded(gen)`
- `hitTestFrame(animation, frameIndex)`
- `drag(phase, point?)`：`"start" | "move" | "end"`；`point` 为屏幕坐标，仅 `move` 使用
- `openMenu()`
- `menuAction("open" | "hide" | "disable" | "dismiss")`
- `taskPopupResize(w, h)`
- `taskPopupDismiss()`
- `taskPopupOpenMain()`
- `taskPopupAction(action)`
- `assetError()`

渲染 → 主（invoke，返回布尔）：

- `sleepPhase(gen, "start" | "loop" | "end")`
- `sleepEnded(gen)`

### 10.2 主窗口 bridge

主 → 主窗口渲染层：

- `onTaskAction(cb)`：`{ threadId, interactionId, kind, answer, requestId }`

主窗口渲染层 → 主：

- `sendTaskSnapshot({ tasks })`（节流 250ms）
- `sendTaskActionResult({ requestId, status: "success" | "handled" | "failed", message? })`
  - 主进程收到后转为 `onTaskPopupActionResult` 推给气泡窗口

### 10.3 设置页

- `getDesktopPetState()` → `{ supported: boolean, enabled: boolean, sessionDisabled: boolean }`
- 开关变更复用现有设置更新通道，写入 `AppSettings.desktopPetEnabled`。

### 10.4 校验规则

- 宠物窗口回调：`event.sender === currentPetWindow.webContents` 且 `generation` 匹配。
- 菜单窗口回调：`event.sender === menuWindow.webContents`。
- 气泡窗口回调：`event.sender === taskPopupWindow.webContents`。
- 主窗口 bridge 回调：`event.sender` 必须是某个主应用窗口的 webContents。
- 所有入参经 schema 校验；超长字段直接拒绝并记录 warn。

## 11. 持久化与设置

### 11.1 AppSettings

- 新增 `desktopPetEnabled?: boolean`（缺省 `true`）。
- 扩展 `validationAppSettings` 的 schema。
- 主进程订阅设置变更：关闭 → 销毁三窗口；打开 → 创建宠物窗口（按 intro 标记决定是否登场）。

### 11.2 desktop-pet.json

- 路径：`~/.quin/v2/desktop-pet.json`
- 字段：`introCompleted`、`bounds`
- 原子写（临时文件 + rename），解析失败回退默认值。

### 11.3 设置页

- 左栏新增「桌面宠物」分区（basics 组）。
- 右侧卡片：标题「桌面宠物」+ 说明 + `Switch`「显示桌面宠物」。
- 全部使用 `@quin/ui` 组件与主题变量，不硬编码颜色。
- 运行时能力失败时显示「本次会话不可用」，开关置灰。

## 12. 错误处理与降级

| 场景 | 处理 |
| --- | --- |
| 素材加载失败 | `assetError()` → 本次会话停用 + 广播 |
| 渲染进程崩溃 | `render-process-gone` → 本次会话停用 + 广播 |
| 页面加载失败 | `did-fail-load` → 本次会话停用 + 广播 |
| 窗口被意外关闭 | `closed` 且非主动销毁 → 本次会话停用 |
| 主窗口全部关闭 | 任务桥解除上报；宠物保留，任务气泡隐藏 |
| 设置读取失败 | 按默认开启处理，但记录 warn |
| 热区 JSON 缺失 | 回退默认矩形，不降级 |
| 气泡交互订阅失败 | 该任务降级为「打开主窗口处理」 |

- 本次会话停用不写 `desktopPetEnabled`，仅置内存标记 `sessionDisabled`。
- 广播通道：主窗口 `desktop-pet-state-change` → 设置页刷新状态。

## 13. 测试策略

### 13.1 单元测试（node:test / vitest 按包内惯例）

- `desktopPetGeometry`：缩放边界、包络贴边、跨屏重算、钳制。
- `desktopPetHitTest`：帧索引取模/封顶、光标换算、状态切换去抖、celebrate 逐帧身体热区与礼花区域穿透。
- `desktopPetTaskBridge`：多窗口合并、字段截断/拒绝、dismiss 时间戳、礼花合并。
- `desktopPetStore`：解析失败回退、原子写。
- 渲染状态机：假时钟验证优先级、generation 互斥、补满 loop、reduced-motion。

### 13.2 IPC 契约测试

- 错误 sender 拒绝。
- generation 不匹配拒绝。
- 超长 `threadId/title` 拒绝。
- 非法 status 拒绝。

### 13.3 手动验收

- 透明区域点击穿透到桌面/其他窗口；身体可拖拽、可右键。
- 空闲 10 分钟走动、60 分钟入睡；任意交互立即唤醒。
- 任务运行时宠物进入工作动画；气泡浮现在侧面且不抢焦点。
- 主窗口打开时气泡自动隐藏。
- 重启后回到上次位置；拔插显示器后仍在可见区。
- 右键菜单四项行为正确；「隐藏直到重启」不写偏好。
- 三种气泡形态与完整交互卡。
- 三平台冒烟。

### 13.4 视觉验证

- 截图：standing / walking / sleep / task / intro / 礼花 / 气泡三形态。

## 14. 实施阶段

1. **基础层**：shared 类型与通道、AppSettings 开关、desktop-pet.json、设置分区与开关 UI。
2. **窗口层**：宠物窗口创建、缩放/定位/钳制、多页入口、透明重绘、三平台能力探测。
3. **动画层**：状态机、动画叠放与 imageReady、reduced-motion、热区上报。
4. **交互层**：50ms 热区轮询与穿透、拖拽、单击抚摸、右键菜单窗口。
5. **任务层**：主窗口任务桥、主进程任务合并、气泡窗口三种形态、礼花。
6. **交互卡**：permission/userInput 投影、resolve 链路、action-result 回执。
7. **健壮性**：崩溃/加载失败/显示器变化/挂起恢复、单测与手动验收。

## 15. 验收标准

- [ ] 三平台可启动宠物，透明区域点击穿透，宠物身体可拖拽、右键菜单可用。
- [ ] 首次启动播放 gift-intro，结束后转 idle；reduced-motion 下跳开箱。
- [ ] 空闲 10 分钟走动、60 分钟入睡，任意交互立即唤醒。
- [ ] 任务运行时进入 task 动画；多任务并行正确衔接与收尾。
- [ ] 任务完成播放礼花。
- [ ] 气泡三种形态正确；不抢焦点；主窗口打开时自动隐藏。
- [ ] 完整交互卡可完成授权/提问，结果回执正确。
- [ ] 重启恢复位置；显示器拔插后仍在可见区。
- [ ] 设置左栏出现「桌面宠物」，右侧开关可启停。
- [ ] 素材/渲染失败时本次会话停用且不覆盖偏好。

## 16. 风险与待验证项

1. **Linux 透明与穿透**：Wayland 下 `setIgnoreMouseEvents(forward:true)` 可能不转发鼠标事件；需运行时能力探测并退化为整窗可点。
2. **macOS 全屏空间**：`setVisibleOnAllWorkspaces` 在部分全屏应用上可能遮挡；需手动验证。
3. **主窗口全关时的任务桥**：若关闭到托盘已关闭且主窗口被销毁，宠物无法获得任务数据；此时只保留宠物动画与菜单，气泡隐藏。
4. **attention 会话按需订阅**：临时 transport 的建立/释放可能影响 host 负载；需限制同时订阅数量（建议 ≤8）。
5. **240 素材放大**：4K 下 1.8× 放大可能轻微模糊；可接受，必要时后续重制更高分辨率素材。
6. **Electron 41 的 `setIgnoreMouseEvents` 在 Windows 上的 hover 转发**：需确认 `forward:true` 行为与旧版本一致。
7. **菜单 blur 与点击竞争**：点击菜单项会先触发窗口 blur；需用「点击中」标志延迟到 click 处理完再关闭，避免条目点击丢失。
8. **celebrate 与其他动画的视觉包络差异**：热区已用逐帧身体连通域解决；仍需通过 `translateY` 补偿约 14px 的视觉基线差，验收时确切换不跳。若补偿后仍明显，改为独立礼花层 + 保持底层 idle 不切换。
9. **共享 transport 的生命周期**：主窗口桥按需获取 workspace 连接的 lease 必须在 `resolveInteraction` 完成后释放，避免连接泄漏。
10. **设置变更传播**：现有 `settingService` 的变更监听方式需在实施时确认；若没有现成订阅，则在设置更新 IPC 处统一广播 `desktop-pet-state-change`。
