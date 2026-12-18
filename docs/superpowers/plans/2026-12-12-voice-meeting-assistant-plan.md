# 语音输入 + 会议助手 统一方案（待审核，未开工）

> 目标：把「语音输入」与「会议助手」做成**同一套音频与推理底座**，Quin Work 桌面端（Windows / macOS / Linux）都支持；
> 会议检测只做**提示**，**绝不自动录音**。
> 参考实现：本机 `C:\Users\Aut-Design\Desktop\huiyi-main`（会译，.NET/Avalonia 开源版），其引擎与检测思路可直接借鉴，
> 但代码不能复用（技术栈不同），需在 Electron/TypeScript 中重建。
> 本文只出方案，**不包含代码改动**；审核通过后按阶段执行。

---

## 一、参考实现（huiyi-main）的事实核对

| 维度 | huiyi 的做法 | 对 Quin 的可复用性 |
|---|---|---|
| 引擎 | **sherpa-onnx**（.NET 绑定 `org.k2fsa.sherpa.onnx`）+ **SenseVoice** 模型（`sherpa-onnx-sense-voice-zh-en-ja-ko-yue-*`），并用 **Silero VAD** 分段；另支持 `sherpa-onnx-whisper-base/small` 模型 | 高：sherpa-onnx 有 Node/JS 绑定与 WASM，三端可用；SenseVoice 中文识别优于 whisper base，且天然支持中英日韩粤 |
| 录音 | Windows `NAudio`（WASAPI）；macOS 原生 CoreAudio（`HuiYi.Platform.Mac/Audio/MacCapture.cs`）；Android `AudioRecord` | 思路可用：Windows 用 WASAPI（麦克风 + 系统回放 loopback），macOS 用 CoreAudio，Linux 用 PipeWire/PulseAudio |
| 会议检测（Win） | 读注册表 `HKCU\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone`（含 `NonPackaged`），`LastUsedTimeStop = 0` 即「正在使用麦克风」；内置会议应用白名单：Zoom / Teams / 腾讯会议（`wemeetapp.exe`）/ 飞书 / Lark / 钉钉 / Webex / Slack / Discord / Skype / 微信 | 直接可用，无需原生模块 |
| 会议检测（mac） | `HuiYi.Platform.Mac/Meetings/MacMicUsers.cs`（CoreAudio 设备占用） | 需在 Node 侧实现（native 模块或 `system_profiler`/CoreAudio API 封装） |
| UI | Avalonia XAML：主窗口（左侧导航 + 会议/记录）、`NotesWindow`（纪要）、`SettingsWindow`（设置） | 只能参考信息架构与流程，视觉按 Quin 重做 |
| 模型/运行库 | 随其发布渠道分发（sherpa-onnx 运行库与模型） | **Quin 不随包**：运行库与模型都改为运行时按需下载 |

---

## 二、总体架构（Electron 三层）

```
┌──────────────────────── renderer（packages/ui）────────────────────────┐
│ 语音输入按钮（composer）  │  会议助手页（左侧导航入口 → 右侧主区域）      │
│ 录音/状态/错误            │  会议列表 · 实时字幕 · 纪要 · 待办 · 导出       │
└───────────────▲──────────────────────────────────────▲───────────────┘
                │ IPC（类型化通道）                     │
┌───────────────┴──────────────── main / utility ──────┴───────────────┐
│ AudioCapture（WASAPI / CoreAudio / PipeWire）：麦克风 + 系统回放         │
│ VAD（Silero）→ 分段                                                   │
│ ASR（sherpa-onnx：SenseVoice 默认，可选 whisper-small）                 │
│ MeetingDetector：系统麦克风占用检测（只读）→ 轻量提示（绝不自动录）       │
│ EngineManager：运行库与模型的下载/校验/解压/版本/删除（不随安装包）       │
│ MeetingStore：会议、片段、说话人、纪要、待办的本地持久化                  │
└───────────────────────────────────────────────────────────────────────┘
```

- **语音输入**：短语音 → 麦克风采集 16 kHz 单声道 PCM → VAD → ASR → 文字写入当前输入框。
- **会议助手**：麦克风流（可选叠加系统回放流做「只记会议声音」）→ 连续 VAD 分段 → ASR → 增量字幕与转写文本 → 纪要/待办生成（复用当前模型与 Provider，不额外引入云端服务）。
- 两者**共用同一个 EngineManager 与 ASR 会话**，避免重复下载与两套状态机。

> 说明：CLI（`apps/quin-cli`）里的语音转写目前走 Provider（`/audio/transcriptions`）。本方案的本地引擎在 **main/utility** 中运行；
> CLI 若也要本地转写，通过同一 EngineManager 的进程内端口调用（或把本地引擎实现下沉到共享 Node 包），不重复实现。

---

## 三、引擎与模型：运行时不随包（沿用已拍板口径）

