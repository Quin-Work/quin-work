# 新会话交接提示词：会议助手说话人识别（方案 A）执行续接 + 数据导入待做（2026-12-22）

> 上下文将满，后续请在**新会话**中使用下面提示词继续。可直接复制代码块内容作为首条消息。

```text
你接手 D:\projects\Quin\quin-work（Quin Work，Windows / pnpm workspace）。全程简体中文；文件操作必须用完整绝对 Windows 路径（如 D:\projects\Quin\quin-work\packages\shared\src\...）。严禁任何 git 操作（用户硬性约束：不建分支、不提交、不 stash、不 reset、不跑 git status）。工作区里已有此前完成但未提交的改动（快捷键统一 shortcutBindings、WorkBuddy 图标、推荐图标本地化等，以及本次会议说话人 Task 1-8 的改动），不要回退它们。

## 一、当前正在执行的工作

按 superpowers:subagent-driven-development 执行实施计划：
D:\projects\Quin\quin-work\docs\superpowers\plans\2026-12-22-meeting-speaker-identity-plan.md（会议助手远端说话人识别 方案 A：P0+P1，共 18 个 Task）

进度账本（先看它，别重复已完成任务）：
D:\projects\Quin\quin-work\.superpowers\sdd\progress.md（文件末尾「会议说话人识别方案 A（P0+P1，2026-12-22 计划）」章节）

**已完成（review clean，勿重复执行）：Task 1、2、3、4、5、6、8、7**（Task 8 提前在 Task 7 之前做了）。
- Task 1 共享契约：`packages/shared/src/meeting.ts`（MeetingSpeaker / MeetingSpeakerGuess / MeetingSpeakerVoiceSuggestion / MeetingVoiceProfile / MeetingSpeakerDisplayMode / MeetingRecord.speakerAnonymous / MeetingDetail.speakers?）、`meeting-settings.ts`（speakerGuessEnabled 默认 true、speakerDisplayMode 默认 "name"、echoDedupeEnabled 默认 true、incrementalSummaryEnabled 默认 false、autoEndEnabled 默认 true、language?）、`meeting-speakers.ts`（formatMeetingSpeakerName / formatMeetingSegmentSpeaker / isSubstantiveSpeechText / buildSpeakerNameGuessPrompt / parseSpeakerNameGuessOutput / resolveSpeakerRoot / speakerNumberFromId）、`validationAppSettings.ts` 的 meetingSettingsSchema 已补 6 字段、测试 `packages/shared/test/meetingSpeakers.test.ts`。
- Task 2 voiceEngine：CAM++ 声纹模型资产 `VOICE_ENGINE_SPEAKER_ASSET`（relativePath `models/speaker/campplus.onnx`，size 28_281_139，sha256 e6af4d4c...）、`buildSpeakerModelCandidates`、`VoiceEngineManager.speakerReady()` / `embedSpeaker(samples, 16000)`（L2 归一化；<0.5s/模型缺失返回 null）、`VoiceEngineStatus.speakerReady`、进度 phase 加 "speaker"；`VoiceEngineStatusPayload` 加 `speakerReady: boolean`。
- Task 3 纯模块：`packages/desktop/src/main/meeting/meetingSpeakerClusterer.ts`（SpeakerClusterer、normalizeEmbedding、cosineSimilarity、SPEAKER_SHOWN_AFTER=2 等；label 输入要求已 L2 归一化）、`meetingEchoGate.ts`（isEchoDuplicate / findRecentEcho）。
- Task 4 `meetingSession.ts`：共享活跃时钟时间轴对齐、remote 段声纹聚类写 `remote-${cluster+1}`（达到 2 个实质句或 onSpeakerCreated 返回 {named:true} 才带 speaker）、onSpeakerFold、local 回声去重、onSpeakerCreated 包 try/catch。
- Task 5 `meetingStore*`：`meeting_speakers`（含 centroid_json、voice_suggestion_json、guess_json）+ `meeting_speaker_ops` 撤销栈；拆出 `meetingSpeakerStore.ts` / `meetingSpeakerUndo.ts`；方法：listSpeakers / ensureSpeaker / renameSpeaker / mergeSpeakers(..., {recordUndo?}) / assignSegmentSpeaker / saveSpeakerGuess / rejectSpeakerGuess / setSpeakerVoice / setSpeakerCentroid / getSpeakerCentroid / updateSegment / removeSegment / undoLastSpeakerOp；updateMeeting patch 支持 speakerAnonymous；appendSegment 自动 ensureSpeaker；get() 带 speakers。
- Task 6 `meetingVoiceLibrary.ts`：本地声纹库（JSON `<数据目录>/meeting-voice-library.json`，只存向量）；`MeetingVoiceLibrary`（list/enroll/rename/remove/find）、`findVoiceMatch`、`matchVoiceLibrary`（auto 0.62/margin 0.05，suggest 0.55/margin 0.08；auto 命中 suggest=null；单候选 second=0）。
- Task 8 shared 消费：`buildMeetingTranscript(segments, options?)`、`buildMeetingSummaryPrompt({..., speakerOptions?})`、`buildMeetingExportMarkdown/Html` 用 `formatMeetingSegmentSpeaker`（读 detail.speakers 与 meeting.speakerAnonymous）、新增 `buildMeetingSrt(detail)` / `buildMeetingVtt(detail)`。
- Task 7 IPC：`channels.ts` 新增 14 条会议说话人/声纹库/逐字稿/自动结束通道（含 MeetingSegmentRemove）、`platform.ts` 新 PlatformApi 方法与 meetingUpdate.speakerAnonymous、meetingExport format 加 "srt"|"vtt"、`meeting.ts` MeetingCaptureEvent 加 `{kind:"autoEnd",deadlineMs}` 与 `{kind:"autoEndCancelled"}`、preload 绑定、`desktopMeetingPlatform.ts`（新拆）、`meetingSpeakerIpc.ts`（新文件，handler 注册 + 会话声纹选项组装：onSpeakerCreated 声纹库匹配、onSpeakerFold 用 `{recordUndo:false}`、RegisterVoice/UseSuggestion 等）、`meetingResources.ts` 加 `voiceLibraryFor()`、`meetingExportService.ts` 支持 srt/vtt、`registerMeetingIpc` 新增可选 `cancelAutoEnd` 参数（当前未注入 = no-op）。

**下一步：Task 9**（按顺序做 9 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17 → 18）。每个 Task 的 brief 已切好，位于：
D:\projects\Quin\quin-work\.superpowers\sdd\meeting-speaker-task-<N>-brief.md（N = 9..18；含完整任务文本与全局约束）
实施报告写到 D:\projects\Quin\quin-work\.superpowers\sdd\meeting-speaker-task-<N>-report.md，完成并复核通过后在 progress.md 追加一行；每个 Task 派 implementer 子代理（指定 model），再派 reviewer 子代理读改动文件复核（无 git，无 diff 包），Critical/Important 问题派 fix 子代理并复评。

## 二、剩余 Task 的关键交接（新会话必须知道）

- Task 9：`meetingSpeakerPalette.ts`（tones: bg-warning/text-warning、bg-success/text-success、bg-primary/text-primary、bg-destructive/text-destructive；speakerToneOf(number)、speakerInitial(name)）、`MeetingSpeakerLabelMenu.tsx`、改 `MeetingSubtitles.tsx`（local→meeting.source.local；remote 无 speaker→meeting.source.remote；有 speaker→`formatMeetingSpeakerName(speakers, speaker, displayMode, anonymous)` 用 `meeting.speaker.remoteLabel` 前缀），`MeetingMainView` 传 speakers/匿名/displayMode（从 `useSettings()` + `normalizeMeetingSettings(settings?.meeting)` 取，同 MeetingSettingsSection 口径）及回调。UI 测试写法参考 `packages/ui/test/meetingMainView.test.tsx`（mock `@/hooks/usePlatform.js`、`@/hooks/useSettingService.js`、`@/i18n/IntlProvider.js`）。**新增 i18n 键在 Task 17 才统一补 10 个 locale**（测试里 mock 掉所以不阻塞；键清单见计划 Task 17）。
- Task 10：`meetingSpeakerGuess.ts`（runSpeakerNameGuess，用现有 `generateWorkspaceText`；注意 `querySource` 若类型受限则复用 "meeting_summary" 并注释）、`MeetingSpeakerManager.tsx`（新建文件以此名为准）、`MeetingSummaryPanel` 的 tab 联合加 "speakers"、`MeetingDetailHeader` 的 MeetingPanelTab、`MeetingMainView` 结束后自动猜名（settings.speakerGuessEnabled）。**同时把 Task 8 交接项做完：`MeetingSummaryPanel` 给 `buildMeetingSummaryPrompt` 传 `speakerOptions`（speakers + anonymous），`MeetingAskPanel` 给 `buildMeetingTranscript` 传 `speakerOptions`（需要把 speakers/anonymous props 从 MeetingMainView → MeetingSummaryPanel → MeetingAskPanel 透传）。**
- Task 11：MeetingMainView 回调接 platform 方法（assignSegment / renameSpeaker / mergeSpeaker / rejectGuess / editSegment / removeSegment / undo / toggleAnonymous / registerVoice / useSuggestion）。
- Task 12：MeetingSettingsSection 新 7 行（micDeviceId 用 `useAudioInputDevices`，参考 VoiceSettingsSection.tsx:62-100；language 选 auto/zh/en/ja/ko/yue；speakerDisplayMode；speakerGuessEnabled；echoDedupeEnabled；autoEndEnabled；incrementalSummaryEnabled）＋ Provider start/resume 传 language。注意 `save({micDeviceId: ""})` 清除语义要在测试里验证。
- Task 13：挂断自动结束 loop（`meetingAutoEndLoop.ts`，`detect({ignoreEnabled:true})` 需给 MeetingDetector.detect 加选项；仅 everSeen（检测命中过）的会议才触发；30s 宽限；onGraceStart 广播 autoEnd 事件，onGraceCancel 广播 autoEndCancelled，onExpire → stopActive）。**注意：`registerMeetingIpc` 已有 `cancelAutoEnd` 可选参数注入点（在 `packages/desktop/src/main/meetingIpc.ts`），Task 13 要把它接上；`MeetingAutoEndCancel` handler 已在 meetingSpeakerIpc.ts 注册，调 cancelAutoEnd。** 同时需要在 main 的 `registerMeetingIpc` 调用点（grep 其调用处，如 `packages/desktop/src/main/index.ts`）或 meetingIpc 内部构造 loop 并传入 cancel 回调。Provider 收到 `autoEnd` 事件 → toast「×秒后自动结束」+「继续记录」按钮 → `platform.meetingAutoEndCancel({meetingId})`。
- Task 14：检测窗口标题（MeetingDetectionHit 增 windowTitle?、parseMeetingWindowEntries、onMeetingDetected payload 加 windowTitle?）、MeetingStart 无 title 且有 sourceApp → `${sourceApp} 会议 ${localeTime}`、MeetingDetailHeader 标题可编辑（onRenameTitle → platform.meetingUpdate + reload + loadDetail）。
- Task 15：MeetingDetailHeader 导出菜单加 srt/vtt（onExport 类型放宽 5 种），MeetingMainView 同步。i18n 键 `meeting.export.srt` / `meeting.export.vtt`（Task 17 补）。
- Task 16：增量纪要（shared 加 `buildMeetingIncrementalSummaryPrompt` 或就地构建；MeetingSummaryPanel 新 props recordingActive/incrementalSummaryEnabled，60s 定时器 + fake timers 测试；MeetingMainView 传 props 并允许录制中生成）。
- Task 17：10 个 locale 补键（清单见计划 Task 17）；`packages/ui/src/i18n/locales/*.ts` 是 TS 键值对象文件。
- Task 18：最终验证（受影响单测；`npx tsc -p packages/desktop/tsconfig.main.json --noEmit` 对照基线；`pnpm exec tsc -b packages/shared`；注意：**改 preload 后需 `pnpm exec tsc -b packages/desktop/tsconfig.preload.json` 刷新 `packages/desktop/out/preload` 声明产物，否则 renderer 类型检查看不到新方法**；oxlint；再派一个 final whole-branch reviewer（opus）读所有改动文件做整体评审，然后向用户汇报手工验收清单）。
- 此前 minor 待观察项（最终评审时决定是否修的）：声纹库自动匹配会写两条撤销项（setSpeakerVoice+saveSpeakerGuess），用户撤销一次可能只剩一半；`meetingStore.ts:152/161` 双重 `as unknown as unknown`；`getSpeakerCentroid` catch 无日志；SRT/VTT 末块无尾随换行、VTT 文本未转义 `<`；`normalizeEmbedding` 对 NaN 不返回 null；声音库 `rename` 不检查同名冲突。

## 三、会议方案的已拍板结论（已执行，仅备查）

方案 A P0+P1 全部；LLM 猜名默认开启可关闭；跨会议声纹库做且仅本地存储（不进云同步）；方案 B（会议软件参会人面板集成）完全不做；声纹模型 CAM++。

## 四、之后还要做：数据导入改造（尚未写实施计划）

先读提案：D:\projects\Quin\quin-work\docs\superpowers\specs\2026-12-22-data-import-revamp-proposal.md
参考：C:\Users\Aut-Design\rea_analysis\Qoder-CN-数据导入页-实现分析与复刻指南.md
Reasonix 源数据包：C:\Users\Aut-Design\Desktop\DeepSeek-Reasonix-studio-v2.61.0\DeepSeek-Reasonix-studio-v2.61.0

用户已拍板（提案 §8 全部已答）：
1. 「项目」类目：独立 checkbox 类目，仅登记/创建工作区入口（复用已有、不存在则新建），不复制磁盘文件。
2. Reasonix 显示名：`Reasonix`，图标用蓝色 R 字标（本地 SVG，不走远端）。
3. 定时任务映射：精确映射 —— `at` → 一次性（recurring=false, maxRuns=1）；`everySec ≥ 60` → minute 间隔（向上取整到分钟）；`< 60` 秒或无法表达则跳过并计数；不迁移 grant/confirmed/budget；导入后为暂停态。
4. `.env` / OAuth token 等密钥默认全部排除，导入后由用户重新填写/授权。
5. P2 范围：本期一并调研并实现 WorkBuddy、Codex 等其它来源的其它类目，包括 Quin Work 现在已支持的所有其它 Agent 的一起做，只是新增了 Reasonix 来源。

下一步：先凭提案 + 代码调研用 superpowers:writing-plans 写数据导入的实施计划（写到 docs/superpowers/plans/），给用户审核后再按 subagent-driven-development 执行。

## 五、通用要求

- 全程简体中文；文件操作完整绝对 Windows 路径；禁止任何 git 操作。
- 改动后跑受影响单测（`pnpm exec vitest run <files>`）+ `pnpm exec oxlint <files>` + 相关 tsc；新代码中文注释；不写 console.log。
- 不重复已完成的 Task 1-8；先读 progress.md 与各 brief 再动手。
- 发版前记得提醒用户先创建 `release-notes/<version>.md`（仅未来打 tag 时相关）。
```
