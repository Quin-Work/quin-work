# 对话底部用量状态栏 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Quin Work 对话输入框下方重建 ZCode 插件式的常驻用量状态栏：速度、本轮、会话、上下文、工具、今日、子智能体、额度。

**Architecture:** 数据面复用 v4 快照（`usage.contextWindow`/`usage.cumulative`）并为 `turnHeader` 补投影本轮用量；renderer 纯计算渲染，不直接联网；额度查询在 services 层按厂商适配器执行，凭据加密存 `credentials.json`。

**Tech Stack:** TypeScript、React 19、zod 4.6.5、vitest、Node SQLite（agent 侧）、Electron host 进程。

## Global Constraints

- **不执行任何 git 命令**（含 commit/stash/branch）：本仓库约定提交由用户手动完成；每个任务末尾只写「建议提交信息」。
- 不采用注入、不改宿主程序文件；不读取其他应用的数据库或凭据。
- renderer 不发起网络请求；额度请求只在 services/host 进程执行，仅 https、域名白名单、同域中转。
- 查不到不补零：`unsupported`/`auth_failed`/`no_parse` 各有独立文案。
- 不引入遥测：不上报用量或额度数据。
- 新文件 ≤ 400 行；单函数 ≤ 50 行，避免 >4 层嵌套。
- UI 只用 `packages/ui/src/components/ui/` 现成件与四套主题变量，禁止硬编码色值。
- 文案必须同时补 `packages/ui/src/i18n/locales/zh-CN.ts` 与 `en-US.ts`。
- 禁止 `console.log`；错误走既有反馈组件或返回值。
- 协议扩展只加**可选**字段，旧快照读到 `undefined` 时降级为未知。

---

## 文件结构

**新增（renderer）**

| 文件 | 职责 |
|---|---|
| `packages/ui/src/v4/composer/usageStatusBar/formatUsage.ts` | token 万/亿、百分比、剩余量、时长格式化 |
| `packages/ui/src/v4/composer/usageStatusBar/computeSpeed.ts` | 完成态 TPS 与窗口有效性 |
| `packages/ui/src/v4/composer/usageStatusBar/streamRateTracker.ts` | 流式字符增量估算 |
| `packages/ui/src/v4/composer/usageStatusBar/resolveUsageStatusModel.ts` | 快照 → 状态栏视图模型 |
| `packages/ui/src/v4/composer/usageStatusBar/UsageStatusGroup.tsx` | 单组展示 + Tooltip |
| `packages/ui/src/v4/composer/usageStatusBar/V4UsageStatusBar.tsx` | 状态栏容器 |

**新增（services）**

| 文件 | 职责 |
|---|---|
| `packages/services/src/usage-stats/providers/types.ts` | 适配器与归一结果类型 |
| `packages/services/src/usage-stats/providers/registry.ts` | 厂商识别与注册表 |
| `packages/services/src/usage-stats/providers/queryRunner.ts` | TTL、退避、并发、超时、指纹 |
| `packages/services/src/usage-stats/providers/adapters/deepseek.ts` | DeepSeek 余额 |
| `packages/services/src/usage-stats/providers/adapters/openrouter.ts` | OpenRouter credits |
| `packages/services/src/usage-stats/providers/adapters/bigmodelZai.ts` | BigModel / Z.ai 套餐窗口 |

**改动**

| 文件 | 改动 |
|---|---|
| `apps/quin-cli/packages/contracts/src/events/session.events.ts` | `ModelCompletePayload` 增加可选 `timeToFirstTokenMs` |
| `apps/quin-cli/packages/core/src/runtime/methods/usage-observability.ts` | 导出 `firstModelTokenAt` |
| `apps/quin-cli/packages/core/src/runtime/methods/turn-model-step.ts` | ModelComplete 事件带 TTFT |
| `apps/quin-cli/packages/bootstrap/src/quin-protocol-v4/product-projection.ts` | turnHeader 累加本轮字段 + 恢复种子 |
| `packages/shared/src/quin-protocol-v4/rows.ts` | turnHeader 8 个可选字段 |
| `packages/ui/src/v4/ConversationComposer.tsx` | 挂载状态栏 |
| `packages/provider/src/config/provider-data-schema.ts` | `usageQuery` 可选结构 |
| `packages/provider/src/config/provider-config.ts` | 字段 + `toJSON()` + `overlay()` |
| `packages/ui/src/settings/model-provider-section/ProviderDraftSave.ts` | 草稿补丁 |
| `packages/ui/src/settings/model-provider-section/ProviderCardSections.tsx` | 挂载新区块 |
| `packages/services/src/usage-stats/usageStatsService.ts` | 额度查询接线 |
| `packages/ui/src/i18n/locales/zh-CN.ts` / `en-US.ts` | 新增文案 |

---

## P0：协议与骨架

### Task 1: turnHeader 协议字段与 TTFT 上游化

**Files:**
- Modify: `apps/quin-cli/packages/contracts/src/events/session.events.ts:821-842`
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/usage-observability.ts`（导出 `firstModelTokenAt`）
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/turn-model-step.ts:619-640`
- Modify: `packages/shared/src/quin-protocol-v4/rows.ts:66-110`
- Test: `packages/shared/test/v4TurnHeaderUsage.test.ts`

**Interfaces:**
- Produces: `TurnHeaderRow` 新增可选字段 `inputTokens`、`cacheReadTokens`、`cacheWriteTokens`、`reasoningTokens`、`modelRequestCount`、`toolCallCount`、`toolErrorCount`、`timeToFirstTokenMs`；`ModelCompletePayload.timeToFirstTokenMs?: number`。

- [ ] **Step 1: 写失败测试**

创建 `packages/shared/test/v4TurnHeaderUsage.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { turnHeaderRowSchema } from "../src/quin-protocol-v4/rows.js";

const OPTIONAL_USAGE_FIELDS = [
  "inputTokens",
  "cacheReadTokens",
  "cacheWriteTokens",
  "reasoningTokens",
  "modelRequestCount",
  "toolCallCount",
  "toolErrorCount",
  "timeToFirstTokenMs",
] as const;

describe("turnHeader 用量字段", () => {
  it("全部为可选，旧快照缺失时不报错", () => {
    for (const field of OPTIONAL_USAGE_FIELDS) {
      const schema = turnHeaderRowSchema.shape[field];
      expect(schema, field).toBeDefined();
      expect(schema.isOptional(), field).toBe(true);
    }
  });

  it("新字段接受合法值", () => {
    const parsed = turnHeaderRowSchema.shape.inputTokens.parse(1234);
    expect(parsed).toBe(1234);
    expect(turnHeaderRowSchema.shape.timeToFirstTokenMs.parse(4900)).toBe(4900);
  });

  it("拒绝负数", () => {
    expect(turnHeaderRowSchema.shape.outputTokens.safeParse(-1).success).toBe(false);
    expect(turnHeaderRowSchema.shape.cacheReadTokens.safeParse(-1).success).toBe(false);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm vitest run packages/shared/test/v4TurnHeaderUsage.test.ts`
Expected: FAIL —— `turnHeaderRowSchema.shape.inputTokens` 为 `undefined`。

- [ ] **Step 3: 扩展 schema**

在 `packages/shared/src/quin-protocol-v4/rows.ts` 的 `turnHeaderRowSchema` 中，`outputTokens` 之后追加：

```ts
  // 本轮请求级用量（additive，旧快照缺省）。对话底部状态栏消费。
  inputTokens: z.number().int().nonnegative().optional(),
  cacheReadTokens: z.number().int().nonnegative().optional(),
  cacheWriteTokens: z.number().int().nonnegative().optional(),
  reasoningTokens: z.number().int().nonnegative().optional(),
  modelRequestCount: z.number().int().nonnegative().optional(),
  toolCallCount: z.number().int().nonnegative().optional(),
  toolErrorCount: z.number().int().nonnegative().optional(),
  timeToFirstTokenMs: z.number().nonnegative().optional(),
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm vitest run packages/shared/test/v4TurnHeaderUsage.test.ts`
Expected: PASS（3 个用例）。

- [ ] **Step 5: 补 TTFT 到 ModelComplete payload**

`apps/quin-cli/packages/contracts/src/events/session.events.ts` 的 `ModelCompletePayload` 增加：

```ts
  /** 首个模型 token 相对请求开始的毫秒数；无网络事件证据时缺省。 */
  timeToFirstTokenMs?: number;
```

`apps/quin-cli/packages/core/src/runtime/methods/usage-observability.ts` 把 `function firstModelTokenAt` 改为 `export function firstModelTokenAt`。

`apps/quin-cli/packages/core/src/runtime/methods/turn-model-step.ts` 构造 `modelCompleteEvent` 处（`operationPayload`），在 `toolCallCount: toolCalls.length,` 之后追加：

```ts
      ...(() => {
        const firstTokenAt = firstModelTokenAt(state.events, networkEventStartIndex);
        return firstTokenAt === undefined
          ? {}
          : { timeToFirstTokenMs: Math.max(0, firstTokenAt - modelStartedAt) };
      })(),
```

并在该文件顶部按既有相对路径导入 `firstModelTokenAt`（与 `recordModelUsageFact` 同源模块）。

- [ ] **Step 6: 类型检查**

Run: `npx tsc -p packages/desktop/tsconfig.main.json --noEmit`（若改动涉及 main）与 `pnpm typecheck`
Expected: 不新增错误；`packages/desktop` 基线既有 6 个错误保持不变。

- [ ] **Step 7: 建议提交信息（用户手动）**

`feat: 为 turnHeader 补充本轮用量与首字延迟字段`

---

### Task 2: CLI 投影累加与恢复种子

**Files:**
- Modify: `apps/quin-cli/packages/bootstrap/src/quin-protocol-v4/product-projection.ts:4840-4855`、恢复种子 `:667-725`
- Test: `apps/quin-cli/packages/bootstrap/test/v4TurnHeaderUsageProjection.test.ts`（新建；若该目录测试命名不同，按同目录既有 `*.test.ts` 命名）