| 资产 | 分发方式 | 默认 |
|---|---|---|
| sherpa-onnx 运行库（win-x64 / mac-arm64 / mac-x64 / linux-x64） | **运行时下载**，托管到本仓库 GitHub Release（或现有 `QUIN_DIST_BASE_URL` 下载根），带 sha256 清单 | 首次点「下载并启用」才下 |
| SenseVoice 模型（int8，≈230 MB） | 运行时下载：Hugging Face 官方优先，失败重试后走 `hf-mirror.com` | 推荐默认 |
| Whisper-small（ggml/onnx，≈470 MB） | 同上，可选 | 备用（多语言场景） |
| Silero VAD（≈2 MB） | 随运行库包一起下载 | 必需 |

- 全部落到 `<数据目录>/voice-engine/`，设置页可查看体积、版本、来源（官方/镜像）、删除。
- 安装包体积不变；下载失败可重试与切换镜像；已下载后完全离线可用。
- **开放问题 D1**：sherpa-onnx 的 Node 绑定是 npm 包（含原生库，随包会显著增大 Electron 安装包）。因此必须使用「运行时下载原生库 + 动态加载」的方式，或改用其 WASM 构建（体积小但速度较慢）。建议：Node 绑定 + 运行时下载，WASM 作为 Linux/受限环境兜底。**需要你确认是否接受「首次使用需下载约 200–300 MB」**。

---

## 四、会议检测与「绝不自动录」

### 检测（只读系统状态，不采集音频）

| 平台 | 方式 | 判定 |
|---|---|---|
| Windows | 注册表 `ConsentStore\microphone`（含 `NonPackaged`），读取已知会议应用的 `LastUsedTimeStop` | `= 0` 且存在 `LastUsedTimeStart` → 应用正在用麦克风 |
| macOS | CoreAudio 设备占用（参考 huiyi `MacMicUsers.cs`）：查询输入设备是否被其它进程打开；辅以已知会议应用进程名 | 设备在使用且属白名单应用 |
| Linux | PipeWire/PulseAudio：`pactl list source-outputs`（或 PipeWire 等价 API），取 `application.name` | 已知会议应用正在录制 |

已知会议应用白名单（沿用 huiyi，可配置）：Zoom、Teams（含 Packaged）、腾讯会议、飞书、Lark、钉钉、Webex、Slack、Discord、Skype、微信。

### 提示（唯一入口，绝不自动录）

- 触发：检测到上述应用在用麦克风，且**本应用当前没有在录制**。
- 形式：**轻量提示**（系统托盘/应用内非模态 toast），一条即可，不重复轰炸：`检测到「腾讯会议」正在使用麦克风，要开始记录会议吗？ [开始记录] [忽略]`。
- 用户点「开始记录」才创建会议并开始采集；点「忽略」本次会话不再提示；设置里可整体关闭提示。
- 绝不：自动开始录音、后台偷偷采集、录制失败时静默续录。
- 会议结束判定：白名单应用全部释放麦克风后，若本应用仍在录制，提示「检测到会议已结束，是否停止并保存？」（同样只提示，不自动停）。

---

## 五、会议助手 UI（参考 huiyi，按 Quin 重做）

### 入口与页面

- **左侧导航**：「新建任务」下方新增「会议助手」。点击后右侧主区域切换到会议页（沿用 Quin 的 WorkspaceShell 布局与主题 token，不新增顶栏骨架）。
- 会议页信息架构（对齐 huiyi 的主窗口/纪要窗口，但收敛为 Quin 的单页 + 详情）：

| 区域 | 内容 | Quin 适配 |
|---|---|---|
| 左列表 | 进行中会议、历史会议（标题/时间/时长/来源应用） | 使用现有列表与分组组件，支持搜索与时间分组 |
| 主区域 | 实时字幕（时间、说话人、原文/译文切换）、转写全文、自动滚动、跳转定位 | 等宽时间轴 + 卡片化字幕；深浅色与 Quin 主题一致 |
| 右侧面板 | 纪要（模板：项目周会/访谈/1:1）、待办、章节时间线 | 复用右侧 Side Pane（与 Git/预览同一套 tab 机制） |
| 顶部操作 | 开始/暂停/停止、说话人分离开关、语言、导出（Markdown/Word/PDF） | 专业化的紧凑工具条，不挤占顶栏 |
| 空态 | 「未在录制」+ 最近会议 | 与起始页视觉语言一致 |

- **视觉与交互调整**（专业 UI）：
  - 排版层级：字幕正文 15/1.7，时间与说话人 12px 次级色；录制中状态用品牌色细边框 + 呼吸点，不用大面积色块。
  - 时间轴左侧留 56px 时间标尺；说话人用稳定色点（按名称哈希，与插件字母色块同一色板）。
  - 所有交互状态（未部署引擎/下载中/录制中/已结束）都有明确文案与可执行动作，不出现「按钮无反应」。
  - 主题：仅使用现有 token（`bg-surface`/`text-foreground`/`border`），禁止新增硬编码颜色。

