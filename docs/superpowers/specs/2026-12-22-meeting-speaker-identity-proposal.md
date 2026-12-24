# 会议助手远端说话人识别与功能差距分析（提案）

日期：2026-12-22　状态：待用户审核（未改动任何源码）

## 0. 结论摘要

- **Quin 现状**：会议助手是「双流」采集（麦克风 = `local`，系统回放 = `remote`），能量 VAD + 串行 ASR。`MeetingSegment.speaker` 字段只在 schema/SQLite 留位，**从未写入**；没有 diarization（说话人分离）、声纹、参会人识别，也没有任何会议软件成员/当前讲话人读取。因此今天「远端」永远是同一个标签，**既分不清远端有几个人，也不知道真实姓名**。
- **对比结论**：`huiyi-main` 与 `cicada-main` **也都没有**接通飞书/钉钉/腾讯会议/Zoom 的参会人名单或活动讲话人 API。两者做到真名的实际路径都是：
  1. **本地声纹聚类**（huiyi 用 CAM++；cicada 用 WeSpeaker ResNet34-LM）→「发言人 1/2/3」；
  2. **跨会议声纹库**（手动「记住这个声音」，以后自动认出）；
  3. **LLM 从对话线索猜人名**（自我介绍/他人称呼，带证据行校验）；
  4. **手动改名 / 改名即合并 / 逐句改派**。
- **能否做到**：
  - 「区分远端多个说话人」——**可以**，且 Quin 已有落地条件：本地语音引擎 `sherpa-onnx-node@2.0.4` 自带 `speaker-identification.js` 与 `non-streaming-speaker-diarization.js`，模型资产体系本就沿用 huiyi 的 ModelStore 方式，再加一个 CAM++ 声纹模型（~28 MB，下载校验 SHA-256）即可本地离线运行，不改采集链路。
  - 「自动拿到会议软件里的真实参会人姓名」——**纯音频做不到**；两家对比项目也没做到。要么用会议软件 UI 自动化/无障碍树读参会人列表（跨版本脆弱、需授权、三端差异大），要么接入各家开放平台 API（需企业应用/管理员授权，个人桌面端基本不可用）。建议作为后续可选实验特性，不作为主路径。
  - 推荐的现实路线：**本地声纹分离 + 手动改名/合并/改派 + LLM 带证据猜名（可选跨会议声纹库）**，即可把「本机/远端」升级成「本机 / 远端·发言人1（姓名）」并逐步沉淀真名。

## 1. Quin 会议助手现状（代码证据）

| 项 | 现状 | 证据 |
| --- | --- | --- |
| 采集 | 双路：`getUserMedia` 麦克风（local）、`getDisplayMedia` 系统回放（remote，loopback 由 main `setDisplayMediaRequestHandler` 注入） | `packages/ui/src/v4/meeting/MeetingAssistantProvider.tsx:78-125,224-264`；`packages/desktop/src/main/meetingSystemAudio.ts:22-80` |
| 声道 | 两路各取第 0 声道，单声道 16 kHz；无左右声道分离 | `packages/ui/src/v4/meeting/meetingPcmTap.ts:72-74` |
| VAD | 能量 VAD：20 ms 帧、RMS≥0.012、60 ms 起音、500 ms 静音断句、400 ms 最短、20 s 上限；每路独立帧计数，无共享时钟/延迟补偿 | `packages/desktop/src/main/meeting/meetingVad.ts:15-28,68-70,140-155` |
| 转写 | 所有段进单一串行队列；本地引擎（SenseVoice/Whisper）或远程 ASR（走 Host 的 provider ASR） | `packages/desktop/src/main/meeting/meetingSession.ts:42-50,126-156`；`meetingTranscriptionPlan.ts:39-110` |
| 分段产物 | `onSegment({ id, meetingId, source, startMs, endMs, text, createdAtMs })` —— **不带 speaker** | `meetingSession.ts:141-151` |
| 数据模型 | `MeetingSegment.speaker?: string` 注释「说话人分离（首版未启用，字段先留位）」 | `packages/shared/src/meeting.ts:74-85`（`:82-83`） |
| 持久化 | `meeting_segments.speaker TEXT` 可空；`appendSegment` 写 `segment.speaker ?? null`，全仓无赋值点 | `meetingStoreDatabase.ts:42-51`、`meetingStore.ts:294-309`、`meetingStoreModel.ts:26-35,75-86` |
| 标签渲染 | 实时字幕：`meeting.source.${source}`（`本机`/`远端`），按 source 两色；纪要/导出同理 | `packages/ui/src/v4/meeting/MeetingSubtitles.tsx:6-10,63`；`packages/shared/src/meeting-summary.ts:53-61`；`meeting-export.ts:65-87` |
| diarization/声纹/成员读取 | **全部不存在**（全仓无相关实现；计划文档 §十五「明确未做」列有说话人分离） | `docs/superpowers/plans/2026-12-12-voice-meeting-assistant-plan.md` |
| 本地引擎能力 | `sherpa-onnx-node@2.0.4` 包内含 `speaker-identification.js`、`non-streaming-speaker-diarization.js`；引擎模型/哈希体系与 huiyi 同源 | `packages/desktop/src/main/voiceEngine/voiceEngineDownload.ts:19`；`voiceEngineAssets.ts:1-14` |
| 回声去重 | 无：外放时麦克风也会收到远端声音，同一句可能出现 local+remote 两条 | `meetingSession.ts`、`meetingIpc.ts:173-176`（无合并逻辑） |
| 检测 | 15 s 轮询，按进程/窗口标题识别 10 组会议应用 → 通知「检测到 xx 在用麦克风，要开始记录吗」；只提示开始，不检测结束 | `packages/desktop/src/main/meetingDetectionLoop.ts:19-65`；`packages/desktop/src/main/meeting/meetingDetection.ts` |
| 设置 | 检测开关/冷却/系统音频采集/保留历史/应用多选/自定义应用/转写通道；无麦克风设备选择、无语言选择、无说话人开关 | `packages/ui/src/settings/MeetingSettingsSection.tsx`；`packages/shared/src/meeting-settings.ts:11-33` |
| 页面 | 列表（分组/搜索/归档/重命名）、详情（字幕时间轴、纪要、待办、AI 追问、导出 MD/Word(.doc)/PDF、暂停继续停止） | `packages/ui/src/v4/meeting/*` |