**Interfaces:**
- Consumes: Task 1 的可选字段。
- Produces: 主轮每次 `ModelComplete` 后，`turnHeader` 累计 `inputTokens/cacheReadTokens/cacheWriteTokens/reasoningTokens/modelRequestCount/toolCallCount/timeToFirstTokenMs`。

- [ ] **Step 1: 写失败测试**

在既有投影测试目录新建测试，复用同目录已有测试的「构造 projection + 喂 ModelComplete 事件」夹具（参照 `apps/quin-cli/packages/bootstrap/test/` 下同类投影测试的 setup），并在文件顶部加一个读取 helper：

```ts
function readTurnHeader(
  projector: { snapshot(): { rows: { window: ReadonlyArray<{ kind: string; turnId: string }> } } },
  turnId: string,
) {
  const rows = projector.snapshot().rows.window;
  return rows.find((row) => row.kind === "turnHeader" && row.turnId === turnId) as
    | Record<string, number | undefined>
    | undefined;
}
```

断言：

```ts
it("主轮两次 ModelComplete 后 turnHeader 累计本轮用量", () => {
  const header = readTurnHeader(projector, "turn-1");
  expect(header.inputTokens).toBe(2_000);
  expect(header.outputTokens).toBe(300);
  expect(header.cacheReadTokens).toBe(800);
  expect(header.reasoningTokens).toBe(40);
  expect(header.modelRequestCount).toBe(2);
  expect(header.timeToFirstTokenMs).toBe(1_400);
});

it("子代理轮不累加到主 turnHeader", () => {
  expect(readTurnHeader(projector, "turn-1").inputTokens).toBeUndefined();
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run apps/quin-cli/packages/bootstrap/test/v4TurnHeaderUsageProjection.test.ts`
Expected: FAIL —— 字段为 `undefined`。

- [ ] **Step 3: 实现累加**

`product-projection.ts` 中把现有 `...(isMainTurn ? { outputTokens: ... } : {})` 替换为：

```ts
            ...(isMainTurn
              ? {
                  outputTokens: (headerRow.outputTokens ?? 0) + (usage.outputTokens ?? 0),
                  inputTokens: (headerRow.inputTokens ?? 0) + (usage.inputTokens ?? 0),
                  cacheReadTokens: (headerRow.cacheReadTokens ?? 0) + (usage.cacheReadTokens ?? 0),
                  cacheWriteTokens: (headerRow.cacheWriteTokens ?? 0) + (usage.cacheWriteTokens ?? 0),
                  reasoningTokens: (headerRow.reasoningTokens ?? 0) + (usage.reasoningTokens ?? 0),
                  modelRequestCount: (headerRow.modelRequestCount ?? 0) + 1,
                  toolCallCount: (headerRow.toolCallCount ?? 0) + (payload.toolCallCount ?? 0),
                  ...(payload.timeToFirstTokenMs !== undefined && headerRow.timeToFirstTokenMs === undefined
                    ? { timeToFirstTokenMs: payload.timeToFirstTokenMs }
                    : {}),
                }
              : {}),
```

`toolErrorCount` 由后续工具事件维护；P0 不在 ModelComplete 累加（P3 Task 14 接入工具生命周期）。

- [ ] **Step 4: 恢复种子回填**

在 `product-projection.ts` 的会话恢复种子（`:667-725`，构造初始 `turnHeader` 的位置）按 `turn_usage` 读取值回填同名字段；读取不到时保持缺省。若该处只有事件重放而无 DB 读取，则跳过种子回填，并在代码注释写明「重开会话后的本轮明细依赖 DB 恢复链路，缺失时 UI 降级为未知」。

- [ ] **Step 5: 运行测试**

Run: `pnpm vitest run apps/quin-cli/packages/bootstrap/test/v4TurnHeaderUsageProjection.test.ts`
Expected: PASS。

- [ ] **Step 6: 建议提交信息（用户手动）**

`feat: 主轮 turnHeader 投影累计本轮用量`

---

### Task 3: 状态栏纯函数

**Files:**
- Create: `packages/ui/src/v4/composer/usageStatusBar/formatUsage.ts`
- Create: `packages/ui/src/v4/composer/usageStatusBar/computeSpeed.ts`
- Test: `packages/ui/test/usageStatusBarFormat.test.ts`

**Interfaces:**
- Produces:
  - `formatTokens(n: number, locale: string): string`
  - `formatDuration(ms: number): string`
  - `formatPercent(value: number): string`
  - `computeTokenRate(input: { outputTokens?: number; modelDurationMs?: number; activeMs?: number }): number | null`
  - `computeCacheHitRate(input: { cacheReadTokens?: number; inputTokens?: number }): number | null`
  - `computeContextRemaining(input: { usedTokens: number; maxTokens: number; autoCompactThresholdTokens: number | null }): { remaining: number; percent: number; toCompactThreshold: number | null }`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatPercent,
  formatTokens,
} from "../src/v4/composer/usageStatusBar/formatUsage.js";
import {
  computeCacheHitRate,
  computeContextRemaining,
  computeTokenRate,
} from "../src/v4/composer/usageStatusBar/computeSpeed.js";

describe("formatTokens", () => {
  it("中文按万/亿", () => {
    expect(formatTokens(9_999, "zh-CN")).toBe("9,999");
    expect(formatTokens(29_770, "zh-CN")).toBe("2.98万");
    expect(formatTokens(1_094_000, "zh-CN")).toBe("109.4万");
    expect(formatTokens(100_000_000, "zh-CN")).toBe("1亿");
  });
  it("英文按 K/M/B", () => {
    expect(formatTokens(29_770, "en-US")).toBe("29.77K");
    expect(formatTokens(1_094_000, "en-US")).toBe("1.09M");
  });
});

describe("computeTokenRate", () => {
  it("优先用 modelDurationMs", () => {
    expect(computeTokenRate({ outputTokens: 400, modelDurationMs: 5_000 })).toBe(80);
  });
  it("缺失时回退 activeMs", () => {
    expect(computeTokenRate({ outputTokens: 300, activeMs: 10_000 })).toBe(30);
  });
  it("窗口越界返回 null", () => {
    expect(computeTokenRate({ outputTokens: 400, modelDurationMs: 100 })).toBeNull();
    expect(computeTokenRate({ outputTokens: 0, modelDurationMs: 5_000 })).toBeNull();
    expect(computeTokenRate({ outputTokens: 400 })).toBeNull();
  });
});

describe("computeCacheHitRate", () => {
  it("缓存读取占输入比例", () => {
    expect(computeCacheHitRate({ cacheReadTokens: 900, inputTokens: 1_000 })).toBe(90);
  });
  it("输入为 0 或缺失返回 null", () => {
    expect(computeCacheHitRate({ cacheReadTokens: 0, inputTokens: 0 })).toBeNull();
    expect(computeCacheHitRate({})).toBeNull();
  });
});

describe("computeContextRemaining", () => {
  it("计算剩余与阈值差", () => {
    expect(
      computeContextRemaining({ usedTokens: 860_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 900_000 }),
    ).toEqual({ remaining: 140_000, percent: 14, toCompactThreshold: 40_000 });
  });
  it("超限时不为负", () => {
    expect(
      computeContextRemaining({ usedTokens: 1_100_000, maxTokens: 1_000_000, autoCompactThresholdTokens: null }),
    ).toEqual({ remaining: 0, percent: 0, toCompactThreshold: null });
  });
});

