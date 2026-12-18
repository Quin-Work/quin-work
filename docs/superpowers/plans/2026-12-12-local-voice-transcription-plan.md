# 本地语音转写方案（待审核，未执行）

> **已被整合**：语音输入与会议助手的统一方案见
> [2026-12-12-voice-meeting-assistant-plan.md](2026-12-12-voice-meeting-assistant-plan.md)。
> 本文保留为「仅语音转写」的早期版本，其中未被新方案覆盖的细节（模型体积、镜像回退口径）仍然有效。

> 背景：当前语音转写走自建 STT 链路（OpenAI 兼容 `/audio/transcriptions`），要求用户先配置带 `stt` 能力的 Provider。
> 内置 Provider 默认都没有该能力，DeepSeek 等也没有语音模型，导致「没有可用的转写 provider / 鉴权失败」体验差。
> 本方案给出三条可落地的本地方案，**本轮不改任何代码**，等审核后执行。

## 目标

- 开箱即可用语音转写，不依赖用户先配 Provider。
- **默认不下载任何模型**：首次在设置页点「下载并启用」才部署本地引擎与模型。
- 可离线工作；音频不出本机。
- 保留现有「指定 Provider 转写」作为高级选项，二者不冲突。

## 非目标

- 不做云端自动兜底（不擅自把音频发给第三方）。
- 不做实时流式识别（第一版为「录完 → 整段转写」，与现有交互一致）。
- 不内置任何需要账号/官方服务的引擎。

---

## 方案 A（推荐）：内置 whisper.cpp + 按需下载模型

### 组成

| 部分 | 说明 |
|---|---|
| 引擎 | `whisper.cpp` 官方发行二进制（Windows x64 `whisper-cli.exe`，macOS arm64/x64 二进制），随安装包按架构入库，接入现有 `bundled-tools` 预编译产物入库流程 |
| 模型 | ggml 量化模型，三种可选：`tiny`（≈75 MB，最快）、`base`（≈142 MB，中文可用）、`small`（≈466 MB，质量最好）；默认推荐 `base` |
| 存放 | `<数据目录>/voice-models/whisper/{引擎,模型}`，与 `bundled-agents` 同级，不进安装包 |
| 下载源 | 模型来自 Hugging Face `ggerganov/whisper.cpp` 官方仓库（用户点击后才下载），带 sha256 校验；下载地址可在设置里改写为镜像 |

### 流程

1. 设置 › 语音 →「本地转写」区块：
   - 状态行：`未安装 / 下载中（进度%） / 已就绪（模型名、大小） / 部署失败（原因）`
   - 按钮：`下载并启用`、`更换模型`、`重新部署`、`删除（释放 X MB）`
2. 点击下载：先拉模型（显示进度、可取消、断点不保留），完成后校验 sha256；引擎二进制随包已存在，直接校验可执行性（启动一次 `--help`）。
3. 启用后写入设置 `voice.localTranscription = { engine: "whisper.cpp", model: "base", enabledAt }`。
4. 录音结束：音频写临时 wav → 调本地引擎（语言取界面语言或设置里的识别语言）→ 取文本 → 删除临时文件。
5. 失败可见：模型缺失/损坏 → 提示重新部署；引擎报错 → 原样透出 stderr 尾部。

### 隐私与安全

- 全离线，音频与文本都不出本机；设置页明确写「本机处理，不联网」。
- 下载只发生在用户点击时，且只连模型托管地址；设置里可填镜像与校验值。
- 引擎二进制按现有原生资产验签流程入库（与 `quin-update-signature.exe` 同一套打包契约）。

### 成本与风险

- 工作量：引擎入库与打包（1–2 人日）、设置页状态机与下载器（2 人日）、CLI 侧调用与错误面（1 人日）、测试与真机（1–2 人日），合计 **5–7 人日**。
- 风险：Windows 二进制分发许可（MIT，OK）；模型下载体积大（需明确提示）；中文识别质量 `base` 可用、`small` 更好；不同 CPU 指令集需选择合适构建（可先只发 AVX2 版本）。

---

## 方案 B（轻量）：连接本地 OpenAI 兼容转写服务

- 设置 › 语音提供「本地服务地址」输入框（默认 `http://127.0.0.1:8080/v1`），复用手写 `transcription` 客户端直接请求 `/audio/transcriptions`。
- 用户自行部署 whisper-server / LM Studio / 其它兼容服务；Quin 不下载任何二进制。
- 工作量 **1–2 人日**；优点是零打包风险；缺点是需要用户自己起服务，不符合「点击下载即可用」。
- 可作为方案 A 的补充项（同一入口下提供「本机地址」输入）。

---

## 方案 C（备选）：操作系统原生识别

- Windows：SAPI/WinRT `SpeechRecognizer`；macOS：`SFSpeechRecognizer`；Linux：无统一接口（需回退 A/B）。
- 优点：零下载、系统级权限与设备管理成熟。
- 缺点：Windows 中文识别质量一般、依赖系统语言包；macOS 原生需在签名应用内使用；三端行为不一致，维护成本高。
- 工作量 **4–6 人日**，不推荐作为首选。

---

## 推荐组合

1. **先做方案 B**（1–2 人日）：设置页加「本地服务地址」，让已经有 whisper-server 的用户立刻可用。
2. **再做方案 A**（5–7 人日）：默认不下载，点击后下载模型并启用，成为开箱默认。
3. 方案 C 暂缓。

## 验收标准（方案 A）