## 2. huiyi-main / cicada-main 对比

### 2.1 两家共同点（对「真名」最关键的事实）

- 都**没有**飞书/钉钉/腾讯会议/Zoom 的参会人名单、当前讲话人、联系人/日历集成；会议应用集成只到「检测哪个进程在占用麦克风」级别（用于提醒/自动开始结束）。
- 都采用：**本地声纹嵌入 + 在线聚类 → 发言人 N**；**LLM 从对话文本猜人名（带证据行校验）**；**手动改名/合并/逐句改派**；**跨会议声纹库**（手动「记住这个声音」）。
- 都不做「左右声道分人」，远端多人共享系统回放一路，靠声纹区分。

### 2.2 huiyi-main（C#/.NET 8，WPF + Avalonia + Android）

- 声纹：CAM++（sherpa-onnx），在线贪心聚类（余弦 0.55）、句内换人 `TurnSplitter/TurnFinder`；会后 `MeetingRedo` 用整场录音平均链接聚类重算、重译、重纪要、保留会中改名。
- 声纹库：`VoiceLibrary`，仅存 256 维向量，手动登记，阈值 0.62 + margin 0.05。
- 命名：`SpeakerNamer` 调用用户自己的大模型，要求返回证据行号并反证校验；触发词（我是/我叫/主持人…）可配置。
- 其它：文本级回声去重（LCS≥0.6）；显示模式（姓名/姓名+编号/仅编号）与单场匿名覆盖；逐字稿编辑、点句回听、补录/续录；词库纠错（拼音近似）；Word/MD/TXT/SRT/VTT 导出；会议进程挂断自动结束（30s 宽限）；隐私（声纹仅本地、密钥系统凭据库）。

### 2.3 cicada-main（Mac SwiftUI 主实现 + Windows/Linux/Android + iOS/Worker）

- 声纹：WeSpeaker ResNet34-LM（256 维），在线聚类（归入 ≥0.56、新簇 ≥0.52、≥0.64 才更新质心）；跨会议声纹库（自动 ≥0.70 且 margin ≥0.08、建议 ≥0.55）仅 Mac/iOS；`shownAfter=5` 句才编号；显示「说话人 N / 未识别 / 对方」。
- 命名：`SpeakerNameGuess`（trigger 同上、强制证据、反证、自称呼叫拒绝、证据失效自动撤销）；手动改名/合并/逐句改派/撤销；「不准？关掉」。
- 其它：线上（系统 tap）+ 现场（麦克风）双路 + 回声去重（EchoGate/EchoMatch）；按会议 App 是否占麦自动开始/挂断 30s 倒计时结束；流式增量 JSON 纪要（证据锚点可跳回原话）；实时专名纠错 + 词表；本机录音与「二次重听」校准；悬浮字幕条（不抢焦/不录屏）；文件夹自动导出（Obsidian frontmatter）；分享链接敏感内容拦截；会议记录搜索（同音词）；导入音视频重转写。

### 2.4 Quin 相对两家的差距（按主题）