describe("formatDuration / formatPercent", () => {
  it("秒级一位小数", () => {
    expect(formatDuration(45_600)).toBe("45.6s");
    expect(formatDuration(4_900)).toBe("4.9s");
  });
  it("百分比四舍五入", () => {
    expect(formatPercent(86.4)).toBe("86%");
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/usageStatusBarFormat.test.ts`
Expected: FAIL —— 模块不存在。

- [ ] **Step 3: 实现**

`formatUsage.ts`：

```ts
const MIN_GEN_MS = 200;
const MAX_GEN_MS = 3_600_000;

function trimFixed(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}

export function formatTokens(n: number, locale: string): string {
  const zh = locale.toLowerCase().startsWith("zh");
  if (zh && n >= 1e8) return `${trimFixed(n / 1e8)}亿`;
  if (zh && n >= 1e4) return `${trimFixed(n / 1e4)}万`;
  if (!zh && n >= 1e9) return `${trimFixed(n / 1e9)}B`;
  if (!zh && n >= 1e6) return `${trimFixed(n / 1e6)}M`;
  if (!zh && n >= 1e3) return `${trimFixed(n / 1e3)}K`;
  return n.toLocaleString(zh ? "zh-CN" : "en-US");
}

export function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

export { MIN_GEN_MS, MAX_GEN_MS };
```

`computeSpeed.ts`：

```ts
import { MAX_GEN_MS, MIN_GEN_MS } from "./formatUsage.js";

export function computeTokenRate(input: {
  outputTokens?: number;
  modelDurationMs?: number;
  activeMs?: number;
}): number | null {
  const output = input.outputTokens;
  const duration = input.modelDurationMs ?? input.activeMs;
  if (output === undefined || output <= 0) return null;
  if (duration === undefined || duration < MIN_GEN_MS || duration >= MAX_GEN_MS) return null;
  return Math.round((output / duration) * 1000 * 10) / 10;
}

export function computeCacheHitRate(input: {
  cacheReadTokens?: number;
  inputTokens?: number;
}): number | null {
  const inputTokens = input.inputTokens;
  const cacheRead = input.cacheReadTokens;
  if (!inputTokens || inputTokens <= 0 || cacheRead === undefined) return null;
  return Math.min(100, Math.max(0, (cacheRead / inputTokens) * 100));
}

export function computeContextRemaining(input: {
  usedTokens: number;
  maxTokens: number;
  autoCompactThresholdTokens: number | null;
}): { remaining: number; percent: number; toCompactThreshold: number | null } {
  const remaining = Math.max(0, input.maxTokens - input.usedTokens);
  const percent = input.maxTokens > 0 ? (remaining / input.maxTokens) * 100 : 0;
  const toCompactThreshold =
    input.autoCompactThresholdTokens === null
      ? null
      : Math.max(0, input.autoCompactThresholdTokens - input.usedTokens);
  return { remaining, percent, toCompactThreshold };
}
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/ui/test/usageStatusBarFormat.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 添加用量状态栏格式化与速率计算`

---

### Task 4: 状态栏组件与挂载

**Files:**
- Create: `packages/ui/src/v4/composer/usageStatusBar/UsageStatusGroup.tsx`
- Create: `packages/ui/src/v4/composer/usageStatusBar/V4UsageStatusBar.tsx`
- Modify: `packages/ui/src/v4/ConversationComposer.tsx:2487-2495`
- Modify: `packages/ui/src/i18n/locales/zh-CN.ts`、`en-US.ts`
- Test: `packages/ui/test/v4UsageStatusBar.test.ts`

**Interfaces:**
- Consumes: `SessionUsageState | null`、`TurnHeaderRow | null`、`locale`、`providerLabel?: string`。
- Produces: `<V4UsageStatusBar usage turn locale providerLabel quotaSlot? />`；供 Task 6/7 扩充分组。

- [ ] **Step 1: 写失败测试**

```ts
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";

const usage = {
  contextWindow: { usedTokens: 860_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 900_000 },
  cumulative: { inputTokens: 900_000, outputTokens: 194_000, cacheReadTokens: 800_000, cacheWriteTokens: 0 },
};

describe("V4UsageStatusBar", () => {
  it("渲染速度之外的零值分组而不隐藏", () => {
    const html = renderToStaticMarkup(
      <V4UsageStatusBar usage={usage} turn={null} locale="zh-CN" />,
    );
    expect(html).toContain('data-usage-statusbar="true"');
    expect(html).toContain("14%");
  });

  it("上下文为空时显示 —", () => {
    const html = renderToStaticMarkup(
      <V4UsageStatusBar usage={{ ...usage, contextWindow: null }} turn={null} locale="zh-CN" />,
    );
    expect(html).toContain("data-usage-statusbar-empty");
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/v4UsageStatusBar.test.ts`
Expected: FAIL —— 组件不存在。

- [ ] **Step 3: 实现分组组件**

`UsageStatusGroup.tsx`：

```tsx
import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.js";
import { cn } from "@/lib/utils.js";

export function UsageStatusGroup(props: {
  icon: ReactNode;
  value: string;
  detail?: ReactNode;
  tone?: "default" | "error";
  testId?: string;
}) {
  const body = (
    <span
      className={cn(
        "inline-flex items-center gap-1 tabular-nums",
        props.tone === "error" ? "text-destructive" : undefined,
      )}
      data-testid={props.testId}
    >
      <span className="inline-flex size-3 items-center justify-center text-muted-foreground">
        {props.icon}
      </span>
      <span>{props.value}</span>
    </span>
  );
  if (!props.detail) return body;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent side="top">{props.detail}</TooltipContent>
    </Tooltip>
  );
}
```

`V4UsageStatusBar.tsx`：

```tsx
import { Activity, ArrowRightLeft, CalendarDays, Gauge, PencilRuler, Users } from "lucide-react";
import type { SessionUsageState, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import { computeContextRemaining } from "./computeSpeed.js";
import { formatPercent } from "./formatUsage.js";
import { UsageStatusGroup } from "./UsageStatusGroup.js";

export function V4UsageStatusBar(props: {
  usage: SessionUsageState | null;
  turn: TurnHeaderRow | null;
  locale: string;
  providerLabel?: string;
}) {
  const context = props.usage?.contextWindow;
  const remaining = context
    ? computeContextRemaining({
        usedTokens: context.usedTokens,
        maxTokens: context.maxTokens,
        autoCompactThresholdTokens: context.autoCompactThresholdTokens,
      })
    : null;

  return (
    <div
      className="mt-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] text-muted-foreground"
      data-usage-statusbar="true"
    >
      <UsageStatusGroup icon={<Gauge className="size-3" />} value="0 t/s" testId="usage-statusbar-speed" />
      <UsageStatusGroup icon={<Activity className="size-3" />} value="0 0次" testId="usage-statusbar-turn" />
      <UsageStatusGroup icon={<ArrowRightLeft className="size-3" />} value="0 0轮" testId="usage-statusbar-session" />
      {context && remaining ? (
        <UsageStatusGroup
          icon={<PencilRuler className="size-3" />}
          value={formatPercent(remaining.percent)}
          testId="usage-statusbar-context"
        />
      ) : (
        <span data-usage-statusbar-empty="true">—</span>
      )}
      <UsageStatusGroup icon={<CalendarDays className="size-3" />} value="0" testId="usage-statusbar-today" />
      <UsageStatusGroup icon={<Users className="size-3" />} value="0" testId="usage-statusbar-subagent" />
    </div>
  );
}
```

> 图标名以仓库已装 lucide 版本为准；若某个图标不存在，换成 `Activity`/`Gauge` 等确定性存在的图标。

- [ ] **Step 4: 挂载**

`ConversationComposer.tsx` 中，在 `</div>`（编辑器容器结束，`:2494`）之后、快捷任务块（`:2495`）之前插入：

```tsx
        <V4UsageStatusBar
          usage={composerUsage}
          turn={latestTurnHeader}
          locale={locale}
          providerLabel={provider?.providerName}
        />
```

其中 `latestTurnHeader` 在同文件内由既有 `snapshot.rows.window` 派生（P1 Task 6 抽成选择器前，可先用内联 `useMemo`）：

```tsx
  const latestTurnHeader = useMemo(() => {
    const rows = snapshot?.rows.window ?? [];
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const row = rows[i];
      if (row?.kind === "turnHeader") return row;
    }
    return null;
  }, [snapshot?.rows.window]);
```

- [ ] **Step 5: 补 i18n**

两个 locale 文件各加（值按语言）：

```ts
  "usageStatusBar.speed": "速度",
  "usageStatusBar.turn": "本轮",
  "usageStatusBar.session": "会话",
  "usageStatusBar.context": "上下文",
  "usageStatusBar.today": "今日",
  "usageStatusBar.subagent": "子智能体",
  "usageStatusBar.tool": "工具",
  "usageStatusBar.quota": "额度",
  "usageStatusBar.unknown": "—",
```

- [ ] **Step 6: 运行测试与类型检查**

Run: `pnpm vitest run packages/ui/test/v4UsageStatusBar.test.ts && pnpm typecheck`
Expected: PASS；typecheck 无新增错误。

- [ ] **Step 7: 建议提交信息（用户手动）**

`feat: 对话输入框下方新增用量状态栏骨架`

---

## P1：核心四项

### Task 5: 流式速度估算

**Files:**
- Create: `packages/ui/src/v4/composer/usageStatusBar/streamRateTracker.ts`
- Test: `packages/ui/test/usageStatusBarStreamRate.test.ts`

**Interfaces:**
- Produces: `createStreamRateTracker(now?: () => number)` → `{ ingest(rows: readonly ConversationRow[]): void; read(): number | null; reset(): void }`。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { createStreamRateTracker } from "../src/v4/composer/usageStatusBar/streamRateTracker.js";

function rows(turnId: string, text: string, complete = false) {
  return [
    { kind: "turnHeader", turnId, state: complete ? "completedSuccess" : "running" },
    { kind: "assistantText", turnId, text },
  ] as never;
}

describe("createStreamRateTracker", () => {
  it("按字符增量估算速率", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 3_000;
    tracker.ingest(rows("t1", "a".repeat(500)));
    expect(tracker.read()).toBe(200);
  });

  it("完成后清空并返回 null", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 3_000;
    tracker.ingest(rows("t1", "a".repeat(500), true));
    expect(tracker.read()).toBeNull();
  });

  it("切换轮次后重新计时", () => {
    let t = 1_000;
    const tracker = createStreamRateTracker(() => t);
    tracker.ingest(rows("t1", "a".repeat(100)));
    t = 2_000;
    tracker.ingest(rows("t2", "b".repeat(50)));
    expect(tracker.read()).toBeNull();
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/usageStatusBarStreamRate.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

```ts
import type { ConversationRow } from "@quin/shared/quin-protocol-v4";

const MAX_IDLE_MS = 2_000;
const MIN_WINDOW_MS = 200;

interface Sample {
  at: number;
  characters: number;
}

export function createStreamRateTracker(now: () => number = () => performance.now()) {
  let turnId: string | null = null;
  let samples: Sample[] = [];

  function reset(): void {
    turnId = null;
    samples = [];
  }

  function ingest(rows: readonly ConversationRow[]): void {
    const header = rows.find((row) => row.kind === "turnHeader");
    if (!header || header.kind !== "turnHeader") return reset();
    const complete =
      header.state === "completedSuccess" || header.state === "completedInterrupted" || header.state === "failed";
    if (complete || header.turnId !== turnId) {
      reset();
      if (complete) return;
      turnId = header.turnId;
    }
    let characters = 0;
    for (const row of rows) {
      if (row.turnId !== turnId) continue;
      if (row.kind === "assistantText" || row.kind === "reasoning") {
        characters += Array.from(row.text).length;
      }
    }
    const at = now();
    const last = samples[samples.length - 1];
    if (last && last.characters === characters && at - last.at > MAX_IDLE_MS) {
      samples = [{ at, characters }];
      return;
    }
    if (!last || last.characters !== characters) {
      samples.push({ at, characters });
      while (samples.length > 2 && samples[1]!.at < at - MAX_IDLE_MS) samples.shift();
    }
  }

  function read(): number | null {
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (!first || !last || first === last) return null;
    const at = now();
    if (at - last.at > MAX_IDLE_MS) return null;
    const elapsed = at - first.at;
    if (elapsed < MIN_WINDOW_MS) return null;
    return Math.round(((last.characters - first.characters) * 1000 * 10) / elapsed) / 10;
  }

  return { ingest, read, reset };
}
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/ui/test/usageStatusBarStreamRate.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 状态栏流式速度估算`

---

### Task 6: 视图模型与核心四项接线

**Files:**
- Create: `packages/ui/src/v4/composer/usageStatusBar/resolveUsageStatusModel.ts`
- Modify: `packages/ui/src/v4/composer/usageStatusBar/V4UsageStatusBar.tsx`
- Modify: `packages/ui/src/v4/ConversationComposer.tsx`
- Test: `packages/ui/test/usageStatusBarModel.test.ts`

**Interfaces:**
- Consumes: `SessionUsageState`、`TurnHeaderRow`、流式速率。
- Produces: `resolveUsageStatusModel(input): UsageStatusModel`，含 `speed`、`turn`、`session`、`context` 四组已格式化字符串。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { resolveUsageStatusModel } from "../src/v4/composer/usageStatusBar/resolveUsageStatusModel.js";

describe("resolveUsageStatusModel", () => {
  it("无数据时本地指标为 0，速度为 —", () => {
    const model = resolveUsageStatusModel({ usage: null, turn: null, locale: "zh-CN", streamRate: null });
    expect(model.speed).toBe("—");
    expect(model.turn).toBe("0 0次");
    expect(model.session).toBe("0 0轮");
  });

  it("完成态优先使用真实速率", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: {
        kind: "turnHeader",
        turnId: "t1",
        state: "completedSuccess",
        startedAt: 0,
        outputTokens: 400,
        modelDurationMs: 5_000,
        inputTokens: 1_000,
        cacheReadTokens: 900,
        modelRequestCount: 2,
        timeToFirstTokenMs: 1_400,
      } as never,
      locale: "zh-CN",
      streamRate: 120,
    });
    expect(model.speed).toBe("80 t/s");
    expect(model.turn).toBe("1,400 2次 5.0s ⇒ 1.4s");
  });

  it("流式阶段用估算速率", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: { kind: "turnHeader", turnId: "t1", state: "running", startedAt: 0 } as never,
      locale: "zh-CN",
      streamRate: 42.5,
    });
    expect(model.speed).toBe("42.5 t/s");
  });

  it("会话累计与上下文", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: { usedTokens: 860_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 900_000 },
        cumulative: { inputTokens: 900_000, outputTokens: 194_000, cacheReadTokens: 800_000, cacheWriteTokens: 0 },
      },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
    });
    expect(model.session).toBe("109.4万");
    expect(model.context).toBe("14%");
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/usageStatusBarModel.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现视图模型**

```ts
import type { SessionUsageState, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import {
  computeCacheHitRate,
  computeContextRemaining,
  computeTokenRate,
} from "./computeSpeed.js";
import { formatDuration, formatPercent, formatTokens } from "./formatUsage.js";

export interface UsageStatusModel {
  speed: string;
  turn: string;
  turnDetail: string;
  session: string;
  sessionDetail: string;
  context: string;
  contextDetail: string;
}

function turnText(turn: TurnHeaderRow | null, locale: string): string {
  if (!turn) return `0 0次`;
  const total = (turn.inputTokens ?? 0) + (turn.outputTokens ?? 0);
  const parts = [`${formatTokens(total, locale)} ${turn.modelRequestCount ?? 0}次`];
  const duration = turn.activeMs ?? (turn.endedAt !== undefined ? turn.endedAt - turn.startedAt : undefined);
  if (duration !== undefined) parts.push(formatDuration(duration));
  if (turn.timeToFirstTokenMs !== undefined) parts.push(`⇒ ${formatDuration(turn.timeToFirstTokenMs)}`);
  return parts.join(" ");
}

export function resolveUsageStatusModel(input: {
  usage: SessionUsageState | null;
  turn: TurnHeaderRow | null;
  locale: string;
  streamRate: number | null;
}): UsageStatusModel {
  const { usage, turn, locale, streamRate } = input;
  const realRate = turn ? computeTokenRate(turn) : null;
  const rate = realRate ?? streamRate;
  const speed = rate === null ? "—" : `${rate.toFixed(1).replace(/\.0$/, "")} t/s`;

  const cumulative = usage?.cumulative;
  const sessionTotal = cumulative ? cumulative.inputTokens + cumulative.outputTokens : 0;
  const session = formatTokens(sessionTotal, locale);
  const hitRate = cumulative ? computeCacheHitRate(cumulative) : null;
  const sessionDetail = [
    `input ${formatTokens(cumulative?.inputTokens ?? 0, locale)}`,
    `output ${formatTokens(cumulative?.outputTokens ?? 0, locale)}`,
    hitRate === null ? null : `缓存 ${formatPercent(hitRate)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const context = usage?.contextWindow;
  const remaining = context
    ? computeContextRemaining({
        usedTokens: context.usedTokens,
        maxTokens: context.maxTokens,
        autoCompactThresholdTokens: context.autoCompactThresholdTokens,
      })
    : null;
  const contextText = remaining ? formatPercent(remaining.percent) : "—";
  const contextDetail = context
    ? `${formatTokens(context.usedTokens, locale)} / ${formatTokens(context.maxTokens, locale)}`
    : "";

  const turnDetail = turn
    ? [
        `input ${formatTokens(turn.inputTokens ?? 0, locale)}`,
        `output ${formatTokens(turn.outputTokens ?? 0, locale)}`,
        `思考 ${formatTokens(turn.reasoningTokens ?? 0, locale)}`,
        `缓存读 ${formatTokens(turn.cacheReadTokens ?? 0, locale)}`,
        `请求 ${turn.modelRequestCount ?? 0}`,
      ].join(" · ")
    : "";

  return {
    speed,
    turn: turnText(turn, locale),
    turnDetail,
    session,
    sessionDetail,
    context: contextText,
    contextDetail,
  };
}
```

- [ ] **Step 4: 组件改用视图模型**

`V4UsageStatusBar.tsx` 内部调用 `resolveUsageStatusModel`，把占位字符串替换为 `model.speed`/`model.turn`/`model.session`/`model.context`，并给每组传 `detail`。

- [ ] **Step 5: Composer 接入流式 tracker**

在 `ConversationComposer.tsx` 中：

```tsx
  const streamTrackerRef = useRef(createStreamRateTracker());
  const [streamRate, setStreamRate] = useState<number | null>(null);
  const rowsWindow = snapshot?.rows.window;
  useEffect(() => {
    if (!rowsWindow) return;
    streamTrackerRef.current.ingest(rowsWindow);
    setStreamRate(streamTrackerRef.current.read());
  }, [rowsWindow]);
```

并把 `streamRate` 传给 `<V4UsageStatusBar />`。

- [ ] **Step 6: 运行测试**

Run: `pnpm vitest run packages/ui/test/usageStatusBarModel.test.ts packages/ui/test/usageStatusBarFormat.test.ts packages/ui/test/v4UsageStatusBar.test.ts`
Expected: PASS。

- [ ] **Step 7: 建议提交信息（用户手动）**

`feat: 状态栏接入速度与本轮/会话/上下文数据`

---

### Task 7: 悬停明细与窄窗折叠

**Files:**
- Modify: `packages/ui/src/v4/composer/usageStatusBar/V4UsageStatusBar.tsx`
- Test: `packages/ui/test/v4UsageStatusBarLayout.test.ts`

**Interfaces:**
- Produces: 各组 `detail`；`data-usage-statusbar-priority` 标记用于 CSS 折叠。

- [ ] **Step 1: 写失败测试**

```ts
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";

const usage = {
  contextWindow: { usedTokens: 500_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 800_000 },
  cumulative: { inputTokens: 100_000, outputTokens: 20_000, cacheReadTokens: 90_000, cacheWriteTokens: 0 },
};

it("低优先级分组带折叠标记", () => {
  const html = renderToStaticMarkup(<V4UsageStatusBar usage={usage} turn={null} locale="zh-CN" />);
  expect(html).toContain('data-usage-statusbar-priority="low"');
  expect(html).toContain('data-usage-statusbar-priority="high"');
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/v4UsageStatusBarLayout.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现优先级与折叠**

在 `UsageStatusGroup` 增加 `priority: "high" | "low"`，渲染为 `data-usage-statusbar-priority={priority}`。容器加 `@container`，用 Tailwind 容器查询类隐藏低优先级分组：

```tsx
className="... [container-type:inline-size]"
```

低优先级分组外壳：`className="hidden @[520px]:inline-flex"`；高优先级保持 `inline-flex`。

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/ui/test/v4UsageStatusBarLayout.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 状态栏悬停明细与窄窗折叠`

---

## P2：额度子系统

### Task 8: 适配器类型与注册表

**Files:**
- Create: `packages/services/src/usage-stats/providers/types.ts`
- Create: `packages/services/src/usage-stats/providers/registry.ts`
- Test: `packages/services/test/usageBalanceRegistry.test.ts`

**Interfaces:**
- Produces:
  - `UsageBalanceAdapter`、`UsageBalanceSnapshot`、`UsageBalanceUnavailableReason`
  - `resolveUsageBalanceAdapter(ctx: { providerId: string; templateId?: string; baseUrl?: string }): UsageBalanceAdapter | null`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { resolveUsageBalanceAdapter } from "../src/usage-stats/providers/registry.js";
import type { UsageBalanceAdapter } from "../src/usage-stats/providers/types.js";

const fake: UsageBalanceAdapter = {
  id: "fake",
  label: "Fake",
  credential: "reuse-api-key",
  matches: ({ baseUrl }) => baseUrl === "https://api.deepseek.com",
  query: async () => ({
    providerId: "p",
    adapterId: "fake",
    kind: "balance",
    balance: { amount: 1, currency: "CNY" },
    fetchedAt: 0,
  }),
};

describe("resolveUsageBalanceAdapter", () => {
  it("按 baseUrl 命中", () => {
    expect(resolveUsageBalanceAdapter({ providerId: "deepseek", baseUrl: "https://api.deepseek.com" }, [fake])?.id).toBe("fake");
  });
  it("未命中返回 null", () => {
    expect(resolveUsageBalanceAdapter({ providerId: "x", baseUrl: "https://example.com" }, [fake])).toBeNull();
  });
  it("account:* 不匹配余额类适配器", () => {
    expect(resolveUsageBalanceAdapter({ providerId: "account:zai-start-plan" }, [fake])).toBeNull();
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceRegistry.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现类型与注册表**

`types.ts`：

```ts
export type UsageBalanceUnavailableReason =
  | "no_plan"
  | "auth_failed"
  | "unsupported"
  | "parse_error"
  | "network";

export interface UsageBalanceWindow {
  label: string;
  usedPct?: number;
  remaining?: number;
  resetAt?: number;
}

export interface UsageBalanceSnapshot {
  providerId: string;
  adapterId: string;
  kind: "plan" | "balance";
  windows?: UsageBalanceWindow[];
  balance?: { amount: number; currency: string };
  fetchedAt: number;
  stale?: boolean;
  unavailableReason?: UsageBalanceUnavailableReason;
}

export type UsageCredentialMode = "reuse-api-key" | "dedicated" | "account-oauth";

export interface UsageBalanceAdapter {
  id: string;
  label: string;
  credential: UsageCredentialMode;
  credentialFields?: Array<"apiKey" | "accessKeyId" | "secretAccessKey" | "cookie">;
  matches(ctx: { providerId: string; templateId?: string; baseUrl?: string }): boolean;
  query(ctx: {
    providerId: string;
    baseUrl?: string;
    credential: { token: string };
    fetchJson: (url: string, init: { headers: Record<string, string> }) => Promise<unknown>;
  }): Promise<UsageBalanceSnapshot>;
}
```

`registry.ts`：

```ts
import type { UsageBalanceAdapter } from "./types.js";

export function resolveUsageBalanceAdapter(
  ctx: { providerId: string; templateId?: string; baseUrl?: string },
  adapters: readonly UsageBalanceAdapter[],
): UsageBalanceAdapter | null {
  if (ctx.providerId.startsWith("account:")) return null;
  return adapters.find((adapter) => adapter.matches(ctx)) ?? null;
}
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/services/test/usageBalanceRegistry.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 额度适配器类型与注册表`

---

### Task 9: DeepSeek 与 OpenRouter 适配器

**Files:**
- Create: `packages/services/src/usage-stats/providers/adapters/deepseek.ts`
- Create: `packages/services/src/usage-stats/providers/adapters/openrouter.ts`
- Test: `packages/services/test/usageBalanceAdapters.test.ts`

**Interfaces:**
- Produces: `deepseekAdapter`、`openrouterAdapter`，`credential` 分别为 `reuse-api-key`、`dedicated`（`credentialFields: ["apiKey"]`）。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { deepseekAdapter } from "../src/usage-stats/providers/adapters/deepseek.js";
import { openrouterAdapter } from "../src/usage-stats/providers/adapters/openrouter.js";

function jsonOf(body: unknown) {
  return async () => body;
}

describe("deepseekAdapter", () => {
  it("取最大币种余额", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: jsonOf({
        is_available: true,
        balance_infos: [{ currency: "CNY", total_balance: "42.18", granted_balance: "0.00", topped_up_balance: "42.18" }],
      }),
    });
    expect(out.balance).toEqual({ amount: 42.18, currency: "CNY" });
  });

  it("无可用余额时按合法零值", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: jsonOf({ is_available: false, balance_infos: [] }),
    });
    expect(out.balance).toEqual({ amount: 0, currency: "CNY" });
  });

  it("形状不符为 parse_error", async () => {
    const out = await deepseekAdapter.query({
      providerId: "deepseek",
      credential: { token: "k" },
      fetchJson: jsonOf({}),
    });
    expect(out.unavailableReason).toBe("parse_error");
  });
});

describe("openrouterAdapter", () => {
  it("剩余 = credits - usage", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: jsonOf({ data: { total_credits: 50, total_usage: 12.5 } }),
    });
    expect(out.balance).toEqual({ amount: 37.5, currency: "USD" });
  });

  it("缺字段为 parse_error，不当 0", async () => {
    const out = await openrouterAdapter.query({
      providerId: "openrouter",
      credential: { token: "mgmt" },
      fetchJson: jsonOf({ data: { total_credits: 50 } }),
    });
    expect(out.unavailableReason).toBe("parse_error");
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceAdapters.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

`deepseek.ts`：

```ts
import type { UsageBalanceAdapter, UsageBalanceSnapshot } from "../types.js";

const ENDPOINT = "https://api.deepseek.com/user/balance";

function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "deepseek", kind: "balance", fetchedAt: Date.now(), ...patch };
}

function amountOf(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export const deepseekAdapter: UsageBalanceAdapter = {
  id: "deepseek",
  label: "DeepSeek",
  credential: "reuse-api-key",
  matches: ({ providerId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    try {
      return new URL(baseUrl ?? "").hostname === "api.deepseek.com";
    } catch {
      return false;
    }
  },
  async query({ providerId, credential, fetchJson }) {
    try {
      const body = (await fetchJson(ENDPOINT, { headers: { authorization: `Bearer ${credential.token}` } })) as {
        is_available?: boolean;
        balance_infos?: Array<Record<string, unknown>>;
      };
      const infos = Array.isArray(body?.balance_infos) ? body.balance_infos : [];
      if (infos.length === 0) {
        if (body?.is_available === false) return result(providerId, { balance: { amount: 0, currency: "CNY" } });
        return result(providerId, { unavailableReason: "parse_error" });
      }
      const parsed = infos
        .map((info) => {
          const total = amountOf(info.total_balance);
          return total === null ? null : { total, currency: String(info.currency ?? "CNY") };
        })
        .filter((entry): entry is { total: number; currency: string } => entry !== null)
        .sort((a, b) => b.total - a.total);
      if (parsed.length === 0) return result(providerId, { unavailableReason: "parse_error" });
      return result(providerId, { balance: { amount: parsed[0]!.total, currency: parsed[0]!.currency } });
    } catch {
      return result(providerId, { unavailableReason: "network" });
    }
  },
};
```

`openrouter.ts`：

```ts
import type { UsageBalanceAdapter, UsageBalanceSnapshot } from "../types.js";

const ENDPOINT = "https://openrouter.ai/api/v1/credits";

function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "openrouter", kind: "balance", fetchedAt: Date.now(), ...patch };
}

export const openrouterAdapter: UsageBalanceAdapter = {
  id: "openrouter",
  label: "OpenRouter",
  credential: "dedicated",
  credentialFields: ["apiKey"],
  matches: ({ providerId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    try {
      return new URL(baseUrl ?? "").hostname === "openrouter.ai";
    } catch {
      return false;
    }
  },
  async query({ providerId, credential, fetchJson }) {
    try {
      const body = (await fetchJson(ENDPOINT, { headers: { authorization: `Bearer ${credential.token}` } })) as {
        data?: { total_credits?: unknown; total_usage?: unknown };
      };
      const total = Number(body?.data?.total_credits);
      const used = Number(body?.data?.total_usage);
      if (!Number.isFinite(total) || !Number.isFinite(used)) {
        return result(providerId, { unavailableReason: "parse_error" });
      }
      return result(providerId, { balance: { amount: Math.round((total - used) * 100) / 100, currency: "USD" } });
    } catch {
      return result(providerId, { unavailableReason: "network" });
    }
  },
};
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/services/test/usageBalanceAdapters.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: DeepSeek 与 OpenRouter 额度适配器`

---

### Task 10: BigModel / Z.ai 套餐适配器

**Files:**
- Create: `packages/services/src/usage-stats/providers/adapters/bigmodelZai.ts`
- Test: `packages/services/test/usageBalanceBigmodelZai.test.ts`

**Interfaces:**
- Produces: `bigmodelZaiAdapter`，`credential: "account-oauth"`；解析 `data.limits` 中 `TOKENS_LIMIT` 的 `unit=3`（5 小时）与 `unit=6`（周）。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { bigmodelZaiAdapter } from "../src/usage-stats/providers/adapters/bigmodelZai.js";

const body = {
  success: true,
  data: {
    level: "pro",
    limits: [
      { type: "TOKENS_LIMIT", unit: 3, usage: 100, currentValue: 14, nextResetTime: 1_700_000_000_000 },
      { type: "TOKENS_LIMIT", unit: 6, usage: 100, currentValue: 1, nextResetTime: 1_700_100_000_000 },
      { type: "TIME_LIMIT", usage: 100, currentValue: 5 },
    ],
  },
};

describe("bigmodelZaiAdapter", () => {
  it("映射 5 小时与周窗口", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => body,
    });
    expect(out.kind).toBe("plan");
    expect(out.windows).toEqual([
      { label: "5h", usedPct: 14, resetAt: 1_700_000_000_000 },
      { label: "week", usedPct: 1, resetAt: 1_700_100_000_000 },
    ]);
  });

  it("无套餐为 no_plan", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => ({ success: false, msg: "no valid coding plan" }),
    });
    expect(out.unavailableReason).toBe("no_plan");
  });

  it("缺 data.limits 为 parse_error", async () => {
    const out = await bigmodelZaiAdapter.query({
      providerId: "bigmodel",
      credential: { token: "k" },
      fetchJson: async () => ({ success: true, data: {} }),
    });
    expect(out.unavailableReason).toBe("parse_error");
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceBigmodelZai.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

```ts
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageBalanceWindow } from "../types.js";

function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "bigmodel-zai", kind: "plan", fetchedAt: Date.now(), ...patch };
}

function percentOf(limit: Record<string, unknown>): number | undefined {
  const usage = Number(limit.usage);
  const current = Number(limit.currentValue);
  if (!Number.isFinite(usage) || !Number.isFinite(current)) return undefined;
  if (usage > 0) return Math.min(100, Math.max(0, (current / usage) * 100));
  if (usage === 100) return current;
  return undefined;
}

export const bigmodelZaiAdapter: UsageBalanceAdapter = {
  id: "bigmodel-zai",
  label: "BigModel / Z.ai",
  credential: "account-oauth",
  matches: ({ providerId, baseUrl }) => {
    if (providerId.startsWith("account:")) return true;
    try {
      const host = new URL(baseUrl ?? "").hostname;
      return host === "open.bigmodel.cn" || host === "api.z.ai";
    } catch {
      return false;
    }
  },
  async query({ providerId, credential, fetchJson }) {
    try {
      const body = (await fetchJson("https://zcode.z.ai/api/v1/coding-plan/usage", {
        headers: { authorization: `Bearer ${credential.token}` },
      })) as { success?: boolean; msg?: string; data?: { limits?: Array<Record<string, unknown>> } };
      if (body?.success === false) {
        const message = String(body.msg ?? "").toLowerCase();
        return result(providerId, {
          unavailableReason: message.includes("plan") ? "no_plan" : "network",
        });
      }
      const limits = body?.data?.limits;
      if (!Array.isArray(limits)) return result(providerId, { unavailableReason: "parse_error" });
      const windows: UsageBalanceWindow[] = [];
      for (const limit of limits) {
        if (String(limit.type).toUpperCase() !== "TOKENS_LIMIT") continue;
        const unit = Number(limit.unit);
        const usedPct = percentOf(limit);
        const resetAt = Number(limit.nextResetTime);
        windows.push({
          label: unit === 3 ? "5h" : unit === 6 ? "week" : `unit-${unit}`,
          ...(usedPct === undefined ? {} : { usedPct }),
          ...(Number.isFinite(resetAt) ? { resetAt } : {}),
        });
      }
      if (windows.length === 0) return result(providerId, { unavailableReason: "parse_error" });
      return result(providerId, { windows });
    } catch {
      return result(providerId, { unavailableReason: "network" });
    }
  },
};
```

> 端点与鉴权以实际可用接口为准：实现时先用设置页既有 `codingPlanProviderAvailability` 的请求方式验证一次；若该端点返回 404，改用同文件已验证的订阅可用性端点，并把 `windows` 降级为「套餐状态」单项展示。变更需在 PR 说明中写明。

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/services/test/usageBalanceBigmodelZai.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: BigModel/Z.ai 套餐额度适配器`

---

### Task 11: 查询运行器（TTL/退避/指纹）

**Files:**
- Create: `packages/services/src/usage-stats/providers/queryRunner.ts`
- Test: `packages/services/test/usageBalanceQueryRunner.test.ts`

**Interfaces:**
- Produces: `createUsageBalanceRunner({ now?, fetchJson? })` → `{ query(input): Promise<UsageBalanceSnapshot> }`；`input = { adapter, providerId, baseUrl?, credential }`。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it, vi } from "vitest";
import { createUsageBalanceRunner } from "../src/usage-stats/providers/queryRunner.js";

const adapter = {
  id: "t",
  label: "T",
  credential: "reuse-api-key" as const,
  matches: () => true,
  query: vi.fn(async ({ providerId }: { providerId: string }) => ({
    providerId,
    adapterId: "t",
    kind: "balance" as const,
    balance: { amount: 1, currency: "CNY" },
    fetchedAt: 0,
  })),
};

describe("createUsageBalanceRunner", () => {
  it("TTL 内命中缓存", async () => {
    let t = 0;
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t = 1_000;
    const second = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(adapter.query).toHaveBeenCalledTimes(1);
    expect(second.balance?.amount).toBe(1);
  });

  it("凭据变化立即重查", async () => {
    let t = 0;
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t = 1_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(adapter.query).toHaveBeenCalledTimes(2);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceQueryRunner.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

```ts
import { createHash } from "node:crypto";
import type { UsageBalanceAdapter, UsageBalanceSnapshot } from "./types.js";

const PLAN_TTL_MS = 10 * 60 * 1000;
const BALANCE_TTL_MS = 15 * 60 * 1000;
const BACKOFF_MS = [30_000, 120_000, 600_000];

function fingerprintOf(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 16);
}

async function defaultFetchJson(url: string, init: { headers: Record<string, string> }): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    headers: init.headers,
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`http ${response.status}`);
  return response.json();
}

export function createUsageBalanceRunner(options: {
  now?: () => number;
  fetchJson?: (url: string, init: { headers: Record<string, string> }) => Promise<unknown>;
} = {}) {
  const now = options.now ?? (() => Date.now());
  const fetchJson = options.fetchJson ?? defaultFetchJson;
  const cache = new Map<string, { at: number; fingerprint: string; snapshot: UsageBalanceSnapshot }>();
  const failures = new Map<string, { count: number; at: number }>();

  async function query(input: {
    adapter: UsageBalanceAdapter;
    providerId: string;
    baseUrl?: string;
    credential: { token: string };
  }): Promise<UsageBalanceSnapshot> {
    const key = `${input.adapter.id}:${input.providerId}`;
    const fingerprint = fingerprintOf(input.credential.token);
    const cached = cache.get(key);
    const ttl = input.adapter.credential === "account-oauth" ? PLAN_TTL_MS : BALANCE_TTL_MS;
    if (cached && cached.fingerprint === fingerprint && now() - cached.at < ttl) {
      return cached.snapshot;
    }
    const failure = failures.get(key);
    if (failure && now() - failure.at < BACKOFF_MS[Math.min(failure.count - 1, BACKOFF_MS.length - 1)]!) {
      return cached?.snapshot ?? {
        providerId: input.providerId,
        adapterId: input.adapter.id,
        kind: "balance",
        fetchedAt: now(),
        unavailableReason: "network",
      };
    }
    try {
      const snapshot = await input.adapter.query({
        providerId: input.providerId,
        baseUrl: input.baseUrl,
        credential: input.credential,
        fetchJson,
      });
      cache.set(key, { at: now(), fingerprint, snapshot });
      failures.delete(key);
      return snapshot;
    } catch {
      const next = (failure?.count ?? 0) + 1;
      failures.set(key, { count: next, at: now() });
      return {
        providerId: input.providerId,
        adapterId: input.adapter.id,
        kind: "balance",
        fetchedAt: now(),
        unavailableReason: "network",
      };
    }
  }

  return { query };
}
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/services/test/usageBalanceQueryRunner.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 额度查询运行器与缓存退避`

---

### Task 12: Provider 配置项与凭据存储

**Files:**
- Modify: `packages/provider/src/config/provider-data-schema.ts:125-145`
- Modify: `packages/provider/src/config/provider-config.ts:228-324`
- Modify: `packages/ui/src/settings/model-provider-section/ProviderDraftSave.ts:49-124`
- Create: `packages/ui/src/settings/model-provider-section/ProviderUsageQuerySection.tsx`
- Modify: `packages/ui/src/settings/model-provider-section/ProviderCardSections.tsx`
- Test: `packages/provider/test/providerUsageQueryConfig.test.ts`

**Interfaces:**
- Produces: `providerConfigDataSchema.shape.usageQuery`；`ProviderConfig.usageQuery` 读写一致。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { providerConfigDataSchema } from "../src/config/provider-data-schema.js";

describe("provider config usageQuery", () => {
  it("接受合法配置", () => {
    const parsed = providerConfigDataSchema.parse({
      usageQuery: { adapterId: "deepseek", enabled: true, credentialMode: "reuse-api-key" },
    });
    expect(parsed.usageQuery?.adapterId).toBe("deepseek");
  });

  it("未知字段仍被拒", () => {
    expect(() => providerConfigDataSchema.parse({ unknownField: 1 })).toThrow();
  });

  it("usageQuery 为可选字段", () => {
    expect(providerConfigDataSchema.shape.usageQuery?.isOptional()).toBe(true);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/provider/test/providerUsageQueryConfig.test.ts`
Expected: FAIL —— schema 拒绝 `usageQuery`（strict）。

- [ ] **Step 3: 扩展 schema**

`provider-data-schema.ts` 增加：

```ts
export const providerUsageQueryDataSchema = z
  .object({
    adapterId: z.string().min(1),
    enabled: z.boolean(),
    credentialMode: z.enum(["reuse-api-key", "dedicated", "account-oauth"]),
  })
  .strict();
export type ProviderUsageQueryData = z.infer<typeof providerUsageQueryDataSchema>;
```

并在 `providerConfigDataSchema` 与 `completeProviderConfigDataSchema` 中增加 `usageQuery: providerUsageQueryDataSchema.optional()`。

- [ ] **Step 4: ProviderConfig 类同步**

`provider-config.ts`：增加字段、构造赋值、`toJSON()` 写回、`overlay()` 合并（后者缺省时保留 base 值）。测试：`packages/provider/test/providerConfigUsageQuery.test.ts` 断言 `new ProviderConfig(json).toJSON().usageQuery` 原样保留。

- [ ] **Step 5: 草稿保存**

`ProviderDraftSave.ts` 的补丁合成增加：

```ts
  const usageQuery = nextConfig.usageQuery;
  if (JSON.stringify(usageQuery) !== JSON.stringify(previousConfig.usageQuery)) {
    patch.usageQuery = usageQuery;
  }
```

- [ ] **Step 6: 配置页区块**

`ProviderUsageQuerySection.tsx`：Switch（启用）、RadioGroup（复用 key / 专用凭据）、按 `credentialFields` 渲染 Input（`type="password"`），「测试查询」按钮调用 `providerSettingsService.getUsageBalance({ providerId })`（RPC 在 Task 13 接线；本任务先只渲染 UI 并禁用按钮，Task 13 完成后启用）。

凭据保存：表单值不写 provider config，调用 `credentialService.save({ key: \`usage-query:${providerId}:${field}\`, value })` 经 host RPC 写入；`provider_config.json` 只存 `usageQuery`。

- [ ] **Step 7: 运行测试**

Run: `pnpm vitest run packages/provider/test/providerUsageQueryConfig.test.ts packages/provider/test/providerConfigUsageQuery.test.ts`
Expected: PASS。

- [ ] **Step 8: 建议提交信息（用户手动）**

`feat: 厂商配置新增额度查询配置项`

---

### Task 13: 服务接线与状态栏额度格

**Files:**
- Modify: `packages/services/src/usage-stats/usageStats.ts`（接口方法）
- Modify: `packages/services/src/usage-stats/usageStatsService.ts`
- Modify: `packages/services/src/node.ts`
- Create: `packages/ui/src/v4/composer/usageStatusBar/useUsageBalance.ts`
- Modify: `packages/ui/src/v4/composer/usageStatusBar/V4UsageStatusBar.tsx`
- Test: `packages/services/test/usageStatsBalanceQuery.test.ts`

**Interfaces:**
- Produces: `IUsageStatsService.getUsageBalance(input: { providerId: string }): Promise<UsageBalanceSnapshot | null>`。**renderer 只传 providerId**，apiKey 由服务端从 provider effective config 读取，绝不经过 renderer。

- [ ] **Step 1: 写失败测试**

用内存假 provider 配置与假凭据服务断言三点：命中适配器返回 `balance`；未命中返回 `null`；凭据缺失返回 `unavailableReason: "auth_failed"`（不发起网络请求）。

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageStatsBalanceQuery.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现服务方法**

在 `usageStatsService.ts` 中注入 `providerSettingsView`（或等价的 effective config 读取器）、`credentialService` 与适配器列表：

```ts
  async getUsageBalance(input: { providerId: string }): Promise<UsageBalanceSnapshot | null> {
    const view = await this.providerConfig.readEffective(input.providerId);
    const baseUrl = view.api?.baseUrl;
    const adapter = resolveUsageBalanceAdapter(
      { providerId: input.providerId, templateId: view.templateId, baseUrl },
      ADAPTERS,
    );
    if (!adapter) return null;
    const token =
      adapter.credential === "reuse-api-key"
        ? view.access?.apiKey
        : await this.credentials.load(`usage-query:${input.providerId}:apiKey`);
    if (!token) {
      return {
        providerId: input.providerId,
        adapterId: adapter.id,
        kind: adapter.credential === "account-oauth" ? "plan" : "balance",
        fetchedAt: Date.now(),
        unavailableReason: "auth_failed",
      };
    }
    return this.runner.query({ adapter, providerId: input.providerId, baseUrl, credential: { token } });
  }
```

`readEffective` 用现有 `createProviderSettingsView` 的等价读取方式实现；`credentialService.load` 的返回形状以现有接口为准（取值字段可能是 `{ value }`）。

在 `node.ts` 注册处注入 `createUsageBalanceRunner()`、`credentialService` 与 `ADAPTERS` 列表。

- [ ] **Step 4: 状态栏额度格**

`useUsageBalance(providerId, baseUrl)` 调 RPC，返回 `{ label, text, detail }`：

- `balance`：`¥42.18` / `$37.50`
- `plan`：`5h 14%`（取第一个窗口）
- `null`：渲染空（不占位）
- `unavailableReason`：`—`，detail 文案分 `no_plan`/`auth_failed`/`unsupported`/`parse_error`/`network`

- [ ] **Step 5: 运行测试**

Run: `pnpm vitest run packages/services/test/usageStatsBalanceQuery.test.ts packages/ui/test/v4UsageStatusBar.test.ts`
Expected: PASS。

- [ ] **Step 6: 建议提交信息（用户手动）**

`feat: 状态栏额度格与额度查询服务`

---

### Task 13.5: Kimi 与 MiniMax 适配器（P2 收尾，不阻塞主线）

**Files:**
- Create: `packages/services/src/usage-stats/providers/adapters/kimi.ts`
- Create: `packages/services/src/usage-stats/providers/adapters/minimax.ts`
- Test: `packages/services/test/usageBalanceKimiMinimax.test.ts`

**Interfaces:**
- Produces: `kimiAdapter`（`credential: "dedicated"`，`credentialFields: ["apiKey"]`；`matches` 命中 `moonshot-kimi` 模板与 `api.moonshot.cn` 域；401 时回落 PAYG 余额）、`minimaxAdapter`（`credential: "reuse-api-key"`；`matches` 命中 `minimax` 模板与 `api.minimaxi.com` 域；剩余比例转已用比例）。

- [ ] **Step 1: 写失败测试**

```ts
it("Kimi 401 回落 PAYG 余额", async () => {
  const out = await kimiAdapter.query({
    providerId: "moonshot-kimi",
    credential: { token: "k" },
    fetchJson: async (url) => {
      if (url.includes("coding")) throw new Error("http 401");
      return { data: { available_balance: 12.5, voucher_balance: 0, cash_balance: 12.5 } };
    },
  });
  expect(out.balance?.amount).toBe(12.5);
});

it("MiniMax weekly_status 为 3 时不展示周窗", async () => {
  const out = await minimaxAdapter.query({
    providerId: "minimax",
    credential: { token: "k" },
    fetchJson: async () => ({ base_resp: { status_code: 0 }, data: { weekly_status: 3 } }),
  });
  expect(out.windows?.some((w) => w.label === "week")).toBe(false);
});

it("无匹配域时不命中", () => {
  expect(kimiAdapter.matches({ providerId: "x", baseUrl: "https://example.com" })).toBe(false);
  expect(minimaxAdapter.matches({ providerId: "x", baseUrl: "https://example.com" })).toBe(false);
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceKimiMinimax.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

按 spec 第 8 节矩阵；两家都标 `unverified: true`（`UsageBalanceSnapshot` 新增可选布尔字段），UI 悬停写「接口未经验证」。凭据解析顺序：专用凭据 → 复用 provider key → 无则 `auth_failed`。

- [ ] **Step 4: 运行测试 + 注册进 `ADAPTERS`**

Run: `pnpm vitest run packages/services/test/usageBalanceKimiMinimax.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: Kimi 与 MiniMax 额度适配器`

---

### Task 13.6: 小米 MiMo 与 OpenCode Go 适配器（P2 收尾）

**Files:**
- Create: `packages/services/src/usage-stats/providers/adapters/mimo.ts`
- Create: `packages/services/src/usage-stats/providers/adapters/opencodeGo.ts`
- Test: `packages/services/test/usageBalanceMimoOpenCode.test.ts`

**Interfaces:**
- Produces: `mimoAdapter`（`credential: "dedicated"`，`credentialFields: ["cookie"]`，需 `userId` + `serviceToken`；命中 `xiaomi-mimo` / `xiaomi-mimo-token-plan` 模板与 `api.xiaomimimo.com`、`token-plan-cn.xiaomimimo.com` 域）；`opencodeGoAdapter`（`credential: "reuse-api-key"`；命中 `opencode-go-*` 模板与 baseUrl 以 `/zen/go` 开头；`/zen/v1` 按量版刻意不命中）。

- [ ] **Step 1: 写失败测试**

```ts
it("OpenCode Go 映射三窗口", async () => {
  const out = await opencodeGoAdapter.query({
    providerId: "opencode-go-chat",
    credential: { token: "k" },
    fetchJson: async () => ({
      rolling: { used_pct: 12 },
      weekly: { used_pct: 5 },
      monthly: { used_pct: 1 },
    }),
  });
  expect(out.windows?.map((w) => w.label)).toEqual(["5h", "week", "month"]);
});

it("OpenCode 按量版不命中", () => {
  expect(
    opencodeGoAdapter.matches({ providerId: "opencode-zen-chat", baseUrl: "https://opencode.ai/zen/v1" }),
  ).toBe(false);
});

it("MiMo cookie 缺失为 auth_failed", async () => {
  const out = await mimoAdapter.query({
    providerId: "xiaomi-mimo",
    credential: { token: "" },
    fetchJson: async () => ({}),
  });
  expect(out.unavailableReason).toBe("auth_failed");
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceMimoOpenCode.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

OpenCode Go：`GET https://opencode.ai/zen/go/v1/usage`，403 → `no_plan`，401 → `auth_failed`，仅百分比无金额。
小米 MiMo：控制台协议需要 `userId` + `serviceToken`，两者拆成两个专用凭据字段存 `credentials.json`（`usage-query:<providerId>:userId` / `:serviceToken`）；Cookie 无效或控制台协议变化时返回 `parse_error`，不猜。

- [ ] **Step 4: 运行测试 + 注册进 `ADAPTERS`**

Run: `pnpm vitest run packages/services/test/usageBalanceMimoOpenCode.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 小米 MiMo 与 OpenCode Go 额度适配器`

---

### Task 13.7: 不支持清单与设置页文案

**Files:**
- Modify: `packages/services/src/usage-stats/providers/registry.ts`
- Modify: `packages/ui/src/settings/model-provider-section/ProviderUsageQuerySection.tsx`
- Test: `packages/services/test/usageBalanceUnsupported.test.ts`

**Interfaces:**
- Produces: `UNSUPPORTED_PROVIDER_TEMPLATE_IDS: ReadonlySet<string>`（`opencode-zen-*`、`qwen-alibaba-model-studio-*`、`anthropic`、`openai`、`xai`、全部 `local-*`）；`isUsageQuerySupported(templateId?: string): boolean`。

- [ ] **Step 1: 写失败测试**

```ts
it.each([
  "opencode-zen-chat",
  "qwen-alibaba-model-studio-cn",
  "anthropic",
  "openai",
  "xai",
  "local-ollama",
  "local-vllm",
])("%s 不支持额度查询", (templateId) => {
  expect(isUsageQuerySupported(templateId)).toBe(false);
});

it("已适配厂商支持", () => {
  for (const id of ["deepseek", "bigmodel-api", "zai-api", "openrouter", "moonshot-kimi", "minimax", "xiaomi-mimo", "opencode-go-chat"]) {
    expect(isUsageQuerySupported(id)).toBe(true);
  }
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/services/test/usageBalanceUnsupported.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现**

注册表增加 `UNSUPPORTED_PROVIDER_TEMPLATE_IDS` 与 `isUsageQuerySupported`；设置页对不支持模板不渲染「额度用量查询」区块，改为一行说明文案（`settings.modelProvider.usageQuery.unsupported`，双语文案）。状态栏对不支持厂商不渲染额度格（不是显示 0）。

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/services/test/usageBalanceUnsupported.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 额度查询不支持厂商清单与文案`

---

## P3：增强项

### Task 14: 工具调用与子智能体

**Files:**
- Modify: `packages/ui/src/v4/composer/usageStatusBar/resolveUsageStatusModel.ts`
- Modify: `packages/ui/src/v4/composer/usageStatusBar/V4UsageStatusBar.tsx`
- Modify: `apps/quin-cli/packages/bootstrap/src/quin-protocol-v4/product-projection.ts`（`toolErrorCount` 维护）
- Test: `packages/ui/test/usageStatusBarTools.test.ts`

**Interfaces:**
- Consumes: `TurnHeaderRow.toolCallCount/toolErrorCount`、`ConversationRow` 中 `kind === "subagent"` 的行。
- Produces: `UsageStatusModel.tool`（如 `17 🔴2`）、`UsageStatusModel.subagent`（如 `2 · 1运行中`）。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { resolveUsageStatusModel } from "../src/v4/composer/usageStatusBar/resolveUsageStatusModel.js";

const turn = {
  kind: "turnHeader",
  turnId: "t1",
  state: "completedSuccess",
  startedAt: 0,
  toolCallCount: 17,
  toolErrorCount: 2,
} as never;

describe("工具与子智能体", () => {
  it("有错误时带错误标记", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn,
      locale: "zh-CN",
      streamRate: null,
      subagentRows: [],
    });
    expect(model.tool).toBe("17 🔴2");
    expect(model.toolErrors).toBe(2);
  });

  it("无错误时不显示标记", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: { ...(turn as object), toolErrorCount: 0 } as never,
      locale: "zh-CN",
      streamRate: null,
      subagentRows: [],
    });
    expect(model.tool).toBe("17");
  });

  it("统计运行中的子智能体", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      subagentRows: [{ status: "running" }, { status: "success" }],
    });
    expect(model.subagent).toBe("2 · 1运行中");
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/usageStatusBarTools.test.ts`
Expected: FAIL —— `model.tool` 为 `undefined`。

- [ ] **Step 3: 实现**

在 `resolveUsageStatusModel` 的输入类型增加 `subagentRows?: ReadonlyArray<{ status?: string }>`，返回值增加 `tool: string`、`toolErrors: number`、`subagent: string`：

```ts
  const toolCount = turn?.toolCallCount ?? 0;
  const toolErrors = turn?.toolErrorCount ?? 0;
  const tool = toolErrors > 0 ? `${toolCount} 🔴${toolErrors}` : `${toolCount}`;

  const rows = input.subagentRows ?? [];
  const running = rows.filter((row) => row.status === "running").length;
  const subagent = rows.length === 0 ? "0" : running > 0 ? `${rows.length} · ${running}运行中` : `${rows.length}`;
```

`V4UsageStatusBar.tsx` 增加两格；工具格在 `toolErrors > 0` 时传 `tone="error"`。`ConversationComposer` 传给组件的 `subagentRows` 从 `rowsWindow` 过滤 `kind === "subagent"` 得到。

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/ui/test/usageStatusBarTools.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 状态栏工具与子智能体分组`

---

### Task 15: 今日合计

**Files:**
- Modify: `apps/quin-cli/packages/adapters/src/storage/session-store/repositories/usage.ts`（新增 `queryTodayUsage`）
- Modify: `apps/quin-cli/packages/bootstrap/src/quin-protocol/server-operations.ts`、`packages/shared/src/quin-protocol-v4/transport.ts`（RPC 方法）
- Modify: `packages/services/src/agent-runtime/quinAgentService.ts`
- Create: `packages/ui/src/v4/composer/usageStatusBar/useTodayUsage.ts`
- Test: `apps/quin-cli/packages/adapters/test/usageToday.test.ts`

**Interfaces:**
- Produces: `queryTodayUsage(db, { dayStartMs, dayEndMs }): Promise<number>`（返回 token 总数）；RPC `v4/conversation/todayUsage`。

- [ ] **Step 1: 写失败测试**

```ts
import { describe, expect, it } from "vitest";
import { openTestDb } from "./helpers/openTestDb.js";
import { queryTodayUsage, upsertTurnUsage } from "../src/storage/session-store/repositories/usage.js";

const dayStart = Date.UTC(2026, 9, 30, 0, 0, 0);
const dayEnd = dayStart + 86_400_000;

function turn(turnID: string, completedAt: number, inputTokens: number, outputTokens: number) {
  return {
    sessionID: "s1",
    turnID,
    status: "completed",
    startedAt: completedAt - 1_000,
    completedAt,
    inputTokens,
    outputTokens,
  } as Parameters<typeof upsertTurnUsage>[1];
}

describe("queryTodayUsage", () => {
  it("只统计时间窗内的轮次", async () => {
    const db = openTestDb();
    await upsertTurnUsage(db, turn("t1", dayStart + 2_000, 1_000, 500));
    await upsertTurnUsage(db, turn("t2", dayEnd - 1, 200, 100));
    await upsertTurnUsage(db, turn("t3", dayStart - 1, 9_999, 9_999));
    await expect(queryTodayUsage(db, { dayStartMs: dayStart, dayEndMs: dayEnd })).resolves.toBe(1_800);
  });

  it("无数据返回 0", async () => {
    const db = openTestDb();
    await expect(queryTodayUsage(db, { dayStartMs: dayStart, dayEndMs: dayEnd })).resolves.toBe(0);
  });
});
```

> `openTestDb` 与 `buildBase` 按该包既有测试的建库 helper 取用；`TurnUsageRecord` 的其余必填字段按类型补齐。

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run apps/quin-cli/packages/adapters/test/usageToday.test.ts`
Expected: FAIL —— `queryTodayUsage` 未导出。

- [ ] **Step 3: 实现 SQL**

在 `usage.ts` 追加：

```ts
export async function queryTodayUsage(
  db: DatabaseSync,
  input: { dayStartMs: number; dayEndMs: number },
): Promise<number> {
  const row = db
    .prepare(
      `select coalesce(sum(input_tokens + output_tokens), 0) as total
         from turn_usage
        where completed_at >= ? and completed_at < ?`,
    )
    .get(input.dayStartMs, input.dayEndMs) as { total: number } | undefined;
  return Number(row?.total ?? 0);
}
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run apps/quin-cli/packages/adapters/test/usageToday.test.ts`
Expected: PASS。

- [ ] **Step 5: 接 RPC 与 UI**

按既有 `getTaskTokenUsage` 的注册方式（`server-operations.ts:3013-3049`）加 `v4/conversation/todayUsage`，入参 `{ timeZone }`，出参 `{ totalTokens: number }`；`useTodayUsage()` 首帧触发、60s 刷新，失败保留上次值并标 `stale`。spec 第 6 节要求「今日合计与时区一致」，实现时用 `Intl.DateTimeFormat` 求本地日界。

- [ ] **Step 6: 建议提交信息（用户手动）**

`feat: 状态栏今日合计`

---

### Task 16: 面板内压缩入口

**Files:**
- Modify: `packages/ui/src/chat-input-toolbar/contextUsage.tsx:261-300`
- Test: `packages/ui/test/contextUsageCompress.test.ts`

**Interfaces:**
- Consumes: 既有 `onSendCompressionCommand?: () => void`、`compressionDisabled?: boolean` props（已由 `SessionPane:4151-4160` 传入）。

- [ ] **Step 1: 写失败测试**

```ts
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ChatContextUsage } from "../src/chat-input-toolbar/contextUsage.js";
import { QuinIntlProvider } from "../src/i18n/IntlProvider.js";