### 设置页（设置 › 会议助手）

- 引擎与模型：状态、下载/删除、模型选择（SenseVoice 默认 / Whisper-small）、下载源（官方/镜像）显示、体积。
- 录制：默认麦克风（复用现有设备枚举，含系统默认）、是否同时采集系统声音（loopback）、声道与采样率（只读 16 kHz）。
- 会议检测：开启/关闭提示、白名单应用勾选（默认全部）、提示冷却时间。
- 存储：数据目录、音频保留策略（默认**不保留音频**）、历史保留天数。
- 隐私说明：本机处理、音频不出本机、检测只读系统状态、绝不自动录。

---

## 六、数据与隐私

- 会议、字幕片段、纪要、待办存本地（SQLite，新表或现有 tasks-index 旁新增库；含 FTS 搜索）。
- 音频：默认**不落盘**；用户显式开启「保留音频」才写入数据目录，可一键清除。
- 检测只读系统麦克风占用状态，不读取会议内容。
- 导出为 Markdown / Word（复用 `DocumentFormat` 思路，Quin 侧用现有导出能力）/ PDF。

---

## 七、平台能力矩阵

| 能力 | Windows | macOS | Linux |
|---|---|---|---|
| 麦克风采集 | WASAPI | CoreAudio | PipeWire / PulseAudio |
| 系统回放采集（loopback） | WASAPI loopback（原生支持） | CoreAudio 屏幕/系统音频捕获（需系统权限，14.2+） | PulseAudio monitor source |
| 会议占用检测 | 注册表 ConsentStore（稳定） | CoreAudio 设备占用 | `pactl` / PipeWire |
| 开机启动/托盘提示 | 已有桌面能力 | 已有 | 已有 |
| 引擎下载 | win-x64 | mac-arm64 / mac-x64 | linux-x64（可选 arm64） |

---

## 八、分阶段交付与工作量（估算）

| 阶段 | 内容 | 工作量 | 验收 |
|---|---|---|---|
| **P0 引擎底座** | EngineManager（运行库+模型下载、镜像回退、sha256、动态加载、删除）；语音输入改用本地 ASR（优先本地，失败回退 Provider） | 4–6 人日 | 断网状态下已下载后可用；下载失败可重试/切镜像；语音输入不出本机 |
| **P1 会议记录骨架** | 采集（麦克风，可选 loopback）、VAD 分段、实时字幕、会议列表与详情、持久化 | 5–7 人日 | 可以完整录一场会议并在重启后回看；暂停/停止语义正确 |
| **P2 检测与提示** | 三端会议占用检测 + 轻量提示 + 结束提示；白名单与冷却；绝不自动录 | 3–5 人日 | 打开腾讯会议/Zoom 占用麦克风时出现提示；未点击则全程不采集 |
| **P3 纪要与待办** | 纪要模板、章节时间线、待办提取、导出 Markdown/Word/PDF | 4–6 人日 | 纪要与时间线可追溯到原文；导出格式正确 |
| **P4 设置页与跨平台加固** | 会议助手设置页（全部配置项）、Linux/macOS 真机回归、权限引导 | 3–4 人日 | 三端功能一致；权限拒绝时提示明确 |

合计约 **19–28 人日**（不含企业级功能，如多人协作、云端同步）。

---

## 九、风险与待决问题

1. **D1 运行库分发**：sherpa-onnx 的 Node 原生库若随包会显著增大安装包；拟「运行时下载 + 动态加载」，需你确认接受首次 ~200–300 MB 下载（可断点/镜像）。
2. **模型与许可**：SenseVoice 与 sherpa-onnx 均为开源（Apache-2.0/其它），需在第三方声明中登记；模型下载需注明来源。
3. **macOS 系统音频采集**需额外系统权限与签名声明（Screen Recording / Audio Capture）；无权限时降级为仅麦克风。
4. **Linux 会议检测**依赖 `pactl`/PipeWire，不同发行版行为有差异，需真机回归。
5. **说话人分离**（sherpa-onnx speaker diarization）首版可选，会增加 CPU 与复杂度；建议 P3 后再评估。
6. **与现有 Provider 转写的关系**：本地优先、失败回退 Provider（已拍板）；设置页需展示回退原因，避免「静默降级」。

---

## 十、已拍板决策（2026-12-12）

1. **首次下载约 200–300 MB 接受**（sherpa-onnx 运行库 + SenseVoice + VAD），采用运行时下载、不随安装包。
2. **首版同时采集系统回放与麦克风**；采用下方「双流分轨」设计，而不是简单混音。
3. **首版会议页包含「纪要自动生成 + 待办」**，与录制、字幕、导出同批交付。

---

## 十一、双流采集设计（针对「回放 + 麦克风」的建议方案）

### 结论先说

**默认双流分轨，不做样本级混音**：麦克风一路（本机说话人）、系统回放一路（远端参会人），各自 VAD + ASR，再按时间轴合并成一条会议记录，并给每段打上 `local / remote` 来源与说话人。混音只在导出「单轨音频」时使用。