| 主题 | huiyi | cicada | Quin 现状 |
| --- | --- | --- | --- |
| 远端/本机多人区分 | 有（声纹 + 会后重算） | 有（声纹） | **无**（仅本机/远端两标签） |
| 姓名来源 | LLM 猜名 + 声纹库 + 手动 | 同左 | 无 |
| 说话人 UI | 改名/合并/改派、颜色/首字头像、显示三模式、匿名 | 改名/合并/改派/撤销、胶囊、证据 tooltip | 无 |
| 回声去重 | 文本 LCS | EchoGate + EchoMatch | 无（外放会出现重复行） |
| 双路时间对齐 | 有（统一时间） | 有 | 每路独立帧计数，未对齐 |
| 自动结束会议 | 挂断 30s 宽限 | 挂断 30s 宽限 + 静音提醒 | 只检测开始，不检测结束 |
| 逐句回听/编辑/重转写 | 有 | 有 | 无 |
| 导出 | DOCX/MD/TXT/SRT/VTT | MD/Word/SRT/分享 | MD/Word(.doc)/PDF |
| 词库纠错/实时纠错 | 有 | 有 | 无 |
| 悬浮字幕/防录屏 | 有悬浮字幕 | 有悬浮字幕 + 纪要浮窗 | 无 |
| 实时/增量纪要 | 有（约 45s 增量） | 有（流式增量 JSON） | 仅手动生成 |
| 模板 | 15+自定义 | 15 左右 | 15 个内置，无自定义 |
| 说话人时间轴 | 有管理窗口 | iOS SpeakerRail | 无 |
| 会议应用成员/名单 | 无 | 无 | 无 |

## 3. 可行性评估

### 3.1 目标拆解

1. **区分远端不同说话人** → 声纹 diarization，本地可做。
2. **给说话人配真实姓名** → 三条来源：
   - ① 用户手动改名（最可靠，零误判）；
   - ② LLM 从对话线索推断（如「我是张三」「有请李总」，带证据行校验，可一键否决）；
   - ③ 跨会议声纹库自动匹配（用户曾为某人登记过声音，隐私敏感、需明确同意）；
   - ④ **会议软件内的真实参会人名单/活动讲话人**：飞书/钉钉/腾讯会议/Zoom/Teams 均需：
     - UI 无障碍树自动化（Windows UIA / macOS AX 读取会议窗口的参会人面板、讲话人高亮）——跨版本/跨平台脆弱、需辅助功能权限、可能被客户端反自动化限制；
     - 或官方开放平台 API（飞书开放平台/钉钉/腾讯会议 REST + 企业应用凭证与管理员授权，个人会议不适用）；
     - `huiyi-main`、`cicada-main` 均未尝试此路线。
   - 因此「自动真名」应定位为可选实验增强，不能作为基线承诺。

### 3.2 技术条件（Quin 侧已就绪的部分）

- 现有双流采集已经能把「麦克风（本机）」与「系统回放（远端）」分开，这是说话人分离的前提。
- `sherpa-onnx-node@2.0.4` 随本地语音引擎一起被下载，其 API 包含 `speaker-identification`（声纹嵌入）与 `non-streaming-speaker-diarization`（离线分离）；本地引擎的模型资产体系（HF 官方 → hf-mirror、SHA-256 校验）可原样加入 CAM++ 声纹模型（约 28 MB）。
- `MeetingSegment.speaker` 字段与 SQLite 列已存在，无需数据库迁移。
- 现有 LLM 通道（`generateWorkspaceText`，纪要/追问已在用）可用于「猜名」文本请求。

## 4. 建议方案（分阶段）

### 方案 A（推荐基线）：本地声纹分离 + 命名体系

**P0（核心目标，解决「远端一堆人只有一个标签」）**

1. **声纹模型接入**：给 `voiceEngine` 模型清单加 CAM++（`3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx`，HF 仓库+镜像、SHA-256），沿用现有下载/校验/就绪状态；不随安装包。
2. **句级声纹与聚类**：`MeetingSession` 拿到每段 `segment.samples`（当前已持有）后，在送 ASR 前/后抽取声纹；远端（`source=remote`）在线贪心聚类（余弦阈值约 0.55，对齐 huiyi 实测）；「实质句」累计到阈值（2~5 句）后编号「发言人 1/2…」；写入 `MeetingSegment.speaker`（先写编号或内部 id，展示层决定显示名）。
   - 麦克风通道保留「本机」语义（V1 先不聚类麦克风，避免把自己的声音混进远端池）；若后续要支持会议室模式（多人共用一个麦克风），再对 local 通道也聚类，标注「本机·发言人 N」。
