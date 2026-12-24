# 会议助手远端说话人识别（方案 A：P0 + P1）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把会议助手的「本机 / 远端」两标签升级为「本机 / 远端 · 发言人 N（可改名）」：本地 CAM++ 声纹在线聚类 + 手动改名/合并/改派/撤销 + LLM 带证据猜名 + 回声去重 + 时间轴对齐（P0），并完成跨会议声纹库、挂断自动结束、逐字稿编辑、说话人管理面板、显示模式、SRT/VTT 导出、增量纪要、麦克风/语言设置、标题自动与可编辑（P1）。

**Architecture:** 声纹模型加入现有 `voiceEngine` 资产（CAM++，28 MB，HF/GitHub + hf-mirror）；`MeetingSession` 在识别队列里对 remote 段抽声纹，用纯模块 `SpeakerClusterer`（对齐 huiyi `VoiceClusterer`：join/startNew 0.55、实质句 ≥2 句才显示、散簇折叠）在线聚类，把稳定键 `remote-N` 写入 `MeetingSegment.speaker`；会话独立表 `meeting_speakers` 存命名/合并/猜名/声纹库关联，`meeting_speaker_ops` 存可撤销操作；展示名由 `@quin/shared` 的纯函数 `formatMeetingSegmentSpeaker` 统一解析（字幕/纪要/导出/追问共用）；声纹库是本地 `meeting-voice-library.json`（只存向量，不落音频）；LLM 猜名在 renderer 用现有 `workspace/generateText` 完成，main 只校验落库。

**Tech Stack:** TypeScript pnpm workspace、Vitest、node:test（shared 个别文件）、Electron main/preload、React + Quin UI 组件、sherpa-onnx-node@2.0.4（`SpeakerEmbeddingExtractor` / `OnlineStream`）、oxlint。

## Global Constraints

- **禁止任何 git 操作**（不建分支、不提交、不 stash、不 reset、不跑 git status）。计划里没有 Commit 步骤；每个任务以测试/类型检查通过为完成标志。
- 全程简体中文；新增代码注释一律中文；变量名/API 名保留英文。
- 文件操作一律用完整绝对 Windows 路径（如 `D:\projects\Quin\quin-work\packages\shared\src\meeting.ts`）。
- 改动文件最小化：不回退工作区里已有未提交改动（快捷键统一 shortcutBindings、WorkBuddy 图标、推荐图标本地化等）。
- 不写 `console.log`；日志走 `logger`。
- 测试命令在仓库根 `D:\projects\Quin\quin-work` 执行：
  - 单测：`pnpm exec vitest run <测试文件...>`
  - 主进程类型检查：`npx tsc -p packages/desktop/tsconfig.main.json --noEmit`（该配置有 6 个既有基线错误，只要求不新增）
  - 根类型检查：`pnpm typecheck`（耗时较长，最终验证任务再跑）
  - lint：`pnpm exec oxlint <改动文件...>`
- 隐私硬约束：音频**不落盘**；声纹向量只写本地数据目录（`meeting-voice-library.json`），不进任何云同步；登记声纹必须用户在 UI 上确认。
- 既有约定：`MeetingAssistantProvider` 必须常驻；会议页在 `isWebRemoteControlShell` 下隐藏；会议页不渲染 `MainViewHeader`（`shouldRenderMainViewHeader` 已排除 meeting）。
- i18n 键改动必须同步 10 个 locale（`packages/ui/src/i18n/locales/{zh-CN,en-US,es-ES,hi-IN,id-ID,ja-JP,ko-KR,pt-BR,ru-RU,tr-TR}.ts`）。
- 进度账本：`D:\projects\Quin\quin-work\.superpowers\sdd\progress.md`，每完成一个 Task 追加一行。

## 文件结构

| 文件 | 责任 | 动作 |
| --- | --- | --- |
| `packages/shared/src/meeting.ts` | `MeetingSpeaker`、`MeetingSpeakerGuess`、`MeetingVoiceProfile`、`MeetingSpeakerDisplayMode`、`MeetingRecord.speakerAnonymous/displayMode`、`MeetingDetail.speakers?` | 修改 |
| `packages/shared/src/meeting-settings.ts` | 新设置项 `speakerGuessEnabled`/`speakerDisplayMode`/`echoDedupeEnabled`/`incrementalSummaryEnabled`/`autoEndEnabled`/`language` + 默认与归一化 | 修改 |
| `packages/shared/src/meeting-speakers.ts` | 说话人标签纯函数、实质句判定、猜名 prompt/解析 | **新建** |
| `packages/shared/src/voice-engine.ts` | `VoiceEngineStatusPayload.speakerReady`、进度 phase 加 `"speaker"` | 修改 |
| `packages/shared/src/channels.ts` | 新增会议说话人/声纹库/逐字稿/自动结束通道 | 修改 |
| `packages/shared/src/platform.ts` | 新 PlatformApi 方法、导出格式扩展 srt/vtt | 修改 |
| `packages/shared/src/index.ts` | 导出 `meeting-speakers.ts` 符号 | 修改 |
| `packages/shared/src/meeting-summary.ts` | `buildMeetingTranscript`/`buildMeetingSummaryPrompt` 消费说话人标签 | 修改 |
| `packages/shared/src/meeting-export.ts` | MD/HTML 标签 + `buildMeetingSrt`/`buildMeetingVtt` | 修改 |
| `packages/desktop/src/main/voiceEngine/voiceEngineAssets.ts` | CAM++ 资产与候选源 | 修改 |
| `packages/desktop/src/main/voiceEngine/voiceEngineDownload.ts` | 进度 phase 加 `"speaker"` | 修改 |
| `packages/desktop/src/main/voiceEngine/engineManager.ts` | 下载含声纹模型、`speakerReady()`、`embedSpeaker()` | 修改 |
| `packages/desktop/src/main/meeting/meetingSpeakerClusterer.ts` | 在线聚类纯模块 | **新建** |
| `packages/desktop/src/main/meeting/meetingEchoGate.ts` | 文本级回声去重纯模块 | **新建** |
| `packages/desktop/src/main/meeting/meetingSession.ts` | 共享时间轴、聚类接入、回声去重、回调 | 修改 |
| `packages/desktop/src/main/meeting/meetingStoreDatabase.ts` | 新表 `meeting_speakers`/`meeting_speaker_ops`、旧库迁移列 | 修改 |
| `packages/desktop/src/main/meeting/meetingStoreModel.ts` | `MeetingSpeaker` 行映射 | 修改 |
| `packages/desktop/src/main/meeting/meetingStore.ts` | 说话人 CRUD/合并/改派/猜名/编辑删除/撤销/匿名 | 修改 |
| `packages/desktop/src/main/meeting/meetingVoiceLibrary.ts` | 本地声纹库 | **新建** |
| `packages/desktop/src/main/meetingResources.ts` | 声纹库资源 | 修改 |
| `packages/desktop/src/main/meetingIpc.ts` | 新 IPC、声纹接线、导出 srt/vtt | 修改 |
| `packages/desktop/src/main/meetingExportService.ts` | srt/vtt 写文件 | 修改 |
| `packages/desktop/src/main/meeting/meetingDetection.ts` | `detect({ ignoreEnabled })` 与窗口标题 | 修改 |
| `packages/desktop/src/main/meetingAutoEndLoop.ts` | 挂断 30 s 宽限自动结束 | **新建** |
| `packages/desktop/src/preload/index.ts` | 新通道绑定 | 修改 |
| `packages/ui/src/v4/meeting/MeetingSubtitles.tsx` | 说话人标签/配色/首字/标签菜单入口 | 修改 |
| `packages/ui/src/v4/meeting/MeetingSpeakerLabelMenu.tsx` | 改名/合并/改派/否决猜名浮层 | **新建** |
| `packages/ui/src/v4/meeting/MeetingSpeakerManager.tsx` | 说话人管理面板（含声纹库登记/撤销/猜名） | **新建** |
| `packages/ui/src/v4/meeting/meetingSpeakerPalette.ts` | 说话人配色/首字工具 | **新建** |
| `packages/ui/src/v4/meeting/meetingSpeakerGuess.ts` | renderer 侧猜名运行器（调用 generateWorkspaceText） | **新建** |
| `packages/ui/src/v4/meeting/MeetingMainView.tsx` | 接线 speakers/匿名/猜名/增量纪要/标题编辑 | 修改 |
| `packages/ui/src/v4/meeting/MeetingDetailHeader.tsx` | 标题可编辑、导出 srt/vtt | 修改 |
| `packages/ui/src/v4/meeting/MeetingSummaryPanel.tsx` | 新「说话人」tab、增量纪要 | 修改 |
| `packages/ui/src/v4/meeting/MeetingAssistantProvider.tsx` | 自动结束事件、语言/设备设置 | 修改 |
| `packages/ui/src/settings/MeetingSettingsSection.tsx` | 新设置行 | 修改 |
| `packages/ui/src/i18n/locales/*.ts` | 新增键（10 个） | 修改 |

---

### Task 1: 共享契约 + 说话人纯函数

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\meeting.ts`
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\meeting-settings.ts`
- Create: `D:\projects\Quin\quin-work\packages\shared\src\meeting-speakers.ts`
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\index.ts`（补导出）
- Test: `D:\projects\Quin\quin-work\packages\shared\test\meetingSpeakers.test.ts`（新建，vitest）

**Interfaces:**
- Produces:
  - `type MeetingSpeakerDisplayMode = "name" | "name-number" | "number"`
  - `interface MeetingSpeaker { meetingId; speakerId; source; number; name?; mergedInto?; guess?; voiceId?; voiceSuggestion?; createdAtMs }`
  - `interface MeetingSpeakerGuess { name; evidence; segmentId?; guessedAtMs; rejectedAtMs? }`
  - `interface MeetingSpeakerVoiceSuggestion { voiceId; name; similarity }`
  - `interface MeetingVoiceProfile { id; name; embedding: number[]; samples; updatedAtMs }`
  - `MeetingRecord` 增 `speakerAnonymous?: boolean`；`MeetingDetail` 增 `speakers?: MeetingSpeaker[]`
  - `MeetingSettings` 增 `speakerGuessEnabled: boolean`（默认 true）、`speakerDisplayMode: MeetingSpeakerDisplayMode`（默认 `"name"`）、`echoDedupeEnabled: boolean`（默认 true）、`incrementalSummaryEnabled: boolean`（默认 false）、`autoEndEnabled: boolean`（默认 true）、`language?: string`
  - `MEETING_SPEAKER_DISPLAY_MODES`
  - `isSubstantiveSpeechText(text): boolean`、`speakerNumberFromId(id): number | undefined`、`resolveSpeakerRoot(speakers, speakerId): string`、`formatMeetingSpeakerName(speakers, speakerId, displayMode?, anonymous?): string`、`formatMeetingSegmentSpeaker(segment, options?): string`、`buildSpeakerNameGuessPrompt({segments, speakers}): string`、`parseSpeakerNameGuessOutput(text, {segments, speakers}): ParsedSpeakerNameGuess[]`

- [ ] **Step 1: 改 `meeting.ts`**

在 `MeetingSegment` 的 `speaker` 注释改为：`/** 说话人键（远端 `remote-N`，本机不写）：展示名用 meeting-speakers.ts 解析。 */`。在 `MeetingRecord` 的 `language` 字段后加：

```ts
  /** 本场匿名：忽略姓名，只显示「发言人 N」。 */
  speakerAnonymous?: boolean;
```

在 `MeetingDetail` 加：

```ts
  /** 说话人注册表（旧数据可为空）。 */
  speakers?: MeetingSpeaker[];
```

文件末尾追加（并在 `packages/shared/src/index.ts` 里 `export * from "./meeting-speakers.js";`）：

```ts
/** 说话人显示模式（对齐 huiyi）：姓名 / 姓名（发言人 N）/ 仅编号。 */
export type MeetingSpeakerDisplayMode = "name" | "name-number" | "number";
export const MEETING_SPEAKER_DISPLAY_MODES: readonly MeetingSpeakerDisplayMode[] = [
  "name",
  "name-number",
  "number",
];

/** LLM 猜名建议（带证据；可被用户否决；用户手填 name 优先）。 */
export interface MeetingSpeakerGuess {
  name: string;
  /** 证据原文（截断 120 字）。 */
  evidence: string;
  segmentId?: string;
  guessedAtMs: number;
  rejectedAtMs?: number;
}

/** 声纹库「建议匹配」（第二档阈值）：UI 提示「像声纹库里的 XX」，需用户点「是 TA」才采用。 */
export interface MeetingSpeakerVoiceSuggestion {
  voiceId: string;
  name: string;
  similarity: number;
}

/** 一场会议内的说话人（stable key = speakerId，展示编号 number 永不改变）。 */
export interface MeetingSpeaker {
  meetingId: string;
  speakerId: string;
  source: MeetingAudioSource;
  number: number;
  /** 用户手动命名（最高优先级）。 */
  name?: string;
  /** 合并进的目标 speakerId（解析时跟随到根）。 */
  mergedInto?: string;
  guess?: MeetingSpeakerGuess;
  /** 声纹库条目 id（「记住这个声音」/ 自动匹配后填写）。 */
  voiceId?: string;
  voiceSuggestion?: MeetingSpeakerVoiceSuggestion;
  createdAtMs: number;
}