理由：
- 混音会把远端声音再被扬声器播回麦克风，形成**重复文本**（尤其没戴耳机时），分轨可以从源头避免。
- 分轨天然区分「我方 / 对方」，字幕与纪要约要的正是这个信息；后期也能单独重转写某一路。
- 任一路故障（权限、设备）时可降级为单路，记录仍然完整可读。

### 采样与对齐

- 两路统一 **16 kHz / 单声道 / 16-bit PCM**，以同一个单调时钟打帧时间戳（20 ms 一帧）。
- WASAPI loopback 有固定回环延迟（约 20–50 ms），CoreAudio tap / PipeWire monitor 也各有延迟：**不做样本级对齐**，用 VAD 段的起点时间做段级对齐；导出单轨时按各自延迟补偿后混音。
- 字幕合并规则：两路段若有时间重叠，按「远端在上、本地在下」两行显示；若同一时刻两路文本相似度超过阈值（例如 0.85），判定为外放回声，合并为一条并在设置页提示「建议佩戴耳机」。

### 平台实现与权限

| 平台 | 麦克风 | 系统回放 | 权限与降级 |
|---|---|---|---|
| Windows | WASAPI capture | WASAPI loopback（`AUDCLNT_STREAMFLAGS_LOOPBACK`） | 无额外授权；loopback 不可用时仅麦克风 |
| macOS | CoreAudio input | CoreAudio process tap（14.2+，`AudioHardwareCreateProcessTap`）或 SCStream 音频 | 需「屏幕与系统音频录制」TCC 授权 + 签名声明；拒绝时仅麦克风并在 UI 明示 |
| Linux | PipeWire/PulseAudio source | monitor source（`pactl` 列 monitor） | Wayland 下可能需 portal；无 monitor 时仅麦克风 |

### 录音设备与状态

- 设置页可选「只记麦克风 / 双流（推荐）」，默认双流；两路都有电平指示，任一路中断会显示「系统声音未采集」而不是静默。
- 会议进行中可单独开关系统回放采集（例如中途切到耳机）。

---

## 十二、纪要自动生成 + 待办（首版包含）

- **模板**：项目周会 / 访谈 / 1:1 / 自由记录；输出结构固定为「会议信息 → 议题时间线 → 关键结论 → 待办（负责人/截止）→ 风险」。
- **生成时机**：录制结束后自动生成一版，用户可「重新生成」；会议较长时按章节增量生成，避免一次超长上下文。
- **模型**：使用**当前会话所选主模型**（用户已配置的 Provider），不引入任何官方服务；无可用模型时保留转写并显示「配置模型后可生成纪要」。
- **待办**：从纪要中结构化提取为任务项，可一键加入当前项目的任务列表（复用现有 Todo/任务能力），保留回原文定位的锚点。
- **可追溯**：纪要每个结论/待办都带时间戳，点击跳转到对应字幕段。

## 十三、需要你确认的执行顺序

按 P0（引擎底座）→ P1（双流采集与字幕）→ P2（检测提示）→ P3（纪要与待办）→ P4（设置页与三端加固）执行，每阶段收尾跑门禁并汇报进度。回复「开工」即从 P0 开始。

---

## 十四、执行进度

### P0 · 子步 1（2026-12-12）设置契约 —— 完成

| 层 | 改动 |
|---|---|
| shared | `voice-settings.ts`：新增 `VoiceLocalTranscriptionModel`（`sensevoice` / `whisper-small`）、`VoiceLocalTranscriptionSettings`（`enabled` / `model?` / `enginePath?`）、`VOICE_LOCAL_TRANSCRIPTION_DEFAULT_MODEL`（sensevoice）、`VOICE_LOCAL_TRANSCRIPTION_MODELS`；`VoiceSettings.localTranscription`；`normalizeVoiceSettings` 只在显式启用时保留，模型档位只留在册值、引擎路径去空白 |
| shared | `validationAppSettings.ts`：`voiceSettingsSchema` 内新增 `localTranscription`（嵌套 `.strict()` + 整体 `catch(undefined)`，与 autoSendMode / 全局热键同一纪律，不让字段非法拖垮整份设置） |
| 测试 | `shared/test/voiceSettings.test.ts` 新增 1 例：未启用不落盘、模型与 `enginePath` 规范化、非法档位被丢弃 |

**验证**：`tsc -b packages/shared` 通过；`node --import tsx --test packages/shared/test/voiceSettings.test.ts` **11/11**；根 `pnpm run typecheck` 0；shared 全量 1565 通过。

### P0 · 子步 2（下一步）引擎与模型下载器 —— 部分完成