3. **字幕/纪要/导出/追问消费 speaker**：字幕标签 `segment.speaker ?? 本机/远端`；`buildMeetingTranscript` 与 Markdown/HTML/PDF 导出用说话人名；重命名后纪要/导出实时跟随（不改原文存储）。
4. **说话人 UI**：字幕标签点击改名浮层；支持改名、合并（改同名即合并）、单句改派、撤销；不同说话人固定配色/首字头像（复用 huiyi/cicada 的细节）；显示模式（姓名 / 姓名(编号) / 仅编号）与单场匿名。
5. **LLM 猜名（可选启用）**：对已有编号的远端说话人，取转写文本按统一 prompt 让现有模型返回 `{speaker, name, evidenceLine}`；只接受证据行邻近该 speaker 的证据；用户可「不是 TA」否决、手动改名优先且不被覆盖；会议结束补算一次。
6. **回声去重**：文本级（LCS 相似度）检测麦克风路复述系统路内容 → 丢弃重复的 local 段（或合并），解决外放重复行（huiyi/cicada 均用此思路）。
7. **时间轴对齐**：两路共享主进程接收时钟 / 会话开始时间换算 startMs/endMs，保证字幕与导出时间顺序一致。

**P1（体验补齐，向两家看齐）**

- 跨会议声纹库（「记住这个声音」）：本地只存声纹向量与可选备注；首次登记需确认弹窗；自动/建议两档阈值；删除/全部删除；绝不入库音频。
- 会议结束自动收尾：根据麦克风占用消失/进程退出，挂断 30 s 宽限倒计时自动结束（当前只有开始提醒）。
- 逐字稿编辑/删除/改派、说话人管理面板（搜索、批量改名）、显示模式设置项。
- 导出补齐 SRT/VTT；纪要支持实时增量生成（当前只能停止后手动点生成）。
- 设置页补：麦克风设备选择、识别语言。
- 静音提醒/结束（可选）。
- 会议标题自动取应用名/窗口标题 + 可编辑（当前固定「会议 本地时间」）。

**P2（增强）**

- 会后整场重算（huiyi MeetingRedo 思路）：需会议期间保留临时音频（当前 `keepAudio` 强制 false）——建议作为可选，默认关闭、会后即删。
- 录音留存 + 点句回听（隐私开关，默认关）。
- 词库/人名术语纠错（huiyi/cicada 的强项：错听改写、拼音近似、人名表）。
- 悬浮字幕条/不抢焦、防录屏（cicada）。
- 说话人时间轴/发言占比可视化；分享链接；导入音视频重转写；自定义纪要模板。

### 方案 B（不推荐作基线）：会议软件参会人集成

- 在 Windows 用 UI Automation / macOS 用 Accessibility 读取飞书/钉钉/腾讯会议/Zoom 的参会人面板与当前讲话人高亮，或用各自开放平台 API。
- 价值：能拿到名单级真名 + 活动讲话人；风险：版本 UI 变化即失效、三端差异大、需辅助功能/自动化权限、违反部分会议软件使用条款的可能、企业 API 需管理员授权。建议只做「实验性开关 + 失败静默回退方案 A」。

### 方案 C（轻量兜底）

- 不做声纹分离，仅手动改名 + LLM 猜名（在当前两标签基础上无法自动区分远端多人，只适合极简场景）。不推荐。

## 5. 方案 A P0 的关键风险与约束

- **隐私合规**：声纹属生物特征，必须本地存储（若做声纹库需显式同意 + 一键删除 + 不参与云同步除非用户自选加密同步）。
- **准确度**：声纹聚类在会议前几分钟、抢话/重叠发音时不稳定（huiyi 作者注释：实时 88% vs 会后重算 95%）；对用户的承诺应是「辅助区分、可随时改」而非精确无误。
- **依赖**：`sherpa-onnx-node` 2.0.4 的 speaker-identification 需在 Windows/macOS/Linux 平台包实测；模型下载体积与现有引擎就绪态共享逻辑。
- **当前架构梳理点**：`MeetingSession` 目前不含 speaker 逻辑；需扩展段产物字段（内部 speakerId → 展示名）并改 `meetingStore` 读写与 `meeting-summary.ts`/`meeting-export.ts`/`MeetingSubtitles.tsx` 的标签来源；改动量中等，可独立于其它功能开发。
- 「本机/远端」语义保留：建议 UI 显示为「本机」与「远端 · 发言人1 / 张三」，导出同理（`source` 仍然保留用于区分来源）。

## 6. 待你审核的问题

1. 是否按方案 A P0 作为首期目标（本地声纹 + 改名/合并/改派 + LLM 猜名 + 回声去重 + 时间轴对齐）？
2. LLM 猜名是否默认开启（会把转写文本发给用户自己配置的模型）？
3. 跨会议声纹库（P1）是否要做？是否允许云同步（或只本地）？
4. 方案 B 的会议软件集成是否要做成实验性能力（还是完全不做）？
5. P1/P2 里优先做哪几项（导出 SRT/VTT、挂断自动结束、悬浮字幕、逐句回听、词库等）？