const props = {
  taskUsage: { used: 860_000, size: 1_000_000 },
  // 其余必填 props 按组件签名补齐（参照同文件其它测试的用法）
} as never;

describe("上下文面板压缩入口", () => {
  it("提供回调时渲染按钮", () => {
    const html = renderToStaticMarkup(
      <QuinIntlProvider locale="zh-CN">
        <ChatContextUsage {...props} onSendCompressionCommand={vi.fn()} />
      </QuinIntlProvider>,
    );
    expect(html).toContain('data-testid="context-usage-compress"');
  });

  it("未提供回调时不渲染", () => {
    const html = renderToStaticMarkup(
      <QuinIntlProvider locale="zh-CN">
        <ChatContextUsage {...props} />
      </QuinIntlProvider>,
    );
    expect(html).not.toContain('data-testid="context-usage-compress"');
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm vitest run packages/ui/test/contextUsageCompress.test.ts`
Expected: FAIL —— 按钮未渲染。

- [ ] **Step 3: 实现**

在 `contextUsage.tsx` 的 `ChatContextUsage` 解构中补上 `onSendCompressionCommand`、`compressionDisabled`，并在 `ContextContent` 底部渲染：

```tsx
        {onSendCompressionCommand ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 w-full"
            disabled={compressionDisabled}
            onClick={onSendCompressionCommand}
            data-testid="context-usage-compress"
          >
            {intl.formatMessage({ id: "chat.contextUsage.compress" })}
          </Button>
        ) : null}
```

两个 locale 文件补：

```ts
  "chat.contextUsage.compress": "压缩上下文",
  // en-US: "Compress context"
```

- [ ] **Step 4: 运行测试**

Run: `pnpm vitest run packages/ui/test/contextUsageCompress.test.ts`
Expected: PASS。

- [ ] **Step 5: 建议提交信息（用户手动）**

`feat: 上下文面板恢复一键压缩入口`

---

## 验收与回归

- 每个任务后运行：`pnpm vitest run <该任务测试文件>`。
- 每期结束运行：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit:affected`。
- P0 完成时额外验证：旧会话（无新字段快照）打开不报错，状态栏显示 `—`/`0`。
- P1 完成时用真实会话核对：状态栏本轮 token 与设置页 App Usage 当日明细一致；速度与开发者工具 `calculateOutputTps` 一致。
- P2 完成时用真实 key 验证 DeepSeek 余额；OpenRouter 用 management key；失败态逐项点检。
- P3 完成时核对今日合计跨时区一致、压缩入口不发草稿丢失。