| 已完成 | 文件 |
|---|---|
| 引擎资产层：平台包映射、npm/GitHub 候选源（官方 → npmmirror / ghproxy / gh-proxy）、流式下载与进度、系统 tar 解压、`status/remove` | `packages/desktop/src/main/voiceEngine/engineManager.ts` |
| 本地识别：动态 `require` 解压后的 `sherpa-onnx-node`，SenseVoice `OfflineRecognizer`（16 kHz float32 → text），未安装/模型不完整给出明确错误 | 同上 |
| 跨进程契约：`VOICE_ENGINE_MODELS`、`VoiceEngineStatusPayload`、`VoiceEngineProgressPayload`；`PlatformChannels` 新增 5 个频道；`IPlatformService` 新增 `voiceEngineStatus/Download/Remove/Transcribe/onVoiceEngineProgress` | `shared/src/voice-engine.ts`、`channels.ts`、`platform.ts`、`index.ts` |
| 测试 | `desktop/test/voiceEngineManager.test.ts` 6 例（映射、候选链、解压命令、资产、status/remove）全绿 |

| 未完成 | 说明 |
|---|---|
| ~~main 侧 IPC 注册与窗口校验~~ | **已完成**：`desktop/src/main/voiceEngineIpc.ts`（4 个 invoke + 进度广播，主 frame 校验），`main/index.ts` 在平台 IPC 后注册，根目录取 `dataBaseDir` 或 `~/.quin` |
| ~~preload / renderer bridge~~ | **已完成**：preload 暴露 `voiceEngineStatus/Download/Remove/Transcribe/onVoiceEngineProgress`；`desktopPlatform` 以能力检测方式注入（旧 preload 保持 `undefined`） |
| 设置页「本地转写」区块 + i18n ×10 | 启用、模型选择、下载/删除、进度与源、引擎路径 |
| 语音接线 | 录音解码 16 kHz PCM → `voiceEngineTranscribe`，本地优先、失败回退 Provider |
| 真实下载与识别验证 | 255–267 MB 资产下载 + 一句话识别 |

### P0 · 子步 3（2026-12-14）设置页 / i18n / 语音接线 / 真机验证 —— 完成

| 层 | 改动 |
|---|---|
| UI | `settings/VoiceLocalTranscriptionSection.tsx`：按 huiyi 的模型选择页排版——每个档位一张卡片（名称、语言/精度描述、体积、独立的下载状态），当前档位高亮，「使用中」徽章 / 「使用」/「下载并启用」按钮，进度条 + 当前源主机名，底部「删除（释放 X）」，引擎目录高级输入 |
| i18n | 10 语言新增 12 键（`settings.voice.local.*`），`i18n:check` **9352** 键 × 10 语言完全对齐 |
| 语音接线 | `v4/composer/voiceLocalSamples.ts`：OfflineAudioContext 解码 webm → 16 kHz 单声道 + 线性重采样 + `hasRecognizableText`（纯标点不算识别成功）；`useVoiceTranscription` 本地优先、失败回退 Provider 并把原因透出（logger + `onLocalFallback` toast）；`VoiceInputButton` 注入 `platform.voiceEngineTranscribe` 与模型档位 |
| 引擎修正（真机发现并修复） | ① Windows 上 GNU tar 把 `C:\…` 当 `host:path` → 改为 `cwd` + 相对路径解压；② npm tgz 多一层 `package/` → `--strip-components=1`，否则 `node_modules/sherpa-onnx-node` 解析不到；③ 模型源改为 **Hugging Face 散文件**（官方 → hf-mirror）+ 固定大小与 SHA-256 校验（与 huiyi `ModelStore` 同一组资产与哈希），不再依赖 GitHub release tar 与第三方代理；④ 慢速源切换：15 s / 512 KB 后平均 < 20 KB/s 即切下一候选；⑤ Whisper-small 识别配置（encoder/decoder/tokens）；⑥ `enginePath` 设置接线到 main，每次 IPC 调用读取，改设置无需重启 |
| 拆分 | `voiceEngineAssets.ts`（资产清单）/ `voiceEngineDownload.ts`（下载与解压工具）/ `engineManager.ts`（状态、识别、编排），满足 400 行门禁 |
| 测试 | `voiceEngineManager.test.ts` 8 例；`voiceLocalSamples.test.ts` 5 例（重采样 + 内容判定） |

**门禁**：typecheck 0；i18n 9352 × 10；lint 0 error / 137 warnings；architecture OK；brand OK；UI 9639、desktop 2150、shared 语音 11/11。

**真机验证（Windows）**：
- 设置页点击下载：引擎走 `registry.npmjs.org`，模型在 `huggingface.co` 不可达后自动切 `hf-mirror.com`，进度与来源实时显示；落地 254 MB，SHA-256 校验通过，状态变为「已就绪」，自动勾选启用。
- 删除：整目录清理成功，设置自动关闭启用。
- 本地推理：用系统 TTS 生成 16 kHz 中文 WAV，`VoiceEngineManager.transcribe` 输出「今天下午3点开会讨论项目进度。」
- UI 录音链路：麦克风录一段静音 → 本地输出孤立「.」被新判定拦下（后续回退 Provider 并提示）。
- 已知环境限制：扬声器外放未被麦克风清晰拾取，真人语音的 UI 端到端需在有麦克风的真机上再验一次。