/** 跨会议声纹库条目（只存归一化向量，绝不存音频）。 */
export interface MeetingVoiceProfile {
  id: string;
  name: string;
  embedding: number[];
  samples: number;
  updatedAtMs: number;
}
```

- [ ] **Step 2: 改 `meeting-settings.ts`**

`MeetingSettings` 接口在 `micDeviceId?: string;` 前后追加字段（沿用中文注释）：

```ts
  /** 是否用当前主模型从对话线索猜远端说话人姓名（只发文本；默认开）。 */
  speakerGuessEnabled: boolean;
  /** 说话人显示模式（默认 name）。 */
  speakerDisplayMode: MeetingSpeakerDisplayMode;
  /** 麦克风路回声去重（文本近似）：外放时丢弃重复的本机句（默认开）。 */
  echoDedupeEnabled: boolean;
  /** 录制中定时刷新纪要（默认关）。 */
  incrementalSummaryEnabled: boolean;
  /** 会议应用挂断 30 秒宽限后自动结束（默认开）。 */
  autoEndEnabled: boolean;
  /** 识别语言提示；缺省自动。 */
  language?: string;
```

import 处引入 `type MeetingSpeakerDisplayMode`。`defaultMeetingSettings()` 返回值加：

```ts
    speakerGuessEnabled: true,
    speakerDisplayMode: "name",
    echoDedupeEnabled: true,
    incrementalSummaryEnabled: false,
    autoEndEnabled: true,
```

`normalizeMeetingSettings` 的 `return { ... }` 里加（helper 已存在 `nonEmpty`）：

```ts
    speakerGuessEnabled:
      typeof raw["speakerGuessEnabled"] === "boolean"
        ? raw["speakerGuessEnabled"]
        : defaults.speakerGuessEnabled,
    speakerDisplayMode: (MEETING_SPEAKER_DISPLAY_MODES as readonly string[]).includes(
      raw["speakerDisplayMode"] as string,
    )
      ? (raw["speakerDisplayMode"] as MeetingSpeakerDisplayMode)
      : defaults.speakerDisplayMode,
    echoDedupeEnabled:
      typeof raw["echoDedupeEnabled"] === "boolean"
        ? raw["echoDedupeEnabled"]
        : defaults.echoDedupeEnabled,
    incrementalSummaryEnabled:
      typeof raw["incrementalSummaryEnabled"] === "boolean"
        ? raw["incrementalSummaryEnabled"]
        : defaults.incrementalSummaryEnabled,
    autoEndEnabled:
      typeof raw["autoEndEnabled"] === "boolean" ? raw["autoEndEnabled"] : defaults.autoEndEnabled,
    ...(nonEmpty(typeof raw["language"] === "string" ? raw["language"] : undefined)
      ? { language: nonEmpty(raw["language"] as string)! }
      : {}),
```

- [ ] **Step 3: 新建 `meeting-speakers.ts`**（完整代码）

```ts
import type {
  MeetingSegment,
  MeetingSpeaker,
  MeetingSpeakerDisplayMode,
} from "./meeting.js";

/**
 * 远端说话人的展示名与猜名纯函数。
 *
 * 纪律：存储里只放稳定键（`remote-N`）与用户/LLM 给的姓名；显示名在读取时实时解析，
 * 所以改名/合并/改匿名后字幕、纪要、导出、追问立即跟随，不改历史文本。
 */

export const MEETING_SPEAKER_NUMBER_PREFIX = "发言人";
export const MEETING_SPEAKER_REMOTE_PREFIX = "远端";

/** 一句话够长到能认声音：≥3 个含字母的词，或 ≥4 个 CJK 字符（对齐 huiyi SpeakerLabels.Substantive）。 */
export function isSubstantiveSpeechText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return false;
  const words = trimmed.split(/\s+/u).filter((word) => /\p{L}/u.test(word));
  if (words.length >= 3) return true;
  const cjk = trimmed.match(/[぀-ヿ一-鿿가-힯]/gu);
  return (cjk?.length ?? 0) >= 4;
}