- 全新安装、未配置任何 Provider：录音 → 点击「下载并启用」→ 下载 `base` 模型 → 录音转写成功，全程无网络请求（除模型下载）。
- 断网时：显示「模型未下载」，可重试；已下载后断网仍可转写。
- 删除模型后：设置页回到「未安装」，语音按钮回到「未配置」提示，不影响聊天。
- 音频文件：转写完成后临时目录无残留；设置页有「本机处理」说明。

## 待你拍板

**已拍板（2026-12-12）**：

1. **SkillHub 市场源不做**（方案 §7.34 结论：无公开下载端点，安装需服务端代理/凭据）。
2. 方案 A 的下载页**列出 `tiny` / `base` / `small` 三个模型由用户自行选择**，不设单一默认下载。
3. **不做方案 B**（本地 OpenAI 兼容服务入口）。
4. 模型下载源默认 **Hugging Face 官方**；失败重试后改用**国内镜像**（`hf-mirror.com`，同一路径规则）。

**尚未拍板（引擎交付形态，用户未选择）**：按「手填/自动探测引擎路径 + 点击下载模型」执行首版——设置页提供引擎路径输入与官方下载指引，模型一键下载；引擎随安装包入库作为后续增量（约 +2–3 人日，需原生构建与打包契约登记）。

**2026-12-12 追加决策（用户）**：**引擎绝不随安装包**（安装包体积不可接受）。因此引擎与模型都改为**运行时按需下载**，不进入安装包；**macOS / Linux 也必须支持一键下载**（不接受手填路径作为唯一入口）；本地转写启用后**优先本地**，失败再回退 Provider。

### 引擎一键下载的必然前置：三端二进制必须有托管地址

`whisper.cpp` 官方 release 只提供 Windows 预编译包，macOS / Linux 没有官方产物。要做到三端一键下载，必须先有可下载的三平台 `whisper-cli` 构建产物，二选一：

- **A. 自构建并托管（推荐）**：在 CI 中构建 `win-x64 / mac-arm64 / mac-x64 / linux-x64`（可选 linux-arm64）的 `whisper-cli`，按版本发布到本仓库 GitHub Release（或现有 `QUIN_DIST_BASE_URL` 下载根），并生成带 sha256 的清单；设置页按平台下载、校验、解压到 `<数据目录>/voice-models/whisper/`。工作量：CI 构建矩阵与发布 **1–2 人日** + 应用侧下载/校验/解压 **2–3 人日**。
- **B. 三端统一 WASM/ONNX 推理**：不下载原生二进制，随应用引入 WASM 运行库（体积计入安装包，需评估是否可接受），模型仍按需下载。跨平台一致，但 CLI 侧依赖较重、推理速度低于原生。

在 A 或 B 定案前，先落地不依赖引擎来源的部分：设置项（启用 / 模型 / 引擎路径）、模型一键下载（HF → 镜像）、设置页区块、CLI 本地调用与「优先本地、失败回退 Provider」。


### 引擎按需下载的工程约束（必须先解决）

1. **平台差异**：`whisper.cpp` 官方 release 只提供 Windows 预编译（`whisper-bin-x64.zip` 等）；macOS / Linux 无官方二进制。首版策略：
   - Windows x64：设置页「下载引擎」→ 取官方 zip（GitHub release 资产，失败重试后走镜像）→ 解压到 `<数据目录>/voice-models/whisper/`（复用现有 PowerShell/系统解压，不新增 npm 依赖）。
   - macOS / Linux：首版提示「请自行安装 whisper-cli 并填写引擎路径」（后续再评估 Homebrew / 源码构建引导）。
2. **音频格式**：现有录音是 `webm/opus`，`whisper-cli` 只接受 16 kHz 单声道 WAV，CLI 侧没有可依赖的 ffmpeg。
   → **录音侧改为直接产出 16 kHz WAV**（Web Audio 采集 + 重采样 + WAV 封装，renderer 内完成），本地引擎直接吃这个文件；Provider 路线仍可继续发原格式。
3. **模型文件**：`ggml-{tiny,base,small}.bin`，HF 官方 → 失败重试 → `hf-mirror.com`；写入 `<数据目录>/voice-models/whisper/`，记录大小与来源，支持删除。


## 首版执行清单（方案 A 第一轮）

| 层 | 文件 | 内容 |
|---|---|---|
| shared | `voice-settings.ts` | 新增 `localTranscription?: { enabled; model: "tiny"｜"base"｜"small"; enginePath? }` |
| shared | `validationAppSettings.ts` | settings / patch 两侧 schema（读侧 `catch` 回默认） |
| desktop main | 新增 `voiceModelDownload.ts` + `main/index.ts` | IPC：下载（HF → 重试 → hf-mirror 回退，流式进度事件）、删除、查询状态；落到 `<数据目录>/voice-models/whisper/ggml-{model}.bin` |
| shared / preload / renderer | `channels.ts`、`platform.ts`、`preload/index.ts`、`desktopPlatform.ts` | 暴露 `voiceModel.download/remove/status/onProgress` |
| UI | `settings/VoiceSettingsSection.tsx` | 「本地转写」区块：启用开关、模型三选（显示体积）、下载/删除、进度与错误、引擎路径输入 + 打开官方下载页 |
| CLI | `bootstrap/src/app/transcription-port.ts` | 启用本地转写时改为调用本机引擎（默认 `<数据目录>/voice-models/whisper/whisper-cli.exe`，可被设置覆盖）；引擎缺失给出明确提示并回退 Provider 链 |
| i18n | 10 个 locale | 新增约 8 个键（标题、模型名与体积、下载/删除/进度、引擎路径、未部署说明） |
| 测试 | shared / desktop / UI | 设置 schema 往返、下载器镜像回退与取消、设置页状态机 |