| 仍未完成 | 说明 |
|---|---|
| Whisper-small 真机下载与识别 | 文件清单、SHA-256、识别配置已就绪，未实际下载 358 MB 验证 |
| 回退 Provider 的真机截图 | 代码路径与提示已实现，静音录音可触发，未单独截图记录 |
| 会议助手 P1–P4 | 双流采集、检测提示、纪要与待办、设置页与三端加固 |

### P0 · 子步 4（2026-12-14）三档模型 / 远程 ASR / 繁简统一 —— 完成

| 项 | 改动 |
|---|---|
| 模型档位 | 与 huiyi 的模型选择页对齐为三档：`sensevoice` / `whisper-base` / `whisper-small`（shared 类型、默认与档位常量、`VOICE_ENGINE_MODELS`、settings schema、单测同步） |
| 引擎资产 | `whisper-base` 文件清单（encoder 29 MB / decoder 131 MB / tokens 0.8 MB，HF 直链 + SHA-256）；识别配置按文件名后缀泛化，三个档位共用一套构建逻辑 |
| 繁简统一 | 移植 huiyi 的 `Resources/t2s.txt`（Apache-2.0，字符级 2965 对）为 `shared/src/voice-text.ts` 的 `toSimplifiedChinese`，在引擎出口转换；Whisper 的繁体输出与 SenseVoice 的简体输出因此一致 |
| UI | 模型卡片三档；「本地识别 / 远程 ASR」标签；模型列表下方加推荐提示（日常中英日韩粤用 SenseVoice，小语种切 Whisper）；远程页含转写服务商、识别语言、隐私说明 |
| 模型设置 | 能力勾选不再提供「语音转写 / 语音合成」（旧配置里的这两项仍被 schema 接受，只读展示也不再列出）；远程 ASR 候选改为「配置了 API 端点」的服务商；麦克风隐私提示把显式选定的服务商纳入候选 |
| i18n | **9358** 键 × 10 语言完全对齐 |

**真机验证（Windows）**：
- 三档模型全部真实下载并通过 SHA-256；同一段中文 WAV 的识别结果：
  - SenseVoice：「今天下午3点开会讨论项目进度。」（1303 ms）
  - Whisper Base：「今天下午3点开会 讨论项目进度」（1024 ms）
  - Whisper Small：「今天下午三点开会,讨论项目进度」（2733 ms）
  - 三者均为简体（繁简转换生效）。
- 远程 ASR：用本地 OpenAI 兼容 mock 端点跑产品代码（`adapters/transcription-client`）的真实 multipart 请求，服务端收到 `/v1/audio/transcriptions`、`file=audio.wav`、`model`、`language`、`response_format`，回包文本被正确解析。
- 引擎目录占用约 802 MB（引擎 + 三档模型 + VAD）。

### P0 · 子步 5（2026-12-14）模型设置与远程 ASR 表单 —— 完成

| 项 | 改动 |
|---|---|
| 获取模型列表 | 「探测模型」更名为「获取模型列表」，移到「添加模型」左侧、与之同款按钮（secondary / default / rounded-lg）；探测逻辑本就是真实的 `GET {baseUrl}/models`（失败再试 Ollama `/api/tags`），鉴权头由 agent 侧按 provider 配置组装 |
| 远程 ASR 表单 | 语音设置 › 远程 ASR 现在是独立直连配置：**接口协议**（OpenAI 兼容 / DeepSeek）、**接口地址**、**API Key**、**模型**、**识别语言**；与 huiyi 的 RemoteAsrPanel 对齐，不要求用户先去配置一个 provider |
| 契约 | `shared/src/voice-remote-asr.ts`（协议、端点解析、超时边界、凭据键名）；`VoiceSettings.remoteAsr`；`v4TranscribeVoicePayloadSchema.remote`；`TranscriptionRequest.remote` |
| Key 存储 | API Key 不写 setting.json：界面写入加密凭据服务（键 `voice-remote-asr`），录音时 SessionPane 读出并随命令下发；CLI 直连端点并带 `Authorization: Bearer` |
| 端点解析 | `openai` → `/v1/audio/transcriptions`，`deepseek` → `/v1/tools/asr`；源站、`…/v1`、完整端点三种写法归一；`buildAudioTranscriptionsUrl` 改为幂等 |
| 删除按钮 | 本地转写「删除（释放 X）」改为红色 destructive 样式 |
| 模型设置能力 | 「语音转写 / 语音合成」从能力勾选里移除（旧配置仍被 schema 接受）；远程 ASR 候选改为「配置了 API 端点」的服务商；麦克风隐私提示纳入显式选定的服务商 |
| 测试 | shared：端点解析 4 例、remoteAsr normalize 1 例；CLI 转写 15/15；UI 9639；lint 0 error |