/** 说话人键里的编号（`remote-3` → 3）；解析不出返回 undefined。 */
export function speakerNumberFromId(speakerId: string): number | undefined {
  const match = /-(\d+)$/u.exec(speakerId);
  if (!match) return undefined;
  const value = Number.parseInt(match[1]!, 10);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

/** 跟随 mergedInto 找到根说话人 id（防环）。 */
export function resolveSpeakerRoot(
  speakers: readonly MeetingSpeaker[],
  speakerId: string,
): string {
  const byId = new Map(speakers.map((speaker) => [speaker.speakerId, speaker]));
  let current = speakerId;
  const seen = new Set<string>([current]);
  for (;;) {
    const next = byId.get(current)?.mergedInto;
    if (!next || seen.has(next)) return current;
    seen.add(next);
    current = next;
  }
}

/** 生效姓名：手填 name > 未被否决的 guess；匿名时永远 undefined。 */
function effectiveSpeakerName(
  speakers: readonly MeetingSpeaker[] | undefined,
  rootId: string,
  anonymous: boolean,
): string | undefined {
  if (anonymous) return undefined;
  const speaker = speakers?.find((entry) => entry.speakerId === rootId);
  const manual = speaker?.name?.trim();
  if (manual) return manual;
  const guess = speaker?.guess;
  if (guess && guess.rejectedAtMs === undefined) {
    const name = guess.name.trim();
    if (name) return name;
  }
  return undefined;
}

/** 远端说话人显示名：姓名 / 姓名（发言人 N）/ 发言人 N；未填名字或匿名按编号。 */
export function formatMeetingSpeakerName(
  speakers: readonly MeetingSpeaker[] | undefined,
  speakerId: string,
  displayMode: MeetingSpeakerDisplayMode = "name",
  anonymous = false,
): string {
  const list = speakers ?? [];
  const rootId = resolveSpeakerRoot(list, speakerId);
  const speaker = list.find((entry) => entry.speakerId === rootId);
  const number = speaker?.number ?? speakerNumberFromId(rootId) ?? 1;
  const numbered = `${MEETING_SPEAKER_NUMBER_PREFIX} ${number}`;
  if (displayMode === "number") return numbered;
  const name = effectiveSpeakerName(list, rootId, anonymous);
  if (!name) return numbered;
  return displayMode === "name-number" ? `${name}（${numbered}）` : name;
}

export interface MeetingSpeakerLabelOptions {
  speakers?: readonly MeetingSpeaker[];
  displayMode?: MeetingSpeakerDisplayMode;
  anonymous?: boolean;
}

/** 片段标签（中文口径，纪要/导出/追问共用）：本机 / 远端 / 远端 · 张三。 */
export function formatMeetingSegmentSpeaker(
  segment: Pick<MeetingSegment, "source" | "speaker">,
  options: MeetingSpeakerLabelOptions = {},
): string {
  if (segment.source === "local") return "本机";
  if (!segment.speaker) return MEETING_SPEAKER_REMOTE_PREFIX;
  const name = formatMeetingSpeakerName(
    options.speakers,
    segment.speaker,
    options.displayMode ?? "name",
    options.anonymous ?? false,
  );
  return `${MEETING_SPEAKER_REMOTE_PREFIX} · ${name}`;
}

export interface ParsedSpeakerNameGuess {
  speakerId: string;
  name: string;
  evidence: string;
  segmentId?: string;
}

function remoteSegmentsByTime(segments: readonly MeetingSegment[]): MeetingSegment[] {
  return [...segments]
    .filter((segment) => segment.source === "remote")
    .sort((left, right) => left.startMs - right.startMs);
}

function formatOffset(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** LLM 猜名提示词：只发文本；要求 speaker 编号 + 证据行号（L3 = 转写里第 3 行远端句）。 */
export function buildSpeakerNameGuessPrompt(input: {
  segments: readonly MeetingSegment[];
  speakers: readonly MeetingSpeaker[];
}): string {
  const remote = remoteSegmentsByTime(input.segments);
  const lines = remote.map((segment, index) => {
    const who = segment.speaker
      ? formatMeetingSpeakerName(input.speakers, segment.speaker, "name")
      : "远端未识别";
    return `L${index + 1} [${formatOffset(segment.startMs)}] ${who}: ${segment.text}`;
  });
  const roots = input.speakers.filter((speaker) => !speaker.mergedInto);
  const known = roots
    .map((speaker) => `- ${speaker.number}：${speaker.name?.trim() || "未命名"}`)
    .join("\n");
  return [
    "你是会议记录助手。请只根据下面的转写文本，推断每位远端说话人的真实姓名。",
    "依据只能是对话中明确的自我介绍、相互称呼、主持人点名等线索；没有线索就不要猜。",
    "只输出 JSON，不要输出解释或 Markdown 代码块：",
    '{"guesses":[{"speaker":1,"name":"张三","evidenceLine":12}]}',
    "speaker 为说话人编号（整数）；name 为 1-24 个字的姓名；evidenceLine 为支持该判断的转写行号（L 后的数字）。",
    "已有姓名（含用户手填）的说话人不要输出；同一姓名不要分配给两个说话人。",
    "",
    "远端说话人：",
    known || "- （无）",
    "",
    "转写：",
    ...lines,
  ].join("\n");
}

/** 解析猜名输出（容错：围栏/前后缀 JSON）；证据行必须存在且是实质句，已手填名字的不覆盖。 */
export function parseSpeakerNameGuessOutput(
  text: string,
  input: { segments: readonly MeetingSegment[]; speakers: readonly MeetingSpeaker[] },
): ParsedSpeakerNameGuess[] {
  const remote = remoteSegmentsByTime(input.segments);
  const fenced = /```(?:json)?\s*([\s\S]*?)```/iu.exec(text)?.[1] ?? text;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(fenced.slice(start, end + 1));
  } catch {
    return [];
  }
  const rawGuesses = (parsed as { guesses?: unknown }).guesses;
  if (!Array.isArray(rawGuesses)) return [];
  const roots = input.speakers.filter((speaker) => !speaker.mergedInto);
  const usedSpeakers = new Set<string>();
  const takenNames = new Set<string>();
  const out: ParsedSpeakerNameGuess[] = [];
  for (const raw of rawGuesses) {
    if (typeof raw !== "object" || raw === null) continue;
    const entry = raw as Record<string, unknown>;
    const number = typeof entry["speaker"] === "number" ? Math.trunc(entry["speaker"]) : NaN;
    const name = typeof entry["name"] === "string" ? entry["name"].trim() : "";
    const line = typeof entry["evidenceLine"] === "number" ? Math.trunc(entry["evidenceLine"]) : NaN;
    if (!Number.isFinite(number) || name.length === 0 || name.length > 24) continue;
    const speaker = roots.find((item) => item.number === number);
    if (!speaker || usedSpeakers.has(speaker.speakerId)) continue;
    if (speaker.name?.trim()) continue;
    const nameKey = name.toLowerCase();
    if (takenNames.has(nameKey)) continue;
    const segment = Number.isFinite(line) ? remote[line - 1] : undefined;
    if (!segment || !isSubstantiveSpeechText(segment.text)) continue;
    usedSpeakers.add(speaker.speakerId);
    takenNames.add(nameKey);
    out.push({
      speakerId: speaker.speakerId,
      name,
      evidence: segment.text.slice(0, 120),
      ...(segment.id ? { segmentId: segment.id } : {}),
    });
  }
  return out;
}
```

- [ ] **Step 4: 写失败测试 `packages/shared/test/meetingSpeakers.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import type { MeetingSegment, MeetingSpeaker } from "../src/meeting.js";
import {
  buildSpeakerNameGuessPrompt,
  formatMeetingSegmentSpeaker,
  formatMeetingSpeakerName,
  isSubstantiveSpeechText,
  parseSpeakerNameGuessOutput,
  resolveSpeakerRoot,
} from "../src/meeting-speakers.js";
import { defaultMeetingSettings, normalizeMeetingSettings } from "../src/meeting-settings.js";

function speaker(partial: Partial<MeetingSpeaker> & { speakerId: string; number: number }): MeetingSpeaker {
  return { meetingId: "m1", source: "remote", createdAtMs: 1, ...partial };
}

function segment(partial: Partial<MeetingSegment> & { id: string }): MeetingSegment {
  return {
    meetingId: "m1",
    source: "remote",
    startMs: 0,
    endMs: 1_000,
    text: "大家好我是张三",
    createdAtMs: 1,
    ...partial,
  };
}

describe("会议说话人标签", () => {
  it("实质句判定：≥3 个英文词或 ≥4 个 CJK 字符", () => {
    expect(isSubstantiveSpeechText("好")).toBe(false);
    expect(isSubstantiveSpeechText("嗯 好的")).toBe(false);
    expect(isSubstantiveSpeechText("今天下午三点开会")).toBe(true);
    expect(isSubstantiveSpeechText("follow the agenda please")).toBe(true);
  });

  it("合并链解析到根；显示名支持三种模式与匿名", () => {
    const speakers = [
      speaker({ speakerId: "remote-1", number: 1, mergedInto: "remote-2" }),
      speaker({ speakerId: "remote-2", number: 2, name: "张三" }),
      speaker({ speakerId: "remote-3", number: 3 }),
    ];
    expect(resolveSpeakerRoot(speakers, "remote-1")).toBe("remote-2");
    expect(formatMeetingSpeakerName(speakers, "remote-1", "name")).toBe("张三");
    expect(formatMeetingSpeakerName(speakers, "remote-2", "name-number")).toBe("张三（发言人 2）");
    expect(formatMeetingSpeakerName(speakers, "remote-2", "number")).toBe("发言人 2");
    expect(formatMeetingSpeakerName(speakers, "remote-2", "name", true)).toBe("发言人 2");
    expect(formatMeetingSpeakerName(speakers, "remote-3", "name")).toBe("发言人 3");
    expect(formatMeetingSpeakerName(undefined, "remote-4", "name")).toBe("发言人 4");
  });

  it("猜名在未被否决时生效，被否决后退回编号", () => {
    const speakers = [
      speaker({
        speakerId: "remote-1",
        number: 1,
        guess: { name: "李四", evidence: "我是李四", guessedAtMs: 1 },
      }),
      speaker({
        speakerId: "remote-2",
        number: 2,
        guess: { name: "王五", evidence: "我是王五", guessedAtMs: 1, rejectedAtMs: 2 },
      }),
    ];
    expect(formatMeetingSpeakerName(speakers, "remote-1")).toBe("李四");
    expect(formatMeetingSpeakerName(speakers, "remote-2")).toBe("发言人 2");
  });

  it("片段标签：本机 / 远端 / 远端 · 姓名", () => {
    const speakers = [speaker({ speakerId: "remote-1", number: 1, name: "张三" })];
    expect(formatMeetingSegmentSpeaker({ source: "local" }, { speakers })).toBe("本机");
    expect(formatMeetingSegmentSpeaker({ source: "remote" }, { speakers })).toBe("远端");
    expect(formatMeetingSegmentSpeaker({ source: "remote", speaker: "remote-1" }, { speakers })).toBe(
      "远端 · 张三",
    );
  });

  it("猜名解析：容错围栏、验证证据行与实质句、不覆盖手填名、不重名", () => {
    const segments = [
      segment({ id: "s1", startMs: 0, text: "大家好" }),
      segment({ id: "s2", startMs: 2_000, text: "我是张三，今天由我主持", speaker: "remote-1" }),
      segment({ id: "s3", startMs: 4_000, text: "嗯", speaker: "remote-2" }),
    ];
    const speakers = [
      speaker({ speakerId: "remote-1", number: 1 }),
      speaker({ speakerId: "remote-2", number: 2 }),
      speaker({ speakerId: "remote-3", number: 3, name: "王五" }),
    ];
    const prompt = buildSpeakerNameGuessPrompt({ segments, speakers });
    expect(prompt).toContain("L2 [00:02] 发言人 1: 我是张三，今天由我主持");
    expect(prompt).toContain("- 3：王五");
    const parsed = parseSpeakerNameGuessOutput(
      '```json\n{"guesses":[{"speaker":1,"name":"张三","evidenceLine":2},{"speaker":2,"name":"赵六","evidenceLine":3},{"speaker":3,"name":"钱七","evidenceLine":2},{"speaker":1,"name":"孙八","evidenceLine":2}]}\n```',
      { segments, speakers },
    );
    expect(parsed).toEqual([
      { speakerId: "remote-1", name: "张三", evidence: "我是张三，今天由我主持", segmentId: "s2" },
    ]);
  });
});

describe("会议设置新字段", () => {
  it("默认值与归一化", () => {
    const defaults = defaultMeetingSettings();
    expect(defaults.speakerGuessEnabled).toBe(true);
    expect(defaults.speakerDisplayMode).toBe("name");
    expect(defaults.echoDedupeEnabled).toBe(true);
    expect(defaults.incrementalSummaryEnabled).toBe(false);
    expect(defaults.autoEndEnabled).toBe(true);
    const normalized = normalizeMeetingSettings({
      speakerDisplayMode: "bogus",
      language: "  zh  ",
      autoEndEnabled: false,
    });
    expect(normalized.speakerDisplayMode).toBe("name");
    expect(normalized.language).toBe("zh");
    expect(normalized.autoEndEnabled).toBe(false);
  });
});
```

- [ ] **Step 5: 运行**

Run: `pnpm exec vitest run packages/shared/test/meetingSpeakers.test.ts`
Expected: 先因 `meeting-speakers.ts` 不存在/导出缺失失败；实现后 PASS（6 passed）。
再跑既有：`pnpm exec vitest run packages/shared/test/appSettings.test.ts`（若存在会议设置断言需同步预期）。

---

### Task 2: 声纹模型（CAM++）接入 voiceEngine

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\voice-engine.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\voiceEngine\voiceEngineDownload.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\voiceEngine\voiceEngineAssets.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\voiceEngine\engineManager.ts`
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\voiceEngineManager.test.ts`（追加）

**Interfaces:**
- Produces:
  - `VOICE_ENGINE_SPEAKER_ASSET: { relativePath: "models/speaker/campplus.onnx"; name: "3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx"; size: 28_281_139; sha256: "e6af4d4c444f3dab01d991bb9b7d5af98eb979e329f6c8880a19d5553561ed25" }`
  - `buildSpeakerModelCandidates(file: string): string[]`（[GitHub release, hf-mirror]）
  - `VoiceEngineStatus.speakerReady: boolean`（`status()` 返回；不改变 `ready` 语义 —— `ready` 仍只代表 ASR 可用）
  - `VoiceEngineManager.speakerReady(): Promise<boolean>`
  - `VoiceEngineManager.embedSpeaker(samples: Float32Array, sampleRate?: number): Promise<Float32Array | null>`（16 kHz、0.5–20 s、L2 归一化）
  - `VoiceEngineProgress["phase"]` 与 `VoiceEngineProgressPayload["phase"]` 加 `"speaker"`

- [ ] **Step 1: 改类型**：`voice-engine.ts` 的 `VoiceEngineStatusPayload` 加 `speakerReady: boolean`；两个 `phase` union 改成 `"engine" | "model" | "vad" | "speaker"`。

- [ ] **Step 2: 资产**（`voiceEngineAssets.ts` 末尾追加）：

```ts
const HF_SPEAKER_MIRROR = "csukuangfj/speaker-embedding-models/resolve/main";
const SPEAKER_GITHUB_RELEASE =
  "https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models";

/**
 * 3D-Speaker CAM++ 声纹模型（Apache-2.0，约 28 MB），会议远端说话人聚类用。
 * 官方源是 k2-fsa GitHub release（文件名牵涉登记时的笔误 recongition，不得「修正」），
 * 镜像用 hf-mirror 上的同文件；大小与 SHA-256 取自 huiyi ModelStore（2026-11 重导出后的当前文件）。
 */
export const VOICE_ENGINE_SPEAKER_ASSET: VoiceEngineModelFile = {
  relativePath: "models/speaker/campplus.onnx",
  name: "3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx",
  size: 28_281_139,
  sha256: "e6af4d4c444f3dab01d991bb9b7d5af98eb979e329f6c8880a19d5553561ed25",
};

export function buildSpeakerModelCandidates(file: string): string[] {
  return [`${SPEAKER_GITHUB_RELEASE}/${file}`, `https://hf-mirror.com/${HF_SPEAKER_MIRROR}/${file}`];
}
```

- [ ] **Step 3: engineManager**：
  - import 追加 `VOICE_ENGINE_SPEAKER_ASSET, buildSpeakerModelCandidates` 并 re-export。
  - `VoiceEngineStatus` 加 `speakerReady: boolean;`。
  - `status()` 返回对象加 `speakerReady: await this.speakerReady(),`。
  - 新增：

```ts
  /** 声纹模型是否就绪（与 ASR `ready` 相互独立：旧用户升级后 ASR 仍可用）。 */
  async speakerReady(): Promise<boolean> {
    return isFileReady(
      join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
      VOICE_ENGINE_SPEAKER_ASSET,
    );
  }

  /** 抽取句级声纹（16 kHz 单声道 float32 → L2 归一化向量）；太短/未就绪/失败返回 null 由调用方降级。 */
  async embedSpeaker(samples: Float32Array, sampleRate = 16_000): Promise<Float32Array | null> {
    if (sampleRate !== 16_000) throw new Error(`声纹抽取只接受 16 kHz 音频（收到 ${sampleRate}）`);
    if (samples.length < 8_000) return null; // < 0.5 s 不足以认声音
    if (!(await this.speakerReady())) return null; // 模型未下载：静默降级（调用方负责提示一次）
    const clipped = samples.length > 320_000 ? samples.subarray(0, 320_000) : samples;
    const { createRequire } = await import("node:module");
    const requireFromRoot = createRequire(join(this.rootDir, "index.js"));
    const sherpa = requireFromRoot("sherpa-onnx-node") as SherpaModule;
    if (!this.speakerExtractor) {
      this.speakerExtractor = new sherpa.SpeakerEmbeddingExtractor({
        model: join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
        numThreads: 2,
        provider: "cpu",
        debug: 0,
      });
    }
    const stream = this.speakerExtractor.createStream();
    stream.acceptWaveform({ sampleRate: 16_000, samples: clipped });
    stream.inputFinished();
    if (!this.speakerExtractor.isReady(stream)) return null;
    const raw = this.speakerExtractor.compute(stream);
    let norm = 0;
    for (const value of raw) norm += value * value;
    if (norm <= 0) return null;
    const scale = 1 / Math.sqrt(norm);
    const out = new Float32Array(raw.length);
    for (let index = 0; index < raw.length; index += 1) out[index] = raw[index]! * scale;
    return out;
  }
```

  - 字段：`private speakerExtractor: SherpaSpeakerExtractor | undefined;`；`remove()` 里置 `undefined`；`download()` 在 VAD 之后追加：

```ts
    // 5) 声纹模型（CAM++，会议说话人聚类用）。
    await this.downloadVerifiedFile(
      buildSpeakerModelCandidates(VOICE_ENGINE_SPEAKER_ASSET.name),
      join(this.rootDir, VOICE_ENGINE_SPEAKER_ASSET.relativePath),
      VOICE_ENGINE_SPEAKER_ASSET,
      progress,
      "speaker",
      options.signal,
    );
```

  - 接口（文件底部）：

```ts
interface SherpaSpeakerStream {
  acceptWaveform(input: { sampleRate: number; samples: Float32Array }): void;
  inputFinished(): void;
}
interface SherpaSpeakerExtractor {
  createStream(): SherpaSpeakerStream;
  isReady(stream: SherpaSpeakerStream): boolean;
  compute(stream: SherpaSpeakerStream): Float32Array;
}
interface SherpaModule {
  OfflineRecognizer: new (config: Record<string, unknown>) => SherpaRecognizer;
  SpeakerEmbeddingExtractor: new (config: Record<string, unknown>) => SherpaSpeakerExtractor;
}
```

- [ ] **Step 4: 追加测试**（`voiceEngineManager.test.ts` 末尾）：

```ts
describe("声纹模型资产（CAM++）", () => {
  it("候选源：GitHub release 官方在前，hf-mirror 在后", () => {
    const candidates = buildSpeakerModelCandidates(VOICE_ENGINE_SPEAKER_ASSET.name);
    expect(candidates[0]).toBe(
      "https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx",
    );
    expect(candidates[1]).toBe(
      "https://hf-mirror.com/csukuangfj/speaker-embedding-models/resolve/main/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx",
    );
    expect(VOICE_ENGINE_SPEAKER_ASSET.size).toBe(28_281_139);
    expect(VOICE_ENGINE_SPEAKER_ASSET.relativePath).toBe("models/speaker/campplus.onnx");
  });

  it("embedSpeaker：太短返回 null；非 16 kHz 抛错；模型缺失返回 null", async () => {
    const root = await makeTempRoot();
    const manager = new VoiceEngineManager({ rootDir: root });
    expect(await manager.speakerReady()).toBe(false);
    await expect(manager.embedSpeaker(new Float32Array(16_000), 8_000)).rejects.toThrow("16 kHz");
    expect(await manager.embedSpeaker(new Float32Array(4_000))).toBeNull();
    expect(await manager.embedSpeaker(new Float32Array(16_000))).toBeNull();
  });
});
```

（import 处补 `buildSpeakerModelCandidates, VOICE_ENGINE_SPEAKER_ASSET`。）

- [ ] **Step 5: 运行**：`pnpm exec vitest run packages/desktop/test/voiceEngineManager.test.ts` → PASS。

---

### Task 3: 聚类器与回声门（纯模块）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingSpeakerClusterer.ts`
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingEchoGate.ts`
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\meetingSpeakerClusterer.test.ts`、`...\meetingEchoGate.test.ts`

**Interfaces:**
- Produces:
  - `SPEAKER_JOIN_THRESHOLD = 0.55`、`SPEAKER_NEW_MIN_SECONDS = 2.0`、`SPEAKER_STRAY_MAX_LINES = 3`、`SPEAKER_STRAY_QUIET_LINES = 10`、`SPEAKER_STRAY_MERGE_THRESHOLD = 0.55`、`SPEAKER_SHOWN_AFTER = 2`
  - `cosineSimilarity(a, b): number`
  - `class SpeakerClusterer { label(embedding: Float32Array, seconds: number): { cluster: number | null; folded: Array<{ from: number; into: number }> }; centroid(cluster: number): Float32Array | null; readonly clusterCount: number }`
  - `normalizeEmbedding(values: ArrayLike<number>): Float32Array | null`
  - `isEchoDuplicate(a: string, b: string): boolean`、`findRecentEcho(text: string, recent: readonly { text: string; startMs: number }[], startMs: number): boolean`
  - 阈值：`ECHO_SIMILARITY_THRESHOLD = 0.6`、`ECHO_TIME_WINDOW_MS = 15_000`、`ECHO_MIN_CHARS = 4`

- [ ] **Step 1: `meetingSpeakerClusterer.ts`**（对齐 huiyi `VoiceClusterer`：`Join=0.55`、长句 `≥2 s` 才开新簇、散簇 `≤3` 句且静默 `≥10` 句折叠到相近主簇 `≥0.55`；主簇之间永不自动合并）

```ts
/**
 * 远端说话人在线聚类（对齐 huiyi VoiceClusterer 的阈值与规则）。
 *
 * 规则：
 * - 与最近簇（按「和向量」余弦）≥ 0.55 → 归入该簇并累加；
 * - 否则只有「够长」（≥ 2 秒）的句子才开新簇，短句不建簇也不标注；
 * - 散簇（≤ 3 句且已静默 ≥ 10 句）若与某个主簇（> 3 句）相似 ≥ 0.55 → 折叠进主簇。
 * 主簇之间不会自动合并（两个真人簇中心也有 0.5–0.6 相似，合并必须由用户决定）。
 */

export const SPEAKER_JOIN_THRESHOLD = 0.55;
export const SPEAKER_NEW_MIN_SECONDS = 2.0;
export const SPEAKER_STRAY_MAX_LINES = 3;
export const SPEAKER_STRAY_QUIET_LINES = 10;
export const SPEAKER_STRAY_MERGE_THRESHOLD = 0.55;
/** 同一簇累计到这么多「实质句」后才在字幕里显示编号（对齐 huiyi SpeakerLabels.ShownAfter）。 */
export const SPEAKER_SHOWN_AFTER = 2;

export function cosineSimilarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < a.length; index += 1) {
    const x = a[index]!;
    const y = b[index]!;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator <= 1e-12 ? 0 : dot / denominator;
}

export function normalizeEmbedding(values: ArrayLike<number>): Float32Array | null {
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) sum += values[index]! * values[index]!;
  if (sum <= 0) return null;
  const scale = 1 / Math.sqrt(sum);
  const out = new Float32Array(values.length);
  for (let index = 0; index < values.length; index += 1) out[index] = values[index]! * scale;
  return out;
}

function lengthOf(values: ArrayLike<number>): number {
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) sum += values[index]! * values[index]!;
  return Math.sqrt(sum);
}

function dotOf(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0;
  for (let index = 0; index < a.length; index += 1) dot += a[index]! * b[index]!;
  return dot;
}

export interface SpeakerFold {
  from: number;
  into: number;
}

export interface SpeakerClusterLabel {
  cluster: number | null;
  folded: SpeakerFold[];
}

export class SpeakerClusterer {
  private readonly sums: Float32Array[] = [];
  private readonly counts: number[] = [];
  private readonly lastLine: number[] = [];
  private lineNo = 0;
  private readonly joinAt: number;
  private readonly strayMergeAt: number;

  constructor(options: { joinAt?: number; strayMergeAt?: number } = {}) {
    this.joinAt = options.joinAt ?? SPEAKER_JOIN_THRESHOLD;
    this.strayMergeAt = options.strayMergeAt ?? SPEAKER_STRAY_MERGE_THRESHOLD;
  }

  get clusterCount(): number {
    return this.sums.length;
  }

  centroid(cluster: number): Float32Array | null {
    const sum = this.sums[cluster];
    if (!sum || (this.counts[cluster] ?? 0) === 0) return null;
    return normalizeEmbedding(sum);
  }

  label(embedding: Float32Array, seconds: number): SpeakerClusterLabel {
    this.lineNo += 1;
    let best = -1;
    let bestSim = -Infinity;
    for (let index = 0; index < this.sums.length; index += 1) {
      const sum = this.sums[index]!;
      if (sum.length !== embedding.length) continue;
      const length = lengthOf(sum);
      if (length <= 1e-12) continue;
      const sim = dotOf(embedding, sum) / length; // embedding 已 L2 归一化
      if (sim > bestSim) {
        bestSim = sim;
        best = index;
      }
    }
    if (best >= 0 && bestSim >= this.joinAt) {
      const sum = this.sums[best]!;
      for (let index = 0; index < embedding.length; index += 1) sum[index] = sum[index]! + embedding[index]!;
      this.counts[best] = (this.counts[best] ?? 0) + 1;
      this.lastLine[best] = this.lineNo;
      return { cluster: best, folded: this.foldStrays() };
    }
    if (seconds >= SPEAKER_NEW_MIN_SECONDS) {
      this.sums.push(Float32Array.from(embedding));
      this.counts.push(1);
      this.lastLine.push(this.lineNo);
      return { cluster: this.sums.length - 1, folded: this.foldStrays() };
    }
    return { cluster: null, folded: this.foldStrays() };
  }

  /** 两簇直接合并（用户「改同名即合并」/折叠共用语义；这里只改聚类状态）。 */
  merge(from: number, into: number): void {
    if (from === into || from < 0 || into < 0 || from >= this.sums.length || into >= this.sums.length) return;
    const target = this.sums[into]!;
    const source = this.sums[from]!;
    if (target.length === source.length) {
      for (let index = 0; index < target.length; index += 1) target[index] = target[index]! + source[index]!;
    }
    this.sums[from] = new Float32Array(source.length); // 清空后永不再匹配
    this.counts[into] = (this.counts[into] ?? 0) + (this.counts[from] ?? 0);
    this.counts[from] = 0;
  }

  private foldStrays(): SpeakerFold[] {
    const folded: SpeakerFold[] = [];
    for (let stray = 0; stray < this.sums.length; stray += 1) {
      const count = this.counts[stray] ?? 0;
      if (count === 0 || count > SPEAKER_STRAY_MAX_LINES) continue;
      if (this.lineNo - (this.lastLine[stray] ?? 0) < SPEAKER_STRAY_QUIET_LINES) continue;
      let best = -1;
      let bestSim = -1;
      for (let main = 0; main < this.sums.length; main += 1) {
        if (main === stray || (this.counts[main] ?? 0) <= SPEAKER_STRAY_MAX_LINES) continue;
        const sim = cosineSimilarity(this.sums[stray]!, this.sums[main]!);
        if (sim > bestSim) {
          bestSim = sim;
          best = main;
        }
      }
      if (best < 0 || bestSim < this.strayMergeAt) continue;
      const from = stray;
      const into = best;
      this.merge(from, into);
      folded.push({ from, into });
    }
    return folded;
  }
}
```

- [ ] **Step 2: `meetingEchoGate.ts`**

```ts
/**
 * 麦克风路回声去重（文本级，对齐 huiyi 的 LCS 思路）。
 *
 * 外放时麦克风也会收到远端声音，同一句会出现 remote + local 两条。规则：
 * 字符级 LCS 相似度 `2*LCS/(|a|+|b|) ≥ 0.6`，且两句开始时间相差 ≤ 15 秒，视为回声，
 * 丢弃较晚到达的 local 句（保留 remote）。只比较去标点空白后的文本；过短句（< 4 字）不判重，
 * 避免把「嗯」「好的」这种应答误杀。
 */

export const ECHO_SIMILARITY_THRESHOLD = 0.6;
export const ECHO_TIME_WINDOW_MS = 15_000;
export const ECHO_MIN_CHARS = 4;
const MAX_COMPARE_CHARS = 240;

function normalizeForCompare(text: string): string {
  return text.replace(/[\s\p{P}\p{S}]+/gu, "").toLowerCase();
}

function lcsLength(a: string, b: string): number {
  const rows = a.length;
  const cols = b.length;
  let previous = new Uint16Array(cols + 1);
  let current = new Uint16Array(cols + 1);
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      current[j + 1] = a[i] === b[j] ? previous[j]! + 1 : Math.max(previous[j + 1]!, current[j]!);
    }
    [previous, current] = [current, previous];
    current.fill(0);
  }
  return previous[cols]!;
}

export function isEchoDuplicate(a: string, b: string): boolean {
  const left = normalizeForCompare(a).slice(0, MAX_COMPARE_CHARS);
  const right = normalizeForCompare(b).slice(0, MAX_COMPARE_CHARS);
  if (left.length < ECHO_MIN_CHARS || right.length < ECHO_MIN_CHARS) return false;
  const lcs = lcsLength(left, right);
  return (2 * lcs) / (left.length + right.length) >= ECHO_SIMILARITY_THRESHOLD;
}

export function findRecentEcho(
  text: string,
  recent: readonly { text: string; startMs: number }[],
  startMs: number,
): boolean {
  return recent.some(
    (entry) =>
      Math.abs(entry.startMs - startMs) <= ECHO_TIME_WINDOW_MS && isEchoDuplicate(text, entry.text),
  );
}
```

- [ ] **Step 3: 单测**（关键用例）：
  - clusterer：同向量句 3 次 → 同簇；低相似长句 ≥2 s → 新簇；<2 s 低相似句 → `cluster: null`；散簇（1 句）后连续 10 句主簇同向量 → `folded` 含 `{from, into}`；`centroid(i)` 单位向量。
  - echoGate：`"今天下午三点开会"` vs `"今天下午三点开会！"` → true；`"好的"` vs `"好的"` → false；时间差 > 15 s → false；完全不同 → false。

- [ ] **Step 4: 运行**：`pnpm exec vitest run packages/desktop/test/meetingSpeakerClusterer.test.ts packages/desktop/test/meetingEchoGate.test.ts` → PASS。

---

### Task 4: `MeetingSession` 集成（时间轴对齐、聚类、回声去重）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingSession.ts`
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\meetingSession.test.ts`（追加）

**Interfaces:**
- Consumes: Task 3 的 `SpeakerClusterer`、`findRecentEcho`、`normalizeEmbedding`、`SPEAKER_SHOWN_AFTER`、`isSubstantiveSpeechText`（shared）
- Produces（`MeetingSessionOptions` 新可选项）：
  - `embedSpeaker?: (samples: Float32Array, sampleRate: number) => Promise<Float32Array | null>`
  - `onSpeakerCreated?: (input: { speakerId: string; number: number; embedding: Float32Array }) => Promise<{ named?: boolean } | void> | { named?: boolean } | void`
  - `onSpeakerFold?: (fromSpeakerId: string, intoSpeakerId: string) => void`
  - `echoDedupe?: boolean`（默认 true）
  - `speakerClusterer?: SpeakerClusterer`（测试注入阈值）
- 行为变化：
  - **时间轴对齐**：`startMs/endMs` 统一换算到「共享活跃时钟」（按 `now()` 起算，暂停不计），两路起点不同也能对齐；`durationMs` 改为返回活跃时钟毫秒。
  - `feed()` / `end()` 里对每个 VAD 段先换算墙钟再入队。
  - 识别队列输出前：remote 段若 `embedSpeaker` 有结果 → `clusterer.label(embedding, seconds)`；`SpeakerClusterer` 簇号 → 键 `remote-${cluster+1}`；跟踪每簇实质句数，达到 `SPEAKER_SHOWN_AFTER`（或 `onSpeakerCreated` 返回 `named: true`）后片段才带 `speaker`；首次建簇调 `onSpeakerCreated`；折叠对调 `onSpeakerFold`。
  - local 段：若 `echoDedupe !== false` 且与最近 remote 段（≤15 s 窗口）回声重复 → 丢弃不发出；发的 remote 段记入窗口（最多 20 条）。

- [ ] **Step 1: 改 `MeetingSession`**。关键字段与实现：

```ts
  private readonly clusterer: SpeakerClusterer;
  private readonly speakerSubstantiveCounts = new Map<number, number>();
  private readonly shownClusters = new Set<number>();
  private readonly recentRemote: Array<{ text: string; startMs: number }> = [];
  /** 共享活跃时钟：录音中累计的墙钟毫秒（暂停不计）。 */
  private activeAccumMs = 0;
  private activeSinceClock: number | null;
```

构造函数：`this.activeSinceClock = this.now();`；`this.clusterer = options.speakerClusterer ?? new SpeakerClusterer();`

```ts
  /** 共享活跃时钟（毫秒）：从开始/恢复到现在的累计录音时间（暂停不推进）。 */
  private activeElapsedMs(): number {
    return (
      this.activeAccumMs +
      (this.activeSinceClock === null ? 0 : Math.max(0, this.now() - this.activeSinceClock))
    );
  }
```

`durationMs` 改为 `return this.activeElapsedMs();`。
`pause()`：`if (this.activeSinceClock !== null) { this.activeAccumMs += Math.max(0, this.now() - this.activeSinceClock); this.activeSinceClock = null; }`。
`resume()`：`if (this.activeSinceClock === null) this.activeSinceClock = this.now();`。

`feed(source, samples)`：
```ts
    this.lastFeedAtMs[source] = this.now();
    const vad = this.vads[source];
    const segments = vad.accept(samples);
    if (segments.length === 0) return;
    const shiftMs = this.activeElapsedMs() - vad.elapsedMs;
    for (const segment of segments) this.enqueueRecognition(source, segment, shiftMs);
```
`end()` 里两路 flush 同理：
```ts
      const vad = this.vads[source];
      const segments = vad.flush();
      const shiftMs = this.activeElapsedMs() - vad.elapsedMs;
      for (const segment of segments) this.enqueueRecognition(source, segment, shiftMs);
```

`enqueueRecognition(source, segment, shiftMs)`：时间戳 `const startMs = Math.max(0, Math.round(segment.startMs + shiftMs)); const endMs = Math.max(startMs + 20, Math.round(segment.endMs + shiftMs));`。识别出 text 后：

```ts
        if (text.length === 0) return;
        if (source === "local" && this.options.echoDedupe !== false) {
          if (findRecentEcho(text, this.recentRemote, startMs)) {
            logger.info?.("[meeting] 丢弃麦克风回声重复句", { startMs, chars: text.length });
            return;
          }
        }
        let speaker: string | undefined;
        if (source === "remote") {
          this.rememberRemote(text, startMs);
          speaker = await this.resolveSpeaker(segment.samples, startMs, endMs, text);
        }
        this.options.onSegment({
          id: this.idFactory(),
          meetingId: this.options.meetingId,
          source,
          startMs,
          endMs,
          text,
          ...(speaker ? { speaker } : {}),
          createdAtMs: this.now(),
        });
```

（`logger` 从 `../logger.js` 引入，不要用 console。）

```ts
  private rememberRemote(text: string, startMs: number): void {
    this.recentRemote.push({ text, startMs });
    if (this.recentRemote.length > 20) this.recentRemote.shift();
  }

  private async resolveSpeaker(
    samples: Float32Array,
    startMs: number,
    endMs: number,
    text: string,
  ): Promise<string | undefined> {
    const embed = this.options.embedSpeaker;
    if (!embed) return undefined;
    let embedding: Float32Array | null = null;
    try {
      const raw = await embed(samples, 16_000);
      embedding = raw ? normalizeEmbedding(raw) : null;
    } catch (error) {
      this.options.onError(error instanceof Error ? error.message : String(error));
      return undefined;
    }
    if (!embedding) return undefined;
    const seconds = Math.max(0, (endMs - startMs) / 1_000);
    const { cluster, folded } = this.clusterer.label(embedding, seconds);
    for (const pair of folded) {
      this.options.onSpeakerFold?.(`remote-${pair.from + 1}`, `remote-${pair.into + 1}`);
    }
    if (cluster === null) return undefined;
    if (!this.speakerCreated.has(cluster)) {
      this.speakerCreated.add(cluster);
      const result = await this.options.onSpeakerCreated?.({
        speakerId: `remote-${cluster + 1}`,
        number: cluster + 1,
        embedding: Float32Array.from(embedding),
      });
      if (result?.named) this.shownClusters.add(cluster);
    }
    if (isSubstantiveSpeechText(text)) {
      this.speakerSubstantiveCounts.set(cluster, (this.speakerSubstantiveCounts.get(cluster) ?? 0) + 1);
    }
    if ((this.speakerSubstantiveCounts.get(cluster) ?? 0) >= SPEAKER_SHOWN_AFTER) {
      this.shownClusters.add(cluster);
    }
    return this.shownClusters.has(cluster) ? `remote-${cluster + 1}` : undefined;
  }
```
（字段：`private readonly speakerCreated = new Set<number>();`；import `SPEAKER_SHOWN_AFTER, normalizeEmbedding` 与 `findRecentEcho`；`isSubstantiveSpeechText` 从 `@quin/shared` 引入。折叠后把 `from` 簇从 `shownClusters` 删除。）

注意：`onSpeakerCreated` 的 `embedding` 必须是归一化后的向量（主进程算声纹库相似度用）。

- [ ] **Step 2: 追加测试**（identity embed：用固定向量让同名簇相同；另给出不同向量）：
  1. 「两路时间轴按共享时钟对齐」：`now` 可控（let clock = 0；`now: () => clock`），先 feed local 1 s（clock 到 1000 等），再 feed remote，断言 local 段 startMs≈0、remote 段 startMs 起点与 local 的差 ≈ 启动延迟（不为 0）。
  2. 「remote 用声纹聚类：同向量两实质句后带 `remote-1` 说话人；不同向量建 `remote-2`」；长句（≥2 s）才建新簇。
  3. 「回声去重：与最近 remote 文本相似 ≥0.6 的 local 段被丢弃」。
  4. 「暂停期间活跃时钟不推进」。
  
  验证：`pnpm exec vitest run packages/desktop/test/meetingSession.test.ts` → PASS（既有 4 例也须过）。

---

### Task 5: `meetingStore` 说话人、逐字稿编辑、撤销

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingStoreDatabase.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingStoreModel.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingStore.ts`
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\meetingStore.test.ts`（追加）

**Interfaces:**
- `MeetingStore`（em 空实现也要补齐返回空值）新增：
  - `listSpeakers(meetingId: string): MeetingSpeaker[]`
  - `ensureSpeaker(meetingId: string, speakerId: string, number?: number): MeetingSpeaker`
  - `renameSpeaker(meetingId, speakerId, name: string): MeetingSpeaker | null`（name 空串 = 清除手填名；可撤销）
  - `mergeSpeakers(meetingId, fromSpeakerId, intoSpeakerId): boolean`（有环/不存在返回 false；若目标无手填名而来源有，把名字移到目标；可撤销）
  - `assignSegmentSpeaker(meetingId, segmentId, speakerId: string | null): boolean`（null = 清空 → 「远端」；resolved root；可撤销）
  - `saveSpeakerGuess(meetingId, speakerId, guess: MeetingSpeakerGuess | null): boolean`（可撤销，只记前值）
  - `rejectSpeakerGuess(meetingId, speakerId): boolean`（设置 `rejectedAtMs`；可撤销）
  - `setSpeakerVoice(meetingId, speakerId, voiceId: string | null, suggestion: MeetingSpeakerVoiceSuggestion | null): boolean`
  - `updateSegment(meetingId, segmentId, patch: { text?: string }): MeetingSegment | null`（可撤销）
  - `removeSegment(meetingId, segmentId): boolean`（可撤销：恢复片段）
  - `undoLastSpeakerOp(meetingId): boolean`
  - `updateMeeting` 的 patch 增 `speakerAnonymous?: boolean`
  - `get()` 返回的 `MeetingDetail` 带 `speakers`
  - `appendSegment(segment)`：若带 `speaker` 且没登记过 → 自动 `ensureSpeaker`（number 取 `speakerNumberFromId`）

- [ ] **Step 1: schema（`meetingStoreDatabase.ts`）**：`db.exec` 里追加建表，迁移块追加列：

```sql
      CREATE TABLE IF NOT EXISTS meeting_speakers (
        meeting_id TEXT NOT NULL,
        speaker_id TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'remote',
        number INTEGER NOT NULL,
        name TEXT,
        merged_into TEXT,
        guess_json TEXT,
        voice_id TEXT,
        voice_suggestion_json TEXT,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (meeting_id, speaker_id)
      );
      CREATE TABLE IF NOT EXISTS meeting_speaker_ops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        meeting_id TEXT NOT NULL,
        op_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS meeting_speaker_ops_meeting
        ON meeting_speaker_ops(meeting_id, id);
```

迁移：若 `meetings` 表没有 `speaker_anonymous` 列 → `ALTER TABLE meetings ADD COLUMN speaker_anonymous INTEGER NOT NULL DEFAULT 0`。

`MeetingRow` 加 `speaker_anonymous: number;`；`toRecord` 加 `...(row.speaker_anonymous === 1 ? { speakerAnonymous: true } : {})`。
新增 `SpeakerRow` 行类型与 `toSpeaker(row): MeetingSpeaker`（`guess_json`/`voice_suggestion_json` 解析失败当 undefined）。

- [ ] **Step 2: store 方法**：撤销栈为 `meeting_speaker_ops`，每次用户操作写一条**逆操作 JSON**，`undoLastSpeakerOp` 取最新一条删除并执行：

| 逆操作 kind | 字段 | 执行 |
| --- | --- | --- |
| `rename` | speakerId, previousName | 把 name 恢复为 previousName（null 清除） |
| `merge` | fromSpeakerId, previousTargetName?, movedName? | 清空 from 的 merged_into；恢复目标名 |
| `assign` | segmentId, previousSpeaker | 把片段 speaker 改回 |
| `guess` | speakerId, previousGuessJson | 恢复 guess_json |
| `voice` | speakerId, previousVoiceId, previousSuggestionJson | 恢复 |
| `editText` | segmentId, previousText | 恢复正文 |
| `removeSegment` | 完整 SegmentRow | 重新插入片段 |

写逆操作 helper：`private pushOp(speakerOps: ..., meetingId, op)`（内部 `INSERT`，超过 100 条时删除最旧的）。所有变更 SQL 用互不嵌套的事务式顺序（node:sqlite 同步，无并发）。

- [ ] **Step 3: 测试**（`meetingStore.test.ts` 追加）：
  - 追加带 `speaker: "remote-1"` 的片段自动登记说话人（number 1、无名字）；
  - `renameSpeaker` 后 `get().speakers[0].name === "张三"`；`undoLastSpeakerOp` 后恢复空；`renameSpeaker` 空串清名；
  - `mergeSpeakers("remote-1","remote-2")` 后 `mergedInto === "remote-2"`；`mergeSpeakers("remote-2","remote-1")` 成环返回 false；撤销恢复；
  - `assignSegmentSpeaker` 改派与撤销；
  - `updateSegment` 改正文与撤销；`removeSegment` 与撤销后片段恢复；
  - `rejectSpeakerGuess` 后 `guess.rejectedAtMs` 有值，撤销清除；
  - `updateMeeting({ speakerAnonymous: true })` 读回 true；
  - 旧库迁移：先手工建只含旧列的 sqlite？直接断言新库建表 + 迁移分支被覆盖（可用 `openMeetingDatabase` 之后 PRAGMA 检查列存在）。

Run: `pnpm exec vitest run packages/desktop/test/meetingStore.test.ts` → PASS。

---

### Task 6: 本地跨会议声纹库

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingVoiceLibrary.ts`
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\meetingVoiceLibrary.test.ts`

**Interfaces:**
- 常量：`VOICE_LIBRARY_AUTO_MIN_SIMILARITY = 0.62`、`VOICE_LIBRARY_AUTO_MARGIN = 0.05`、`VOICE_LIBRARY_SUGGEST_MIN_SIMILARITY = 0.55`、`VOICE_LIBRARY_SUGGEST_MARGIN = 0.08`
- 纯函数：
  - `findVoiceMatch(profiles: readonly MeetingVoiceProfile[], embedding: ArrayLike<number>, options: { minSimilarity: number; margin: number }): { profile: MeetingVoiceProfile; similarity: number } | null`
  - `matchVoiceLibrary(profiles, embedding): { auto: ... | null; suggest: ... | null }`（auto 不命中才看 suggest；suggest 命中 auto 条件时也算 auto）
- 类 `MeetingVoiceLibrary`：
  - `constructor(options: { filePath: string })`（惰性读文件；损坏当空）
  - `list(): MeetingVoiceProfile[]`
  - `enroll(input: { name: string; embedding: ArrayLike<number> }): MeetingVoiceProfile | null`（同名（忽略大小写）做加权平均并归一化；新条目 `id = randomUUID().slice(0, 12)`；`samples` 上限 100；写盘）

```ts
    // 同名合并：按已存样本数（1..10）加权平均后归一化，避免一次误登记带偏
  - `rename(id, name): MeetingVoiceProfile | null`、`remove(id): boolean`、`find(id): MeetingVoiceProfile | undefined`
```

- 存储格式：`{ "version": 1, "profiles": MeetingVoiceProfile[] }`，文件权限默认；路径由调用方给出（`<数据目录>/meeting-voice-library.json`），**绝不进云同步、绝不存音频**。

- [ ] **Step 1: 实现**（可参考 huiyi `VoiceLibrary.cs` 的 Enroll 权值逻辑）；`findVoiceMatch` 取相似度最高与其第二名做 margin 判定（候选按 `samples >= 1` 全部参与）。
- [ ] **Step 2: 测试**：同名登记两次 → 合并 `samples: 2`；`matchVoiceLibrary`：相似向量 0.9 → auto；0.58 唯一 → suggest；第二相近差 < margin → null；`remove` 后匹配不到；文件损坏（写入非法 JSON）→ `list()` 返回 `[]`；`rename` 后匹配结果 name 更新。
- [ ] **Step 3:** `pnpm exec vitest run packages/desktop/test/meetingVoiceLibrary.test.ts` → PASS。

---

### Task 7: IPC 契约 + 主进程接线

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\channels.ts`
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\platform.ts`
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\meeting.ts`（`MeetingCaptureEvent` 加自动结束事件）
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\preload\index.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingResources.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingIpc.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingExportService.ts`
- Test: 类型检查（`tsc -p packages/desktop/tsconfig.main.json --noEmit`、`tsc -b packages/shared`）；可加 `packages/desktop/test/meetingExport.test.ts` 的 srt/vtt 部分留到 Task 8。

**Interfaces（新通道，`PlatformChannels`）:**

```ts
  MeetingSpeakerRename: "quin:meeting-speaker-rename",
  MeetingSpeakerMerge: "quin:meeting-speaker-merge",
  MeetingSpeakerAssignSegment: "quin:meeting-speaker-assign-segment",
  MeetingSpeakerUndo: "quin:meeting-speaker-undo",
  MeetingSpeakerSaveGuess: "quin:meeting-speaker-save-guess",
  MeetingSpeakerRejectGuess: "quin:meeting-speaker-reject-guess",
  MeetingSpeakerRegisterVoice: "quin:meeting-speaker-register-voice",
  MeetingSpeakerUseSuggestion: "quin:meeting-speaker-use-suggestion",
  MeetingVoiceLibraryList: "quin:meeting-voice-library-list",
  MeetingVoiceLibraryRename: "quin:meeting-voice-library-rename",
  MeetingVoiceLibraryRemove: "quin:meeting-voice-library-remove",
  MeetingSegmentEdit: "quin:meeting-segment-edit",
  MeetingAutoEndCancel: "quin:meeting-auto-end-cancel",
```

`PlatformApi`（platform.ts）新可选方法（全部可选，旧 preload 能力检测）：

```ts
  meetingSpeakerRename?(request: { meetingId: string; speakerId: string; name: string }): Promise<MeetingSpeaker | null>;
  meetingSpeakerMerge?(request: { meetingId: string; fromSpeakerId: string; intoSpeakerId: string }): Promise<void>;
  meetingSpeakerAssignSegment?(request: { meetingId: string; segmentId: string; speakerId: string | null }): Promise<void>;
  meetingSpeakerUndo?(request: { meetingId: string }): Promise<boolean>;
  meetingSpeakerSaveGuess?(request: { meetingId: string; speakerId: string; name: string; evidence: string; segmentId?: string }): Promise<void>;
  meetingSpeakerRejectGuess?(request: { meetingId: string; speakerId: string }): Promise<void>;
  meetingSpeakerRegisterVoice?(request: { meetingId: string; speakerId: string; name: string }): Promise<MeetingVoiceProfile | null>;
  meetingSpeakerUseSuggestion?(request: { meetingId: string; speakerId: string }): Promise<void>;
  meetingVoiceLibraryList?(): Promise<MeetingVoiceProfile[]>;
  meetingVoiceLibraryRename?(request: { id: string; name: string }): Promise<MeetingVoiceProfile | null>;
  meetingVoiceLibraryRemove?(request: { id: string }): Promise<boolean>;
  meetingSegmentEdit?(request: { meetingId: string; segmentId: string; text?: string }): Promise<MeetingSegment | null>;
  meetingSegmentRemove?(request: { meetingId: string; segmentId: string }): Promise<boolean>;
  meetingAutoEndCancel?(request: { meetingId: string }): Promise<void>;
```

`meetingExport` 的 `format` 改为 `"markdown" | "docx" | "pdf" | "srt" | "vtt"`；`meetingUpdate` patch 加 `speakerAnonymous?: boolean`。
`MeetingCaptureEvent` 加：

```ts
  | { kind: "autoEnd"; deadlineMs: number }
  | { kind: "autoEndCancelled" }
```

**主进程接线（`meetingIpc.ts`）:**
- `createMeetingResources` 增 `voiceLibraryFor(): MeetingVoiceLibrary`（按 `resolveDataBaseDir()` 缓存，文件 `join(root, "meeting-voice-library.json")`）。
- `MeetingStart`：
  - `session` 选项加：
    - `embedSpeaker: async (samples) => { const engine = await engineFor(); return engine.embedSpeaker(samples, 16_000); }`
    - `echoDedupe: meetingSettings.echoDedupeEnabled`
    - `onSpeakerCreated: async ({ speakerId, number, embedding }) => { const store = storeFor(); store.ensureSpeaker(meeting.id, speakerId, number); const hit = matchVoiceLibrary(voiceLibraryFor().list(), embedding); if (hit?.auto) { store.setSpeakerVoice(meeting.id, speakerId, hit.auto.profile.id, null); store.renameSpeaker? ... }` — 自动匹配命名：**不写入手填 `name`**，改写 `guess`（`{ name: profile.name, evidence: "声纹库自动匹配", guessedAtMs: Date.now() }`）并设 `voiceId`；返回 `{ named: true }`。suggest 命中写 `voiceSuggestion`。`}` 
  - 标题：若请求没给 title 且 `sourceApp` 存在 → `会议title = `${sourceApp} 会议`（仍需时间后缀，沿用现有 `会议 ${localeString}` 前缀改成 `${sourceApp} 会议 ${time}`）。可放 Task 14 做；本任务只接声纹。
  - `onSpeakerFold: (from, into) => storeFor().mergeSpeakers(meeting.id, from, into, { silent: true })`（自动折叠**不入撤销栈** —— store 层加内部方法或参数；见 Task 5 补充：`mergeSpeakers(..., { recordUndo?: boolean })`）。
  - `onSegment`: 同现状（store.appendSegment 自动登记说话人）。
- 新 IPC handler（逐条：参数校验 + 调 store/voiceLibrary + 返回）：
  - `MeetingSpeakerRename` → `store.renameSpeaker`
  - `MeetingSpeakerMerge` → `store.mergeSpeakers`（同时清掉 from 的 voiceId/suggestion）
  - `MeetingSpeakerAssignSegment` → `store.assignSegmentSpeaker`
  - `MeetingSpeakerUndo` → `store.undoLastSpeakerOp`
  - `MeetingSpeakerSaveGuess` → `store.saveSpeakerGuess(meetingId, speakerId, { name, evidence, segmentId, guessedAtMs: Date.now() })`
  - `MeetingSpeakerRejectGuess` → `store.rejectSpeakerGuess`
  - `MeetingSpeakerRegisterVoice` → 需要该说话人的声纹向量：不在 store 里。**设计**：声纹向量在 `meeting_speakers` 存 `centroid_json`（Task 5 增列 `centroid_json TEXT`，`onSpeakerCreated` 时写；合并/撤销无需改）。`MeetingSpeakerRegisterVoice` 读该说话人根 `centroid_json` → `library.enroll({name, embedding})` → `store.setSpeakerVoice(meetingId, speakerId, profile.id, null)` + 若 speaker 无手填名则 `renameSpeaker(meetingId, speakerId, name)`；返回 profile。
  - `MeetingSpeakerUseSuggestion` → 读 `voiceSuggestion` → `setSpeakerVoice(voiceId, null)` + 若无名则 `renameSpeaker(name)`。
  - 声纹库 list/rename/remove → library。
  - `MeetingSegmentEdit` → `store.updateSegment`；`MeetingSegmentRemove` → `store.removeSegment`。
  - `MeetingAutoEndCancel` → 调 autoEnd 取消（Task 13 的 loop 句柄；本任务先留 `cancelAutoEnd?: () => void` 回调，由 Task 13 接入；无回调时 no-op）。
- `meetingUpdate` handler：patch 加 `speakerAnonymous: request.speakerAnonymous === true / false`。
- `MeetingExport` handler：允许 `srt`/`vtt`；`meetingExportService.ts` 的 `MeetingExportFormat` 加 `"srt" | "vtt"`，扩展名 `srt`/`vtt`，filters 对应；写文件走 `buildMeetingSrt`/`buildMeetingVtt`（Task 8）。
- 导出 `speakers`：`store.get()` 已带。

- [ ] **Step 1: 改 shared 契约（channels/platform/meeting 事件）**。
- [ ] **Step 2: preload 绑定**（每个通道 `ipcRenderer.invoke(PlatformChannels.X, request)`）。
- [ ] **Step 3: meetingResources + meetingIpc + exportService** 按上面接线。
- [ ] **Step 4: 验证**：`npx tsc -p packages/desktop/tsconfig.main.json --noEmit 2>&1 | tail`（与基线 6 条对比，不新增）；`pnpm exec tsc -b packages/shared`；`pnpm exec vitest run packages/desktop/test/meetingSession.test.ts packages/desktop/test/meetingStore.test.ts`。

---

### Task 8: 共享消费（转写/纪要/导出/SRT/VTT）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\meeting-summary.ts`
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\meeting-export.ts`
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\meetingSummaryPrompt.test.ts`、`...\meetingExport.test.ts`（追加；如 shared 已有对应测试则加到 shared）

**Interfaces:**
- `buildMeetingTranscript(segments, options?: MeetingSpeakerLabelOptions): string`（行首标签改 `formatMeetingSegmentSpeaker(segment, options)`；仍为 `[mm:ss][标签] 文本`）
- `buildMeetingSummaryPrompt(input: { meeting; segments; template; speakerOptions?: MeetingSpeakerLabelOptions })`
- `buildMeetingExportMarkdown(detail)` / `buildMeetingExportHtml(detail)` 自动用 `detail.speakers` 与 `detail.meeting.speakerAnonymous`（内部构造 options；无 speakers 时行为与旧版完全一致）
- `buildMeetingSrt(detail): string`：`序号\nHH:MM:SS,mmm --> HH:MM:SS,mmm\n[标签] 文本\n`
- `buildMeetingVtt(detail): string`：首行 `WEBVTT`，时间 `HH:MM:SS.mmm --> HH:MM:SS.mmm`，同样带标签
- `meetingExportFileName(detail, extension)` 不变（srt/vtt 走同样逻辑）

- [ ] **Step 1: 改 `meeting-summary.ts`**：`import { formatMeetingSegmentSpeaker, type MeetingSpeakerLabelOptions } from "./meeting-speakers.js";`；实现见上。
- [ ] **Step 2: 改 `meeting-export.ts`**：抽 `speakerOptionsOf(detail): MeetingSpeakerLabelOptions`（`{ speakers: detail.speakers, displayMode: "name", anonymous: detail.meeting.speakerAnonymous === true }`）；MD 字幕行、HTML `segmentsToHtml` 改用 `formatMeetingSegmentSpeaker`。新增 `formatSrtClock(ms)` 与两个构建函数。
- [ ] **Step 3: 测试**：
  - transcript：带 `speakers=[{speakerId:"remote-1",number:1,name:"张三"}]` 时 `[00:03][远端 · 张三] ...`；匿名时 `[00:03][远端 · 发言人 1] ...`；本机仍是 `[本机]`。
  - 导出 MD/HTML 同样替换；`buildMeetingSrt` 时间格式与序号；`buildMeetingVtt` 以 `WEBVTT\n\n1\n` 开头；无 speakers 时与旧断言一致（已有测试不改也应过）。
- [ ] **Step 4:** `pnpm exec vitest run packages/desktop/test/meetingSummaryPrompt.test.ts packages/desktop/test/meetingExport.test.ts` → PASS。

---

### Task 9: 字幕说话人标签、配色与标签菜单（P0-4 核心）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\meetingSpeakerPalette.ts`
- Create: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingSpeakerLabelMenu.tsx`
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingSubtitles.tsx`
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingMainView.tsx`（传 speakers / 匿名 / 回调）
- Test: `D:\projects\Quin\quin-work\packages\ui\test\meetingSubtitles.test.tsx`（新建；参考 `meetingMainView.test.tsx` 的 mock 写法）

**Interfaces:**
- `meetingSpeakerPalette.ts`：

```ts
/** 说话人固定配色（按根说话人编号取模）：圆点 + 文字成对，沿用设计 token。 */
export const MEETING_SPEAKER_TONES = [
  { dot: "bg-warning", text: "text-warning" },
  { dot: "bg-success", text: "text-success" },
  { dot: "bg-primary", text: "text-primary" },
  { dot: "bg-destructive", text: "text-destructive" },
] as const;

export function speakerToneOf(speakerNumber: number | undefined): (typeof MEETING_SPEAKER_TONES)[number]
export function speakerInitial(name: string): string
```

- `MeetingSubtitles` 新 props：`speakers?: readonly MeetingSpeaker[]`、`displayMode?: MeetingSpeakerDisplayMode`、`anonymous?: boolean`、`onAssignSegment?(segmentId: string, speakerId: string | null): void`、`onRenameSpeaker?(speakerId, name): void`、`onMergeSpeaker?(from, into): void`、`onRejectGuess?(speakerId): void`、`onEditSegment?(segmentId, text): void`、`onRemoveSegment?(segmentId): void`。

行为：
  - 每行标签：`local` → `label("meeting.source.local")` + `SOURCE_STYLES.local`；`remote` 无 speaker → `label("meeting.source.remote")` + remote 色；`remote` 有 speaker → 文本用 `formatMeetingSpeakerName(speakers, segment.speaker, displayMode, anonymous)`，前缀用 `label("meeting.speaker.remoteLabel")`（如 `远端 · {name}`）；圆点/文字色取 `speakerToneOf(rootNumber)`；名字前加 `speakerInitial` 首字小圆徽（`size-4 rounded-full text-[10px]`）。
  - 有 speaker 的标签是 `<button>`，点击打开 `MeetingSpeakerLabelMenu`（Popover）：改名 Input、合并到 Select（其它根说话人）、「改派这句」Select（含「未识别 / 远端」→ null）、若存在未否决 guess 显示证据与「不是 TA」、逐字稿编辑（textarea 保存）/删除按钮。
  - 逐字稿编辑：点菜单「编辑文本」→ 行内 textarea，Enter（非输入法组合）或失焦保存（`onEditSegment`），Esc 取消；「删除这句」→ `onRemoveSegment`。

- [ ] **Step 1: 写测试**（先失败）：渲染 3 段（local、remote remote-1 张三、remote 无 speaker）断言：`本机`、`远端 · 张三`（或匿名时 `远端 · 发言人 1`）、`远端`；点击张三标签出现菜单（含 `meeting.speaker.rename` 输入框）；输入新名回车调用 `onRenameSpeaker("remote-1","李四")`；点「改派」调用 `onAssignSegment`。
- [ ] **Step 2: 实现** palette + label menu + subtitles；`MeetingMainView` 传入 `detail?.speakers`、`shownMeeting?.speakerAnonymous`、`settings` 的 displayMode（从 platform.meetingSettings 取，或 props 传入；用 `useSettings` 读 `settings.meeting` 归一化，与 MeetingSettingsSection 同口径）。
- [ ] **Step 3:** `pnpm exec vitest run packages/ui/test/meetingSubtitles.test.tsx packages/ui/test/meetingMainView.test.tsx` → PASS（既有主视图测试需保持通过：detail 无 speakers 时标签仍是 `meeting.source.*`）。

---

### Task 10: 说话人管理面板、显示模式、匿名、撤销、LLM 猜名（UI）

**Files:**
- Create: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingSpeakerManager.tsx`
- Create: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\meetingSpeakerGuess.ts`
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingSummaryPanel.tsx`（`MeetingPanelTab` 加 `"speakers"`；面板内渲染 manager）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingDetailHeader.tsx`（加「说话人」工具按钮）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingMainView.tsx`（reload 后保留 speakers；猜名自动触发；撤销后 loadDetail）
- Test: `D:\projects\Quin\quin-work\packages\ui\test\meetingSpeakerManager.test.tsx`、`...\meetingSpeakerGuess.test.ts`

**Interfaces:**
- `meetingSpeakerGuess.ts`：

```ts
export async function runSpeakerNameGuess(input: {
  meeting: MeetingRecord;
  segments: readonly MeetingSegment[];
  speakers: readonly MeetingSpeaker[];
  workspacePath?: string;
  workspaceIdentity?: string;
  selection: ModelSelection;
  generateText: (request: { workspacePath: string; workspaceIdentity?: string; selection: ModelSelection; prompt: string; querySource: "meeting_summary" | "meeting_speaker_guess"; maxOutputTokens: number }) => Promise<{ text: string }>;
}): Promise<ParsedSpeakerNameGuess[]>
```
  （`querySource` 若共享类型是字面量联合，则用 `"meeting_summary"` 之外需检查 `generateWorkspaceText` 的 `querySource` 允许值；若不允许新值就用 `"meeting_summary"` 复用，注释说明。）

- `MeetingSpeakerManager` props：`meetingId`、`speakers`、`anonymous`、`canEdit`（录制中也可改名）、`label`、`onReload()`、以及 IPC 回调集合（`onRename`、`onMerge`、`onUndo`、`onRegisterVoice`、`onUseSuggestion`、`onRejectGuess`、`onToggleAnonymous`、`onGuess`、`onRenameVoiceLibraryEntry`、`onRemoveVoiceLibraryEntry`）。
  - 顶部：搜索输入（按姓名/编号过滤）；「撤销上一步」按钮（disabled 无历史时由 undo 返回值控制）；「AI 猜名」按钮（loading；调用方 `onGuess`）；「本场匿名」Switch。
  - 每行：首字头像 + `发言人 N` + 姓名 Input（失焦/回车保存；空 = 清除）、状态徽标（猜名中：`AI 猜：张三` + 证据 tooltip + 「不是 TA」；声纹库已关联：`声纹库：张三`；建议：`像声纹库里的「张三」` + 「是 TA」/「忽略」）、合并 Select（合并到其他说话人）、「记住这个声音」按钮 → 弹 `Dialog` 确认（说明：只保存声纹向量到本机，不保存音频，不同步云端）→ 确认后调 `onRegisterVoice`。
  - 声纹库条目列表（折叠在底部，默认收起）：名字、样本数、重命名/删除按钮。
- `MeetingMainView`：
  - 结束后自动猜名：`useEffect` 当 `shownMeeting?.status === "ended"` 且 `settings.meeting.speakerGuessEnabled` 且存在无名 speaker 且 `!autoGuessRef.current.has(meeting.id)` 且无 `guess` → 调 `onGuess`（失败静默记日志，不弹错）。
  - `onGuess`：构造 selection（`useModelSelectionServiceView` 同 SummaryPanel）、`quinAgentService.generateWorkspaceText` → `parseSpeakerNameGuessOutput` → 逐个 `platform.meetingSpeakerSaveGuess` → `loadDetail`。手动按钮复用同一函数。
- 显示模式值来自 `normalizeMeetingSettings(settings?.meeting).speakerDisplayMode`。

- [ ] **Step 1: `meetingSpeakerGuess.ts` + 单测**（mock generateText 返回围栏 JSON → 解析；无 workspace → 返回 []）。
- [ ] **Step 2: `MeetingSpeakerManager` + 测试**（jsdom：给定 speakers 列表渲染、搜索过滤、改名回车调 `onRename`、点「记住这个声音」弹确认并调 `onRegisterVoice`、点「是 TA」调 `onUseSuggestion`、点「不是 TA」调 `onRejectGuess`、点撤销调 `onUndo`）。
- [ ] **Step 3: 接入 `MeetingSummaryPanel`/`MeetingDetailHeader`/`MeetingMainView`**；SummaryPanel 的 `tab` 联合加 `"speakers"`（MeetingDetailHeader 的 `MeetingPanelTab` 同步）。
- [ ] **Step 4:** `pnpm exec vitest run packages/ui/test/meetingSpeakerManager.test.tsx packages/ui/test/meetingSpeakerGuess.test.ts packages/ui/test/meetingMainView.test.tsx` → PASS。

---

### Task 11: 逐字稿编辑/删除接线与说话人标签菜单 IPC 接线

（Task 9/10 的 UI 回调接到 `MeetingMainView` 的 platform 调用；逐字稿编辑保存后 `loadDetail` 同步。）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingMainView.tsx`
- Test: `D:\projects\Quin\quin-work\packages\ui\test\meetingMainView.test.tsx`（追加）

- [ ] **Step 1: 在 `MeetingMainView` 实现回调**：`assignSegment`→`platform.meetingSpeakerAssignSegment`→`loadDetail(selectedId)`；`renameSpeaker`→`meetingSpeakerRename`→`loadDetail`；`mergeSpeaker`→`meetingSpeakerMerge`；`rejectGuess`→`meetingSpeakerRejectGuess`；`editSegment`→`meetingSegmentEdit`；`removeSegment`→`meetingSegmentRemove`；`undo`→`meetingSpeakerUndo`（返回 true 时 `loadDetail`）；`toggleAnonymous`→`meetingUpdate({meetingId, speakerAnonymous})`→刷新 detail 与列表；`registerVoice`→`meetingSpeakerRegisterVoice`→`loadDetail`；`useSuggestion`→`meetingSpeakerUseSuggestion`。
- [ ] **Step 2: 测试**：mock platform 方法被调用且参数正确；编辑字幕文本保存后调用 `meetingSegmentEdit({meetingId, segmentId, text})`；删除调用 `meetingSegmentRemove`。
- [ ] **Step 3:** `pnpm exec vitest run packages/ui/test/meetingMainView.test.tsx` → PASS。

---

### Task 12: 设置页新增项 + Provider 设置接线

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\settings\MeetingSettingsSection.tsx`
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingAssistantProvider.tsx`（`start`/`resume` 用 settings 的 `language` 传 `meetingStart({title, sourceApp, language})`；micDeviceId 已有）
- Test: `D:\projects\Quin\quin-work\packages\ui\test\meetingSettingsSection.test.tsx`（追加）

新增 `SettingsRow`（沿用现有 `save(patch)`、`Select`/`Switch`、`useAudioInputDevices`）：
1. `settings.meeting.micDevice`：麦克风设备 Select（值 `default` 或 deviceId；参考 `VoiceSettingsSection.tsx:62-100` 的过滤去重写法；`save({ micDeviceId: value === "default" ? undefined : value })`；注意 `normalizeMeetingSettings` 里 undefined 时不写该键 —— patch 需传空字符串让 normalize 清掉？当前 normalize 对 `micDeviceId` 只做 nonEmpty 提供；`save({micDeviceId: ""})` 会因 normalize 里 `nonEmpty(...)` 为空而不写字段，但 `{...current, ...patch}` 会带空串 → normalize 丢弃 → 清除。测试里验证）。label/description 新键 `settings.meeting.micDevice` / `settings.meeting.micDeviceHint`。
2. `settings.meeting.language`：识别语言 Select（`auto`、`zh`、`en`、`ja`、`ko`、`yue`；`auto` → `save({ language: "" })` 清除；其它 `save({ language: value })`）。新键 `settings.meeting.language`、`settings.meeting.languageHint`、`settings.meeting.languageAuto` 等。
3. `settings.meeting.speakerGuessEnabled` Switch（默认开）。
4. `settings.meeting.speakerDisplayMode` Select（三个键 `settings.meeting.speakerDisplay.name` / `nameNumber` / `number`）。
5. `settings.meeting.echoDedupe` Switch。
6. `settings.meeting.autoEnd` Switch。
7. `settings.meeting.incrementalSummary` Switch。

- [ ] **Step 1: 写测试**（mock platform 与 settings 同现有测试；断言开关调用 `update` 传入的 `meeting` 字段正确、设备下拉选项、语言下拉）。
- [ ] **Step 2: 实现**。
- [ ] **Step 3:** `pnpm exec vitest run packages/ui/test/meetingSettingsSection.test.tsx` → PASS。

---

### Task 13: 挂断自动结束（30 s 宽限）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingDetection.ts`（`detect(options?: { ignoreEnabled?: boolean })`；`listMeetingWindows` 同时返回窗口标题见 Task 14）
- Create: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingAutoEndLoop.ts`
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingIpc.ts`（接入 loop；`MeetingAutoEndCancel` handler 调 `cancel`）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingAssistantProvider.tsx`（收到 `autoEnd` 事件 → toast 带「继续记录」按钮 → `platform.meetingAutoEndCancel`；`autoEndCancelled` 关闭 toast）
- Test: `D:\projects\Quin\quin-work\packages\desktop\test\meetingAutoEndLoop.test.ts`

**Interfaces:**
- `startMeetingAutoEndLoop(options: { readSettings: () => Promise<MeetingSettings>; isRecording: () => boolean; detectApp: () => Promise<MeetingDetectionHit | null>; onGraceStart: (deadlineMs: number) => void; onGraceCancel: () => void; onExpire: () => void; graceMs?: number; intervalMs?: number; now?: () => number })` → `{ cancel(): void; stop(): void }`
  - 每 tick（默认 15 s）：未录制或 `autoEndEnabled === false` → 清除宽限状态；
  - `detectApp()` 返回 null → 若未在宽限 → `onGraceStart(now + graceMs)`（默认 30_000）并记 `deadline`；
  - 命中或 `detectApp()` 抛错 → 若在宽限 → `onGraceCancel()`，清除；
  - 宽限中每 tick 检查 `now() >= deadline` → `onExpire()`，清除；`cancel()` 立即清除并 `onGraceCancel`（供 renderer 点「继续记录」）。
- 主进程：`onGraceStart(deadline)` → `broadcast({kind:"autoEnd", deadlineMs})`；`onGraceCancel` → `broadcast({kind:"autoEndCancelled"})`；`onExpire` → `void stopActive()`；`detectApp: () => new MeetingDetector({ readSettings }).detect({ ignoreEnabled: true })`。注意：自动结束只针对「检测到会议应用后开始」或有任何会议应用正在用麦克风的会议；手动录制（sourceApp 为空，例如只有本机麦克风）也按「无会议应用占用」处理会误杀 —— **规则**：仅当 `active.session` 的会议 `sourceApp` 存在，或宽限开始时检测器确实曾命中过（即开始录制时检测到过应用）才启用自动结束。实现：loop 内维护 `everSeen = false`；检测到命中时 `everSeen = true`；只有 `everSeen` 才进入宽限。重启后 `everSeen` 从 false 开始（手动会议不会自动结束）。测试覆盖此规则。
- Provider：toast `intl.formatMessage({id:"meeting.autoEnd.prompt", values:{seconds:"30"}})`，`actionLabel` `meeting.autoEnd.keep`、`onAction: () => platform.meetingAutoEndCancel?.({meetingId})`。

- [ ] **Step 1: 写 loop 单测**（fake timers / 手动 tick 函数更好：把 `tick()` 暴露出来便于测试，不依赖真实定时器）：命中 → 无命中启动宽限；宽限内再命中取消；宽限到期触发 onExpire；`everSeen=false` 永不触发；`autoEndEnabled=false` 不触发；`cancel()` 触发 onGraceCancel；detect 抛错当作取消宽限。
- [ ] **Step 2: 实现 loop + 主进程接线 + `detect({ignoreEnabled})`**。
- [ ] **Step 3:** `pnpm exec vitest run packages/desktop/test/meetingAutoEndLoop.test.ts packages/desktop/test/meetingDetection.test.ts` → PASS。

---

### Task 14: 会议标题自动取应用名/窗口标题 + 详情可编辑

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meeting\meetingDetection.ts`（`MeetingDetectionHit` 增 `windowTitle?: string`；`parseMeetingWindowLines` 改为返回 `Array<{ processName; windowTitle }>` 并保留旧导出 `parseMeetingWindowLines` 返回进程名数组给既有测试；新增 `parseMeetingWindowEntries`）
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingDetectionLoop.ts`（payload `{ appName, windowTitle? }`）
- Modify: `D:\projects\Quin\quin-work\packages\shared\src\platform.ts`（`onMeetingDetected` payload 加 `windowTitle?: string`）
- Modify: `D:\projects\Quin\quin-work\packages\desktop\src\main\meetingIpc.ts`（MeetingStart：无 title 且 sourceApp → `${sourceApp} 会议 ${localeTime}`）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingAssistantProvider.tsx`（toast `onAction: () => start({ sourceApp, title: payload.windowTitle })`；`start` 选项加 `title?: string` 已有）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingDetailHeader.tsx`（标题点击变 Input，Enter/失焦调用 `onRenameTitle(title)`；空则不保存；Esc 取消）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingMainView.tsx`（`onRenameTitle` → `platform.meetingUpdate({meetingId, title})` → reload + loadDetail；`handleRename` 已有）
- Test: `packages/desktop/test/meetingDetection.test.ts`（追加 `parseMeetingWindowEntries`）、`packages/ui/test/meetingDetailHeader.test.tsx`（新建，或并入 meetingMainView.test）

- [ ] **Step 1: 测试**：窗口标题解析；标题编辑保存回调。
- [ ] **Step 2: 实现**。
- [ ] **Step 3:** `pnpm exec vitest run packages/desktop/test/meetingDetection.test.ts packages/ui/test/meetingMainView.test.tsx` → PASS。

---

### Task 15: 导出 SRT/VTT UI 接线

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingDetailHeader.tsx`（导出菜单项 `markdown/docx/pdf/srt/vtt`；`onExport` 类型放宽到 5 种）
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingMainView.tsx`（`handleExport` 类型同步）
- Test: `packages/ui/test/meetingMainView.test.tsx`（追加：菜单有 srt/vtt，点击调用 `meetingExport({format:"srt"})`）

- [ ] **Step 1: 实现菜单项**：`(["markdown","docx","pdf","srt","vtt"] as const)`，label 键 `meeting.export.srt` / `meeting.export.vtt`。
- [ ] **Step 2:** `pnpm exec vitest run packages/ui/test/meetingMainView.test.tsx` → PASS。

---

### Task 16: 增量纪要（录制中定时刷新）

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingSummaryPanel.tsx`
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\v4\meeting\MeetingMainView.tsx`（传 `recordingActive` 与 `incrementalSummaryEnabled`；当前已有 `canGenerate = !recordingActive`，需新增 props 允许录制中生成）
- Test: `D:\projects\Quin\quin-work\packages\ui\test\meetingSummaryPanel.test.tsx`（新建或扩展现有）

**设计**：`MeetingSummaryPanel` 新增 props `recordingActive?: boolean`、`incrementalSummaryEnabled?: boolean`；当两者为 true 且 `tab === "summary"` 时，每 60 s（常量 `MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS = 60_000`）若 `latestSegmentCount > lastGeneratedCount` 且不在生成中 → 调 `generate({ incremental: true })`（以「增量纪要：已有纪要 + 新增转写，要求输出更新后的完整纪要」的 prompt 变体；新增 shared 函数 `buildMeetingIncrementalSummaryPrompt({ meeting, summary, newSegments, template, speakerOptions })`）。生成中按钮禁用、「录制中仍可手动生成」提示改为 `canGenerate || recordingActive`。失败不弹 toast、不打断录制（只在面板显示错误）。停止录制后仍走原逻辑。

- [ ] **Step 1: shared 增加增量 prompt 构建函数 + 单测**（包含已有纪要正文与新增转写行，含 [mm:ss]）。
- [ ] **Step 2: 面板定时器（fake timers 测试：60 s 后触发生成一次、无新片段不触发、关闭开关不触发、切 tabs 停止）**。
- [ ] **Step 3:** `pnpm exec vitest run packages/ui/test/meetingSummaryPanel.test.tsx packages/desktop/test/meetingSummaryPrompt.test.ts` → PASS。

---

### Task 17: i18n 10 个 locale 补齐

**Files:**
- Modify: `D:\projects\Quin\quin-work\packages\ui\src\i18n\locales\{zh-CN,en-US,es-ES,hi-IN,id-ID,ja-JP,ko-KR,pt-BR,ru-RU,tr-TR}.ts`

新增键（zh-CN 为准，其余 9 个给对应语言翻译；键名保持一致）：

```
meeting.source.local / meeting.source.remote（若已存在不重复加）
meeting.speaker.remoteLabel             "远端 · {name}"
meeting.speaker.rename                  "改名"
meeting.speaker.namePlaceholder         "输入说话人姓名"
meeting.speaker.mergeInto               "合并到…"
meeting.speaker.assignSegment           "改派这句"
meeting.speaker.assignNone              "未识别（仅显示远端）"
meeting.speaker.guessBadge              "AI 猜：{name}"
meeting.speaker.guessReject             "不是 TA"
meeting.speaker.guessTitle              "AI 猜名"
meeting.speaker.guessRunning            "正在猜名…"
meeting.speaker.libraryLinked           "声纹库：{name}"
meeting.speaker.librarySuggestion       "像声纹库里的「{name}」"
meeting.speaker.libraryUse              "是 TA"
meeting.speaker.libraryDismiss          "忽略"
meeting.speaker.libraryRegister         "记住这个声音"
meeting.speaker.libraryRegisterTitle    "记住这个声音"
meeting.speaker.libraryRegisterConfirm  "将只在本机保存这段声音的声纹向量（不保存音频、不同步云端），以后可自动认出这位说话人。"
meeting.speaker.libraryRegisterName     "保存为姓名"
meeting.speaker.libraryRemove           "删除声纹"
meeting.speaker.managerTitle            "说话人"
meeting.speaker.searchPlaceholder       "搜索说话人"
meeting.speaker.undo                    "撤销上一步"
meeting.speaker.anonymous               "本场匿名"
meeting.speaker.anonymousHint           "只显示「发言人 N」，不显示姓名"
meeting.speaker.empty                   "还没有识别到远端说话人"
meeting.speaker.librarySection          "已记住的声音"
meeting.speaker.libraryEmpty            "还没有记住任何声音"
meeting.segment.edit                    "编辑文本"
meeting.segment.save                    "保存"
meeting.segment.cancel                  "取消"
meeting.segment.remove                  "删除这句"
meeting.autoEnd.prompt                  "会议应用已挂断，{seconds} 秒后自动结束记录"
meeting.autoEnd.keep                    "继续记录"
settings.meeting.micDevice              "会议麦克风"
settings.meeting.micDeviceHint          "会议采集使用的麦克风；留空跟随语音输入设置/系统默认"
settings.meeting.language               "识别语言"
settings.meeting.languageHint           "本地识别自动判定语言；远端 ASR 会带上该提示"
settings.meeting.languageAuto           "自动"
settings.meeting.speakerGuess           "AI 猜说话人姓名"
settings.meeting.speakerGuessHint       "会议结束后用当前主模型从自我介绍/称呼等线索猜名（只发送转写文本，可随时关闭）"
settings.meeting.speakerDisplay          "说话人显示"
settings.meeting.speakerDisplayHint     "字幕、纪要与导出里说话人的显示方式"
settings.meeting.speakerDisplay.name    "姓名"
settings.meeting.speakerDisplay.nameNumber "姓名（发言人 N）"
settings.meeting.speakerDisplay.number  "仅编号"
settings.meeting.echoDedupe             "回声去重"
settings.meeting.echoDedupeHint         "外放时麦克风会重复收到远端声音，丢弃重复的本机字幕"
settings.meeting.autoEnd                "挂断自动结束"
settings.meeting.autoEndHint            "会议应用挂断 30 秒后自动结束记录（可取消）"
settings.meeting.incrementalSummary     "实时增量纪要"
settings.meeting.incrementalSummaryHint "录制中每分钟用新转写刷新一次纪要（会多次调用模型）"
meeting.export.srt / meeting.export.vtt
```

- [ ] **Step 1: 编辑 10 个文件**（保持每个文件既有排序约定；若测试用 `i18n:check` 不可用则人工核对键一致）。
- [ ] **Step 2: 用一个 node 小脚本比对 10 个 locale 的新键是否齐全**（一次性，不落库）：`node -e "..."` 或临时检查。
- [ ] **Step 3:** `pnpm exec vitest run packages/ui/test/meetingSettingsSection.test.tsx packages/ui/test/meetingMainView.test.tsx`。

---

### Task 18: 最终验证

- [ ] 受影响单测：`pnpm exec vitest run packages/shared/test/meetingSpeakers.test.ts packages/desktop/test/meetingSession.test.ts packages/desktop/test/meetingStore.test.ts packages/desktop/test/meetingSpeakerClusterer.test.ts packages/desktop/test/meetingEchoGate.test.ts packages/desktop/test/meetingVoiceLibrary.test.ts packages/desktop/test/meetingExport.test.ts packages/desktop/test/meetingSummaryPrompt.test.ts packages/desktop/test/meetingAutoEndLoop.test.ts packages/desktop/test/meetingDetection.test.ts packages/desktop/test/meetingVad.test.ts packages/desktop/test/voiceEngineManager.test.ts packages/ui/test/meetingMainView.test.tsx packages/ui/test/meetingSubtitles.test.tsx packages/ui/test/meetingSpeakerManager.test.tsx packages/ui/test/meetingSpeakerGuess.test.ts packages/ui/test/meetingSettingsSection.test.tsx` → 全 PASS。
- [ ] 主进程类型检查：`npx tsc -p packages/desktop/tsconfig.main.json --noEmit`（不新增错误；基线 6 条）。
- [ ] shared / ui 类型检查：`pnpm exec tsc -b packages/shared`；`pnpm exec tsc -p packages/ui/tsconfig.json --noEmit`（若存在该配置）。
- [ ] lint：`pnpm exec oxlint <本计划改动/新建的 ts/tsx 文件>` → 0 error。
- [ ] 追加进度账本 `.superpowers/sdd/progress.md`。
- [ ] 向用户汇报手工验收清单：下载引擎后会议中远端多人被编号、改名立即生效、合并/改派/撤销、猜名与「不是 TA」、匿名开关、声纹库「记住这个声音」、外放回声去重、导出 SRT/VTT、挂断 30 s 自动结束倒计时、标题可编辑、设置页新行。

---

## 自查

- 提案 P0 的 7 项：① 声纹模型（Task 2）② 句级声纹与聚类（Task 3/4）③ 字幕/纪要/导出/追问消费（Task 8/9）④ 说话人 UI（Task 9/10/11）⑤ LLM 猜名（Task 1/7/10）⑥ 回声去重（Task 3/4）⑦ 时间轴对齐（Task 4）。均有任务覆盖。
- 提案 P1 的项：跨会议声纹库（Task 6/7/10）、挂断自动结束（Task 13）、逐字稿编辑/删除/改派（Task 9/11）、说话人管理面板（Task 10）、显示模式设置（Task 12）、SRT/VTT（Task 8/15）、增量纪要（Task 16）、麦克风设备/识别语言（Task 12）、静音/结束提醒（Task 13 的 30 s 倒计时 toast + 继续记录）、标题自动与可编辑（Task 14）。均已覆盖。
- 用户拍板项：LLM 猜名默认开启可关（`speakerGuessEnabled` 默认 true，Task 1/12）；声纹库仅本地（Task 6/12 说明，无同步通道）；方案 B 不做（无任务）。
- 命名一致性：`MeetingSpeaker.speakerId`、`mergedInto`、`guess.evidence/segmentId`、`voiceId/voiceSuggestion`、`speakerAnonymous`、`formatMeetingSegmentSpeaker`、`formatMeetingSpeakerName`、`MeetingVoiceProfile`、`VOICE_ENGINE_SPEAKER_ASSET`、`buildSpeakerModelCandidates`、`SpeakerClusterer`、`findRecentEcho`、`MeetingVoiceLibrary`、`matchVoiceLibrary`、`startMeetingAutoEndLoop` 在各任务间一致。