**真机验证（Windows）**：
- 在设置页填写 `http://127.0.0.1:18080/v1` 与 API Key → 起本地 OpenAI 兼容 mock（`/v1/audio/transcriptions`）→ 首页录音并停止：mock 收到 `url=/v1/audio/transcriptions`、`auth=present`、`file` 字段齐全，返回的「远程ASR识别成功」被回填到输入框。
- 设置落盘：`setting.json` 只有 `voice.remoteAsr.baseUrl`；`credentials.json` 新增加密的 `voice-remote-asr`。

**已知风险（待处理）**：账号 provider 自动同步会以旧 `voice` 快照整体覆盖（日志中观察到一次），导致 `remoteAsr` 被清掉。根因不在本仓库源码内（写入方在账号/bundled 进程），后续应把 `remoteAsr` 迁到独立存储或让宿主写入方做字段级合并。

| 仍未完成 | 说明 |
|---|---|
| **会议助手 P1–P4** | 尚未开始：双流采集、VAD 分段、实时字幕、会议列表与持久化、检测提示、纪要与待办、设置页与三端加固 |

### P0 · 子步 6（2026-12-14）远程 ASR 预设与测试连接 —— 完成

| 项 | 改动 |
|---|---|
| 远程服务商预设 | 与 huiyi 的 `RemoteAsrPresets` 同组五项：**DeepSeek ASR（默认）**、硅基流动（SenseVoice）、Groq（Whisper Turbo）、OpenAI Transcribe、OpenAI 兼容 / 自建服务。切换服务商时协议、默认地址、默认模型一起联动 |
| 协议与地址 | DeepSeek ASR → `deepseek` 协议 + `https://api.deepseek.com`；其余 → OpenAI 兼容 + 各自默认地址（硅基流动 / Groq / OpenAI / 本地 8000）。端点解析：源站、`…/v1`、完整端点三种写法归一 |
| 测试连接 | 新增 `VoiceRemoteAsrTest` IPC：main 侧生成 0.6 s 440 Hz 探测 WAV，真实 POST 并返回「连接成功（X ms）」或可操作错误（401/403/404/超时/网络） |
| 保存并应用 | 草稿（服务商/协议/地址/模型/语言）写入 `voice.remoteAsr`；API Key 写入加密凭据（`voice-remote-asr`），不落设置文件 |
| 模型选择 | 预设模型下拉 + 「自定义…」输入；DeepSeek ASR 无模型名 |
| i18n | **9381** 键 × 10 语言完全对齐 |

**真机验证（Windows + 本地 OpenAI 兼容 mock）**：
- 服务商下拉显示五项且默认 DeepSeek ASR；切到「OpenAI 兼容 / 自建服务」后协议自动变 OpenAI、地址自动变 `http://127.0.0.1:8000/v1`、模型自动变 `whisper-1`。
- 地址改为 `http://127.0.0.1:18080/v1` → 点「测试连接」：mock 收到探测请求（auth present、model=whisper-1、0.6 s WAV），界面显示「连接成功（5 ms）」。
- 点「保存并应用」：`setting.json` 写入 `voice.remoteAsr={providerId:"custom",baseUrl:"http://127.0.0.1:18080/v1",model:"whisper-1"}`，Key 仍在加密凭据。
- 首页录音：mock 收到 `auth=present`、`hasModel=true` 的请求，返回文本回填输入框。

| 仍未完成 | 说明 |
|---|---|
| **会议助手 P1–P4** | 尚未开始：双流采集、VAD 分段、实时字幕、会议列表与持久化、检测提示、纪要与待办、设置页与三端加固 |

> 执行方式：按子步推进，每步跑 typecheck 与对应测试；未完成项不得声称可用。

---

## 十五、P1–P4 实施记录（2026-12-14）

> 实施时对方案做了三处**工程化取舍**，均保持产品语义不变：
> 1. **采集经 Electron 的 `getDisplayMedia` loopback**（`setDisplayMediaRequestHandler`，会议期间 arm / 结束即摘），
>    而不是自研 WASAPI/CoreAudio 原生模块——这是 Electron 官方路径，Windows 原生支持，
>    macOS 14.2+/Linux 依赖系统权限与 PipeWire，失败时降级为仅麦克风并明示；
> 2. **VAD 首版用能量 VAD**（20ms 帧 RMS + 起音/静音回滞 + 400ms 最短 / 20s 上限），
>    Silero VAD 的 onnx 资产已随引擎下载，但 sherpa-onnx-node 的 VAD 绑定未三端验证；
>    接口是 `EnergyVad` 类，替换实现不影响 `MeetingSession`；
> 3. **Word 导出用 HTML `.doc`**（Word 可直接打开），不为一次导出引入 zip/OOXML 依赖；PDF 由 `printToPDF` 生成。

### 数据与边界

| 区域 | 文件 |
|---|---|
| 契约 | `shared/src/meeting.ts`（会议/片段/事件/状态）、`meeting-settings.ts`（检测/双流/保留 + 白名单）、`meeting-summary.ts`（提示词与解析）、`meeting-export.ts`（Markdown/HTML） |
| 设置 | `validationAppSettings.ts` 的 `meetingSettingsSchema` 与 `protocol.ts` 的 `AppSettings.meeting` |
| 存储 | `desktop/src/main/meeting/meetingStore.ts`（`node:sqlite`，`<数据目录>/meetings.sqlite`）+ `meetingStoreModel.ts`（行映射）+ `meetingStore.test.ts` |
| 采集 | `meeting/meetingVad.ts`（能量 VAD）、`meeting/meetingSession.ts`（两路串行识别）、`meetingIpc.ts`（IPC + 状态 500ms 广播） |
| 资源 | `meetingResources.ts`（库/引擎惰性重建 + 崩溃收敛 + 保留策略）、`meetingSystemAudio.ts`（loopback arm/disarm）、`meetingDetectionLoop.ts` + `meeting/meetingDetection.ts`、`meetingExportService.ts` |
| 跨进程 | `shared/src/channels.ts`（Meeting* 频道）、`platform.ts`、preload、`desktopPlatform` |
| UI | `ui/src/v4/meeting/`：`MeetingAssistantProvider.tsx`（应用级会话，切页面不中断）、`MeetingMainView.tsx`、`MeetingListView.tsx`、`MeetingSummaryPanel.tsx`、`meetingPcmTap.ts`、`meetingFormat.ts` |
| 入口 | `WorkspaceMainView` 加 `"meeting"`；App handler；侧栏「会议助手」（录制中红点）；手机远控回落 chat 也覆盖 meeting |
| 设置页 | `MeetingSettingsSection.tsx` + `settingsNavigation`/`settingsPageConfig`/`SettingsPage`/`settings-search` |

### 各阶段完成内容

- **P1**：会议/片段/纪要/待办持久化；`MeetingStart/SetStatus/FeedAudio/List/Detail/Rename/Delete`；两路 16 kHz PCM（ScriptProcessor → 线性重采样）每 250ms 送 main；VAD 分段 → 引擎串行识别 → 片段实时推送 + 落库；会议页（左列表/实时字幕/暂停/恢复/停止）；引擎未就绪时**可录但不出字幕**并明确提示。
- **P2**：Windows 注册表 `ConsentStore\microphone`（`LastUsedTimeStop=0`）精确检测；macOS/Linux 首版按已知会议应用进程；15s 轮询、按应用冷却（默认 30 分钟）、录制中不提示；toast 带「开始记录」，**绝不自动录**。
- **P3**：`buildMeetingSummaryPrompt` + `parseMeetingSummaryOutput`（`## 待办` + `- [ ] …（负责人：X；截止：Y）[mm:ss]`）；生成走 `workspace/generateText`（当前所选主模型）；纪要/待办落库；待办勾选、`[mm:ss]` 跳回字幕、「加入任务」（用待办文本发起任务）；导出 Markdown / Word(.doc) / PDF。
- **P4**：设置 › 会议助手（检测开关/冷却/系统回放/保留天数/额外应用/引擎状态/隐私说明）；保留策略在库首次打开时自动清理；10 语言键补齐（UI 9470 键对齐）。

### 门禁（2026-12-14）

typecheck 0；lint 0 error / 137 warnings（基线）；architecture OK；i18n 9470 × 10；
desktop **2139 passed**、ui **9546 passed**、services **3074 passed**；新增用例 44 条（会议助手 39：VAD 6、会话 4、存储 5、检测 6、纪要解析 6、导出 3、PCM 4、主视图 2、设置分区 3；P0 尾巴 5：remoteAsr 2 + 语音回退 3）。

### 真机验收清单（未跑，本机无 GUI 采集会话）

1. Windows：设置下载引擎 → 开始记录（腾讯会议外放）→ 双路字幕（本机/远端）→ 暂停/恢复/结束 → 详情可回看；
2. 检测提示：打开腾讯会议占用麦克风 → toast 出现 → 点「开始记录」建会话；点忽略不采集；
3. 纪要：结束会议 → 生成纪要 → 待办带时间锚点、勾选与「加入任务」；
4. 导出三种格式并用 Word/PDF 阅读器打开；
5. macOS：屏幕录制权限 → 系统音频可用性 / 降级提示；Linux：PipeWire monitor 差异；
6. 崩溃恢复：录制中强杀 → 重启后该会议显示已结束（不出现幽灵"录制中"）。

### 明确未做（按用户口径留到企业级功能阶段）

- **多人协作**（共享会议、协同编辑纪要、评论）与**云端同步**：用户 2026-12-14 明确「企业级功能暂时不做，做企业级功能时再做入」；
- 说话人分离（sherpa-onnx diarization，方案 §九-5 本就说 P3 后再评估）；
- Silero VAD 替换能量 VAD（接口已留，pipeline 不感知实现）。

