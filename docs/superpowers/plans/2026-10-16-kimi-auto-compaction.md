# Kimi-Code 自动压缩（Full Compaction）复刻实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将上游（ZCode 继承）的"仅长会话触发的保守自动压缩"升级为 Kimi-Code 的 Full Compaction 机制：双条件阈值触发、分语种 token 估算、真实用户消息按预算保留、恢复脚注（旁车 JSONL 可查证）、TODO 自动重挂、强化失败恢复。

**Architecture:** 不推倒现有压缩骨架（`compactActiveConversation` 执行链、CompactTimeline 事件、熔断器、provider usage 锚定全部保留），只替换/增强六个环节：token 估算口径（Task 1）、触发策略（Task 2）、提示词（Task 3）、系统注入源（Task 4）、上下文重建（Task 5+6）、恢复脚注（Task 7）与失败恢复（Task 8）。Auto / Reactive / Manual 三种触发统一切换到新机制（共用执行链，行为一致）。

**Tech Stack:** TypeScript (ESM, `.js` 后缀相对导入), vitest（`packages/core/tests/`）, node:sqlite（adapters）。

## Global Constraints

- **Git 操作只能用户手动执行**：本计划所有任务不含 `git add/commit/branch` 步骤；每个任务结束以"测试通过"为完成标志。
- **测试框架分流**：`apps/quin-cli/packages/core/tests/` 用 **vitest**；`packages/core/test/` 用 node:test（本计划只动 `tests/`）。
- **注释一律中文**；变量/函数名英文；遵循项目现有注释密度与风格。
- **不可变约定**：`RuntimeMessageEntry` 视为不可变，改动一律 copy-on-write（参考 `microcompact` 的 `entries[index] = {...entry}` 写法）。
- **零上游遥测**：不新增任何远端上报；可观测性只走本地 CompactTimeline 事件与 logger（Quin 硬性约束）。
- **零占位符**：所有代码块为最终实现，无 TODO/TBD。
- 文件目标 <400 行；新文件按"多而小"拆分。
- 验证命令统一在 `apps/quin-cli/packages/core` 目录执行：`npx vitest run tests/<file>`。
- 计划中三个默认设计决策（用户未逐项确认，按推荐执行，审阅时可否决）：
  1. **统一切换**：Auto/Reactive/Manual 全部使用 Kimi 机制；
  2. **恢复脚注**：压缩时把被摘要历史导出为模型可读的旁车 JSONL 文件；
  3. **token 估算**：`estimateMessageTokens` 整体切换为 Kimi 分语种口径（compact 体系内全局生效）。

## 背景知识（执行者必读）

- 压缩执行链入口：`apps/quin-cli/packages/core/src/runtime/methods/compact-active.ts` 的 `compactActiveConversation`（本文件以下相对路径均以 `apps/quin-cli/packages/core/src/` 为根）。
- 触发入口：`runtime/methods/turn-loop.ts:87` 每个模型步骤前调用 `autoCompactIfNeeded`（`runtime/methods/compact.ts:183`）；请求撞上溢出错误时 `turn-model-step.ts` 调 `reactiveCompactAfterContextExceeded`（`compact.ts:348`）作为兜底。
- 真实用户消息判定：`RuntimeMessageEntry.metadata.source === "real_user"`（`agent/message-history.ts:39-43`）；系统注入一律 `systemReminderAttachmentEntry(source, body)`，正文自动包 `<system-reminder>`。
- 现有测试主战场：`packages/core/tests/runtime-compact.test.ts`（5600+ 行）。

---

### Task 1: Kimi 口径 token 估算（ASCII 4:1 + 非 ASCII 1:1）

**Files:**
- Create: `apps/quin-cli/packages/core/src/compact/token-estimate.ts`
- Modify: `apps/quin-cli/packages/core/src/compact/manual.ts:102-114`（`estimateMessageTokens`）
- Test: `apps/quin-cli/packages/core/tests/compact-token-estimate-kimi.test.ts`
- Update: `apps/quin-cli/packages/core/tests/token-estimation-regression.test.ts`（期望值按新口径修正）

**Interfaces:**
- Consumes: 无（纯函数）。
- Produces: `estimateTokensByScript(text: string): number` —— 后续任务（handoff 预算切分、收缩比例计算）复用。
- 影响面：`estimateMessageTokens` 的全部调用方（`policy.ts` 触发判定、`compact.ts` provider 增量估算、`compact-selection.ts` 的 `estimateRuntimeEntryTokens`、`microcompact.ts`）自动获得新口径——这是"全局替换"决策的本意。

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-token-estimate-kimi.test.ts
import { describe, expect, it } from "vitest";
import { estimateTokensByScript } from "../src/compact/token-estimate.js";

describe("estimateTokensByScript（Kimi 口径）", () => {
  it("ASCII 按 4 字符 ≈ 1 token 计", () => {
    expect(estimateTokensByScript("abcdefgh")).toBe(2);
    expect(estimateTokensByScript("abcdefghi")).toBe(3); // 9/4 向上取整
  });

  it("非 ASCII（中文）每字符 1 token", () => {
    expect(estimateTokensByScript("你好世界")).toBe(4);
  });

  it("混合文本分语种累计后求和", () => {
    // 8 个 ASCII = 2 tokens；4 个中文 = 4 tokens
    expect(estimateTokensByScript("你好世界hello!!")).toBe(6);
  });

  it("emoji 按 Unicode 码点计数，不按 UTF-16 编码单元", () => {
    expect(estimateTokensByScript("👍")).toBe(1);
  });

  it("空文本为 0", () => {
    expect(estimateTokensByScript("")).toBe(0);
  });

  it("对比旧口径：中文文本估算值放大（复刻动机回归）", () => {
    // 旧口径 60 字符 ÷ 3 = 20 tokens；新口径中文 1:1 = 60 tokens
    const chinese = "压".repeat(60);
    expect(estimateTokensByScript(chinese)).toBe(60);
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-token-estimate-kimi.test.ts
```
预期：FAIL（`estimateTokensByScript` 不存在）。

- [ ] **Step 3: 实现 token-estimate.ts**

```typescript
// apps/quin-cli/packages/core/src/compact/token-estimate.ts

// Kimi Code 口径的本地 token 估算：ASCII 4 字符 ≈ 1 token，
// 非 ASCII（中文/全角/emoji 等）1 字符 ≈ 1 token。
// 复刻动机：旧口径"总字符数 ÷ 3"在中文会话中低估约 3 倍，导致自动压缩触发偏晚。
export function estimateTokensByScript(text: string): number {
  let ascii = 0;
  let nonAscii = 0;
  for (const ch of text) {
    const codePoint = ch.codePointAt(0) ?? 0;
    if (codePoint <= 127) ascii += 1;
    else nonAscii += 1;
  }
  return Math.ceil(ascii / 4) + nonAscii;
}
```

- [ ] **Step 4: 替换 estimateMessageTokens 内部实现**

`compact/manual.ts` 中：

```typescript
// 删除该行导入：
// import { ESTIMATED_TOKEN_CHAR_DIVISOR } from "@quin/shared";
// 新增：
import { estimateTokensByScript } from "./token-estimate.js";
```

`estimateMessageTokens`（manual.ts:102-114）替换为：

```typescript
export function estimateMessageTokens(messages: readonly CompactModelMessage[]): number {
  return messages.reduce((total, message) => {
    // Kimi 口径：分语种估算。toolCalls 入参与 content 同权计入。
    let estimatedTokenCount = estimateTokensByScript(
      modelMessageContentToTokenEstimateText(message.content),
    );
    for (const toolCall of message.toolCalls ?? []) {
      estimatedTokenCount += estimateTokensByScript(
        toolCall.name + stringifyToolCallInputForTokenEstimate(toolCall.input),
      );
    }
    return total + estimatedTokenCount;
  }, 0);
}
```

注意：`ESTIMATED_TOKEN_CHAR_DIVISOR` 在 `compact-post-reminders.ts`、`@quin/shared` 内仍有其他消费者，**不要动它们**（readState 重注入有独立预算，最小变更）。

- [ ] **Step 5: 运行新测试与回归测试**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-token-estimate-kimi.test.ts tests/token-estimation-regression.test.ts
```
预期：新测试 PASS；`token-estimation-regression.test.ts` 中的期望值若有失败，按新口径重算并更新断言（例如原"60 个中文字符 ≈ 20 tokens"的用例改为 60）。逐条修正断言前先读该测试的注释语境，确认它是"口径回归"测试而非行为测试——只允许改数字，不允许删用例。

---

### Task 2: 双条件触发（85% 线 + 50K 保留区）与压缩防抖

**Files:**
- Modify: `apps/quin-cli/packages/core/src/compact/policy.ts`
- Modify: `apps/quin-cli/packages/core/src/runtime/agent-runtime.ts:234`（挂新状态字段）
- Modify: `apps/quin-cli/packages/core/src/runtime/internal.ts:154`（接口声明）
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/compact.ts:183-307`（`autoCompactIfNeeded` 传入防抖基线、成功后记录）、`compact.ts:348-448`（reactive 成功后同样记录）
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/compact-active.ts`（返回值增加 `truePostCompactTokenCount`，见 Step 5）
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/rewind-message.ts:735`（rewind 时一并清零防抖基线）
- Test: `apps/quin-cli/packages/core/tests/compact-policy-kimi.test.ts`
- Update: `apps/quin-cli/packages/core/tests/compact-policy.test.ts`（阈值期望值）

**Interfaces:**
- Consumes: Task 1 的 `estimateMessageTokens`（不变签名）。
- Produces:
  - `AutoCompactPolicyConfig` 新增 `triggerRatio?: number`、`reservedContextSize?: number`、`lastCompactedTokenCount?: number`；
  - `AutoCompactDecision.reason` 联合类型新增 `"no_growth_after_compaction"`；
  - `AgentRuntimeInternal.lastAutoCompactedTokenCount: number | undefined`；
  - `compactActiveConversation` 返回对象新增 `truePostCompactTokenCount: number`。

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-policy-kimi.test.ts
import { describe, expect, it } from "vitest";
import {
  KIMI_RESERVED_CONTEXT_SIZE_TOKENS,
  KIMI_TRIGGER_RATIO,
  shouldAutoCompact,
} from "../src/compact/policy.js";
import type { CompactModelMessage } from "../src/compact/manual.js";

function userMessage(text: string): CompactModelMessage {
  return { role: "user", content: text };
}

function assistantMessage(text: string): CompactModelMessage {
  return { role: "assistant", content: text };
}

// 构造刚好越过指定 token 线的双轮历史（每条中文按 1:1 计）。
function historyWithTokens(totalTokens: number): CompactModelMessage[] {
  const filler = "压".repeat(totalTokens - 2);
  return [userMessage("hi"), assistantMessage(filler), userMessage("go"), assistantMessage("ok")];
}

describe("Kimi 双条件触发", () => {
  const config = { contextWindow: 200_000 };

  it("达到 85% 线触发（200K 窗口扣 21K output 预留 → 有效窗口 179K，85% ≈ 152,150）", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(152_200),
      config,
    });
    expect(decision.shouldCompact).toBe(true);
    expect(decision.reason).toBe("above_threshold");
    expect(decision.threshold).toBe(Math.floor(179_000 * KIMI_TRIGGER_RATIO));
  });

  it("低于 85% 线但剩余空间不足 50K 保留区时同样触发（used + 50000 ≥ 179000）", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(130_000),
      config,
    });
    expect(decision.shouldCompact).toBe(true);
    expect(decision.reason).toBe("above_threshold");
  });

  it("两条线都未达到则不触发", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(100_000),
      config,
    });
    expect(decision.shouldCompact).toBe(false);
    expect(decision.reason).toBe("below_threshold");
  });

  it(`默认常量与 Kimi 一致：ratio=${KIMI_TRIGGER_RATIO}，保留区=${KIMI_RESERVED_CONTEXT_SIZE_TOKENS}`, () => {
    expect(KIMI_TRIGGER_RATIO).toBe(0.85);
    expect(KIMI_RESERVED_CONTEXT_SIZE_TOKENS).toBe(50_000);
  });
});

describe("压缩防抖（lastCompactedTokenCount）", () => {
  it("token 未超过压缩后基线 → 不触发，reason 为 no_growth_after_compaction", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(160_000),
      config: { contextWindow: 200_000, lastCompactedTokenCount: 170_000 },
    });
    expect(decision.shouldCompact).toBe(false);
    expect(decision.reason).toBe("no_growth_after_compaction");
  });

  it("token 超过基线后恢复正常触发", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(175_000),
      config: { contextWindow: 200_000, lastCompactedTokenCount: 40_000 },
    });
    expect(decision.shouldCompact).toBe(true);
  });

  it("未设置基线时不受影响", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(160_000),
      config: { contextWindow: 200_000 },
    });
    expect(decision.shouldCompact).toBe(true);
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-policy-kimi.test.ts
```
预期：FAIL（`KIMI_TRIGGER_RATIO` 等导出不存在）。

- [ ] **Step 3: 修改 policy.ts**

常量区（policy.ts:13 后）追加：

```typescript
// Kimi Code Full Compaction 触发参数（复刻）：
// 条件1 = 用量达到有效窗口的 85%；条件2 = 用量 + 保留区 ≥ 有效窗口（剩余空间不足 5 万 tokens）。
export const KIMI_TRIGGER_RATIO = 0.85;
export const KIMI_RESERVED_CONTEXT_SIZE_TOKENS = 50_000;
```

`AutoCompactPolicyConfig` 增加字段：

```typescript
export interface AutoCompactPolicyConfig {
  enabled?: boolean;
  contextWindow?: number;
  maxOutputTokens?: number;
  modelContextBudgetStrategy?: "legacy" | "preflight-v1";
  summaryReserveTokens?: number;
  bufferTokens?: number;
  thresholdPercentOverride?: number;
  maxConsecutiveFailures?: number;
  microcompact?: LocalMicrocompactPolicyConfig;
  /** Kimi 复刻：触发比例（默认 0.85）。 */
  triggerRatio?: number;
  /** Kimi 复刻：保留区 tokens（默认 50000；设 0 可关闭条件2）。 */
  reservedContextSize?: number;
  /** Kimi 复刻防抖：上次压缩完成后的上下文基线；未超过则不重复压缩。 */
  lastCompactedTokenCount?: number;
}
```

`AutoCompactDecision` 的 `reason` 联合增加 `"no_growth_after_compaction"`；`AutoCompactDecision` 增加两个字段：

```typescript
export interface AutoCompactDecision {
  // …原有字段保持…
  /** 85% 触发线的绝对 token 值。 */
  threshold: number;
  /** 保留区触发线的绝对 token 值（保留区关闭时为 Number.POSITIVE_INFINITY）。 */
  reservedLine: number;
  // …
}
```

`shouldAutoCompact` 判定区（policy.ts:100-154）改造：

```typescript
export function shouldAutoCompact(input: {
  messages: readonly CompactModelMessage[];
  config?: AutoCompactPolicyConfig;
  consecutiveFailures?: number;
  tokenOverride?: AutoCompactTokenOverride;
}): AutoCompactDecision {
  const config = input.config ?? {};
  const contextWindow = positiveInt(config.contextWindow) ?? DEFAULT_COMPACT_CONTEXT_WINDOW;
  const effectiveContextWindow = getEffectiveContextWindowSize(config);
  const outputReserveTokens = Math.min(getAutoCompactOutputReserveTokens(config), contextWindow);
  const triggerRatio =
    config.triggerRatio !== undefined &&
    Number.isFinite(config.triggerRatio) &&
    config.triggerRatio > 0 &&
    config.triggerRatio <= 1
      ? config.triggerRatio
      : KIMI_TRIGGER_RATIO;
  const reservedContextSize =
    positiveInt(config.reservedContextSize) ?? KIMI_RESERVED_CONTEXT_SIZE_TOKENS;
  // Kimi 条件1：85% 线。threshold 语义沿用（willRetriggerNextTurn 继续消费它）。
  const threshold = Math.floor(effectiveContextWindow * triggerRatio);
  // Kimi 条件2：保留区线。保留区为 0 或 ≥ 有效窗口时条件2 关闭。
  const reservedLine =
    reservedContextSize > 0 && reservedContextSize < effectiveContextWindow
      ? effectiveContextWindow - reservedContextSize
      : Number.POSITIVE_INFINITY;
  const estimatedTokenCount = estimateMessageTokens(input.messages);
  const tokenCount = input.tokenOverride?.tokenCount ?? estimatedTokenCount;
  const tokenSource = input.tokenOverride?.source ?? "estimate";
  const common = {
    contextWindow,
    effectiveContextWindow,
    estimatedTokenCount,
    providerCacheReadTokens: input.tokenOverride?.cacheReadTokens,
    providerCacheWriteTokens: input.tokenOverride?.cacheWriteTokens,
    maxOutputTokens: positiveInt(config.maxOutputTokens),
    modelContextBudgetStrategy: DEFAULT_BUDGET_STRATEGY,
    outputReserveTokens,
    providerBaseTokenCount: input.tokenOverride?.baseTokenCount,
    providerContextUsageTokenCount: input.tokenOverride?.contextUsageTokenCount,
    providerIncrementalTokenCount: input.tokenOverride?.incrementalTokenCount,
    providerOutputTokens: input.tokenOverride?.outputTokens,
    threshold,
    reservedLine,
    thresholdPercent: DEFAULT_AUTOCOMPACT_THRESHOLD_PERCENT,
    tokenCount,
    tokenSource,
  } satisfies Omit<AutoCompactDecision, "reason" | "shouldCompact">;

  if (config.enabled === false) {
    return { ...common, shouldCompact: false, reason: "disabled" };
  }

  // Kimi 防抖：压缩完成后上下文若未增长越过上次基线，说明上次压缩未产生效果，
  // 不重复压缩（避免同体量历史反复摘要）。基线之后正常增长会重新越过阈值。
  if (
    config.lastCompactedTokenCount !== undefined &&
    tokenCount <= config.lastCompactedTokenCount
  ) {
    return { ...common, shouldCompact: false, reason: "no_growth_after_compaction" };
  }

  if (!hasEnoughMessagesToCompact(input.messages)) {
    return { ...common, shouldCompact: false, reason: "not_enough_messages" };
  }

  const maxFailures =
    positiveInt(config.maxConsecutiveFailures) ?? MAX_CONSECUTIVE_AUTOCOMPACT_FAILURES;
  if ((input.consecutiveFailures ?? 0) >= maxFailures) {
    return { ...common, shouldCompact: false, reason: "circuit_breaker" };
  }

  // Kimi 双条件：85% 线 或 保留区线，任一达到即压缩。
  if (tokenCount < threshold && tokenCount < reservedLine) {
    return { ...common, shouldCompact: false, reason: "below_threshold" };
  }

  return { ...common, shouldCompact: true, reason: "above_threshold" };
}
```

- [ ] **Step 4: runtime 侧防抖状态接线**

`runtime/agent-runtime.ts:234` 旁追加字段：

```typescript
  private autoCompactConsecutiveFailures = 0;
  // Kimi 复刻防抖：最近一次压缩完成后的上下文基线（truePostCompactTokenCount）。
  private lastAutoCompactedTokenCount: number | undefined = undefined;
```

`runtime/internal.ts:154` 接口声明旁追加：

```typescript
  autoCompactConsecutiveFailures: number;
  lastAutoCompactedTokenCount: number | undefined;
```

`runtime/methods/compact.ts` 的 `autoCompactIfNeeded`：

```typescript
  const config: AutoCompactPolicyConfig = {
    contextWindow: context.model.properties.contextWindow,
    ...this.config.compact,
    maxOutputTokens: resolveNormalRequestMaxOutputTokens({
      modelMaxOutputTokens: context.model.optionSpecs.maxOutputTokens.max,
    }),
    modelContextBudgetStrategy: this.config.modelContextBudgetStrategy,
    // Kimi 防抖基线：压缩后上下文未增长则不再触发。
    lastCompactedTokenCount: this.lastAutoCompactedTokenCount,
  };
```

成功分支（compact.ts:277-288）追加基线记录：

```typescript
    context.turnRequestState.entries = compactResult.entries;
    this.autoCompactConsecutiveFailures = 0;
    this.lastAutoCompactedTokenCount = compactResult.truePostCompactTokenCount;
```

`reactiveCompactAfterContextExceeded` 成功分支（compact.ts:422-423）同样追加：

```typescript
    context.turnRequestState.entries = compactResult.entries;
    this.autoCompactConsecutiveFailures = 0;
    this.lastAutoCompactedTokenCount = compactResult.truePostCompactTokenCount;
```

`runtime/methods/rewind-message.ts:735` 追加（rewind 后历史已变，防抖基线作废）：

```typescript
  this.autoCompactConsecutiveFailures = 0;
  this.lastAutoCompactedTokenCount = undefined;
```

- [ ] **Step 5: compactActiveConversation 返回 truePostCompactTokenCount**

`runtime/methods/compact-active.ts`：`compactActiveConversation` 与 `compactActiveConversationImpl` 的返回类型（compact-active.ts:93-98、125-130）各增加一项：

```typescript
): Promise<{
  displayText: string;
  entries: readonly RuntimeMessageEntry[];
  outcome: Extract<CompactAttemptOutcome, "compacted" | "skipped">;
  tokenCount: number;
  truePostCompactTokenCount: number;
}>
```

成功返回（compact-active.ts:590-595）改为：

```typescript
      return {
        displayText: "Compacted",
        entries: postCompactEntries,
        outcome: "compacted",
        tokenCount: providerPostCompactTokenCount,
        truePostCompactTokenCount,
      };
```

skipped 返回（compact-active.ts:193-198）改为：

```typescript
    return {
      displayText: "Context is up to date; no compression needed",
      entries: activeEntries,
      outcome: "skipped",
      tokenCount: preCompactTokenCount,
      truePostCompactTokenCount: preCompactTokenCount,
    };
```

- [ ] **Step 6: 运行测试**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-policy-kimi.test.ts tests/compact-policy.test.ts
```
预期：新测试 PASS；`compact-policy.test.ts` 中旧阈值（`effectiveWindow - buffer`）相关断言失败——按新公式（`floor(effectiveWindow * 0.85)`）修正期望数字，并补一条注释说明口径切换自 Kimi 双条件。**不删用例。**

---

### Task 3: Kimi 提示词模板模块

**Files:**
- Create: `apps/quin-cli/packages/core/src/compact/kimi-prompt.ts`
- Modify: `apps/quin-cli/packages/core/src/compact/prompt.ts:111-165`（三个导出函数内部切换到 Kimi 模板）
- Test: `apps/quin-cli/packages/core/tests/compact-kimi-prompt.test.ts`
- Update: `apps/quin-cli/packages/core/tests/runtime-compact.test.ts:368-405`（prompt 相关断言）

**Interfaces:**
- Produces（`kimi-prompt.ts`，Task 6/7 复用）:
  - `buildKimiCompactionInstruction(customInstructions?: string): string`
  - `KIMI_SUMMARY_PREFIX: string`
  - `buildElisionNotice(omittedTokens: number): string`（返回已含 `<system-reminder>` 包裹的正文，供 `systemReminderAttachmentEntry` 使用）
  - `KIMI_CONTINUATION_REMINDER_BODY: string`（同上，正文不含包裹标签）
  - `buildRecoveryFooter(recoveryLogPath: string, windows: readonly { index: number; startLine: number; endLine: number; summarized: boolean }[]): string`

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-kimi-prompt.test.ts
import { describe, expect, it } from "vitest";
import {
  KIMI_CONTINUATION_REMINDER_BODY,
  KIMI_SUMMARY_PREFIX,
  buildElisionNotice,
  buildKimiCompactionInstruction,
  buildRecoveryFooter,
} from "../src/compact/kimi-prompt.js";
import { buildCompactPrompt } from "../src/compact/prompt.js";

describe("Kimi 压缩指令", () => {
  it("包含交接摘要的核心要求与 text-only 约束", () => {
    const prompt = buildKimiCompactionInstruction(undefined);
    expect(prompt).toContain("Create a handoff summary");
    expect(prompt).toContain("Do not call any tools");
    expect(prompt).toContain("same language the conversation has been using");
  });

  it("包含 TODO 禁止转录条款（TODO 由活版本重挂）", () => {
    expect(buildKimiCompactionInstruction(undefined)).toContain("do not transcribe it");
  });

  it("带自定义指令时追加 Optional user instruction 段", () => {
    const prompt = buildKimiCompactionInstruction("保留所有文件路径");
    expect(prompt).toContain("Optional user instruction:");
    expect(prompt).toContain("保留所有文件路径");
  });

  it("buildCompactPrompt 已切换到 Kimi 模板（保留函数名兼容调用方）", () => {
    expect(buildCompactPrompt(undefined)).toContain("Create a handoff summary");
  });
});

describe("Kimi 摘要前缀与注入正文", () => {
  it("摘要前缀说明压缩事实与验证要求", () => {
    expect(KIMI_SUMMARY_PREFIX).toContain("has been compacted");
    expect(KIMI_SUMMARY_PREFIX).toContain("verify that yourself");
  });

  it("elision 注记包含省略 token 数且不含嵌套 system-reminder 标签", () => {
    const body = buildElisionNotice(1234);
    expect(body).toContain("1234");
    expect(body).toContain("oldest user input");
    expect(body).not.toContain("<system-reminder>"); // 正文裸体，由 attachment 入口统一包裹
  });

  it("continuation 提醒为固定正文", () => {
    expect(KIMI_CONTINUATION_REMINDER_BODY).toContain(
      "Context compaction is complete",
    );
  });
});

describe("Kimi 恢复脚注", () => {
  it("给出路径、窗口区间与读取方法", () => {
    const footer = buildRecoveryFooter("C:\\data\\compactions\\s1\\c1.jsonl", [
      { index: 1, startLine: 1, endLine: 40, summarized: false },
      { index: 2, startLine: 41, endLine: 120, summarized: true },
    ]);
    expect(footer).toContain("## Context Recovery");
    expect(footer).toContain("C:\\data\\compactions\\s1\\c1.jsonl");
    expect(footer).toContain("window 2: lines 41-120");
    expect(footer).toContain("← the conversation this note summarizes");
    expect(footer).toContain("Grep");
  });

  it("省略号行为可单窗口渲染", () => {
    const footer = buildRecoveryFooter("/tmp/x.jsonl", [
      { index: 1, startLine: 1, endLine: 88, summarized: true },
    ]);
    expect(footer).toContain("window 1: lines 1-88");
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-kimi-prompt.test.ts
```
预期：FAIL（模块不存在）。

- [ ] **Step 3: 实现 kimi-prompt.ts**

模板正文为 Kimi 原版英文提示词（提示词语言保持英文原文，指令内已要求模型跟随对话语言输出——这是机制的一部分，不汉化）：

```typescript
// apps/quin-cli/packages/core/src/compact/kimi-prompt.ts

// Kimi Code Full Compaction 提示词模板（复刻自 @moonshot-ai agent-core-v2 逆向分析，
// 参见 docs/superpowers/plans/2026-10-16-kimi-auto-compaction.md 的来源说明）。
// 模板保持英文原文：压缩指令自身要求模型"用对话语言写摘要"，模板语言是机制的一部分。

export function buildKimiCompactionInstruction(
  customInstructions: string | undefined,
): string {
  const customInstructionBlock =
    customInstructions && customInstructions.trim().length > 0
      ? `\nOptional user instruction:\n${customInstructions.trim()}\n`
      : "";
  return `${KIMI_COMPACTION_INSTRUCTION}${customInstructionBlock}`;
}

const KIMI_COMPACTION_INSTRUCTION = `You are about to run out of context. Create a handoff summary for the
model that will resume this task after the earlier conversation is cleared.

--- This message is a direct task, not part of the above conversation ---

Do not impose rigid section headings; let the shape follow the task. Write it
in the same language the conversation has been using — do not switch to English
just because these instructions happen to be in English.

Make the summary self-sufficient: the next turn will see only the preserved
messages and this summary — every other assistant message, tool call, and tool
result above will be gone. In your own words, preserve what you genuinely need
to continue:

- What the latest request is actually asking for: your reading of its intent and
  any ambiguity you have already resolved — not a re-transcription, since what
  fits is kept verbatim in the preserved messages. But those kept messages are
  size-capped, so a long request is truncated there: if the latest request is
  large (a big paste or file), preserve the parts at risk of being dropped —
  above all the actual ask. If several requests are in play, say which one governs
  the next move, and re-quote any still-relevant earlier request that may have
  scrolled out of the kept messages.
- The instructions and constraints currently in force (user preferences,
  project rules, environment and tooling limits) — condensed to what still
  matters, keeping decisions you have already settled (what you chose and why)
  separate from questions still open, so you neither silently reopen a closed
  choice nor treat an undecided point as decided.
- What has actually been done, at high fidelity: keep the exact commands that
  were run, the exact file paths touched, and whether each succeeded or failed —
  and the results themselves, not just the commands: the concrete values
  returned, the key lines or error text, the schema or signature a lookup
  revealed, since re-running to recover them may be slow or impossible. Keep only
  the final working version of any code; drop intermediate attempts and
  already-resolved errors.
- What you still don't know: context the next step depends on that this
  conversation never established — files or paths referenced but not yet read,
  schemas or APIs assumed but unseen, questions the user has not answered. Name
  these gaps so the next turn goes and checks them instead of assuming.
- The forward plan — and this is the moment to invest in it. Right now you
  hold more context on this task than you ever will again; the next turn
  resumes with less, so the plan you commit here is the one it will follow.
  Give the exact next command or tool call, but don't stop at the next step:
  set out the remaining sequence to finish, the decisions you have already
  made for those upcoming steps (so the next turn doesn't reopen them), the
  obstacles or edge cases you can already foresee and how you mean to handle
  them, and any work you can commit to now — the exact patch, query, or shape
  of the final answer you already know you will produce. Anything you settle
  here is one less thing the next turn must rediscover. Include any required
  format for the final answer.

This conversation's event log stays on disk and a recovery pointer is appended
below this summary automatically, so you need not reproduce long outputs
verbatim — keep exact identifiers, key values and error lines, and name anything
the next turn should look up.

Your TODO list is re-attached automatically below this summary from its live
source, so do not transcribe it — copying it wastes space and can contradict the
live version. What that list cannot hold is the reasoning between tasks — why one
was reordered or dropped, or a decision on one that constrains another — so
record that instead.

Be honest about uncertainty. If an earlier step claimed something was done but
was never verified (tests "passing", a fix "working", a file "created"), say so
plainly and treat it as unverified rather than fact — re-check before relying
on it.

Be concise, and keep the summary proportional to the task: a long multi-step
task warrants detail, but a trivial or nearly finished exchange needs only a
sentence or two — do not pad it out. Include the critical data, identifiers, and
references needed to continue, and omit anything that does not change the next
move.

Respond with text only. Do not call any tools — you already have everything you
need in the conversation history.
`;

export const KIMI_SUMMARY_PREFIX = `The conversation so far has been compacted to free up context. What follows is your own working summary of this task — use it to continue your train of thought rather than starting over. Treat it as notes, not proof: where it says a step was done, tests passed, or a fix worked, verify that yourself before relying on it. Any user messages earlier in this context are preserved verbatim from the compacted conversation; where a system-reminder note among them marks an omitted middle section, the user messages it replaced are covered by this summary. The summary records which earlier requests were already addressed.`;

export function buildElisionNotice(omittedTokens: number): string {
  return `Some of this conversation's user messages were omitted here during compaction: the messages above this note are the oldest user input, the messages below are the most recent, and roughly ${Math.max(0, Math.floor(omittedTokens))} tokens in between were dropped. The omitted content is covered by the compaction summary at the end of the conversation.`;
}

export const KIMI_CONTINUATION_REMINDER_BODY = `Context compaction is complete — continue the work that was in progress when it began.`;

export interface RecoveryWindow {
  index: number;
  startLine: number;
  endLine: number;
  /** true = 本摘要覆盖的窗口；false = 更早压缩留下的窗口。 */
  summarized: boolean;
}

export function buildRecoveryFooter(
  recoveryLogPath: string,
  windows: readonly RecoveryWindow[],
): string {
  const windowLines = windows
    .map((window) => {
      const marker = window.summarized ? "   ← the conversation this note summarizes" : "";
      return `window ${window.index}: lines ${window.startLine}-${window.endLine}${marker}`;
    })
    .join("\n");
  return `## Context Recovery
Everything before this note is still on disk in this session's compaction log (read-only, append-only):
  ${recoveryLogPath}
${windowLines}
If you need exact command output, file contents, error text, or the wording of an earlier request, look it up there instead of guessing. How to read it:
- Format: one JSON record per line, append-only; each record carries { line, role, text, toolCalls? }. role is user | assistant | tool; assistant toolCalls entries carry { name, input }.
- Reading: lines are long JSON. Grep the file for a keyword to get line numbers, then Read exactly that line. Prefer individual records over large ranges.`;
}
```

- [ ] **Step 4: prompt.ts 三个导出函数切换**

`compact/prompt.ts`：

```typescript
// 删除：NO_TOOLS_PREAMBLE / NO_TOOLS_TRAILER / BASE_COMPACT_PROMPT 常量（9 段式整体退役）
// 新增导入：
import {
  KIMI_SUMMARY_PREFIX,
  buildKimiCompactionInstruction,
} from "./kimi-prompt.js";

export function buildCompactPrompt(customInstructions: string | undefined): string {
  // Kimi 复刻：指令模板自带 text-only 约束，不再需要前置/后置 tool 拒绝段。
  return buildKimiCompactionInstruction(customInstructions);
}

export function formatCompactSummary(text: string | undefined): string {
  // Kimi 模板输出纯文本交接摘要，无 <analysis>/<summary> 结构；仅做归一化。
  // 旧格式兼容：若模型仍输出 summary 标签，剥掉标签保留内容。
  let formatted = text?.trim() ?? "";
  if (!formatted) return "";
  const summaryMatch = formatted.match(/<summary>([\s\S]*?)<\/summary>/);
  if (summaryMatch) {
    formatted = summaryMatch[1];
  }
  return formatted.replace(/\n\n+/g, "\n\n").trim();
}

export function buildCompactSummaryMessage(
  summary: string,
  options: {
    recoveryFooter?: string;
  } = {},
): string {
  // Kimi 复刻结构：前缀 + 摘要 +（可选）恢复脚注。
  // 旧 options（recentMessagesPreserved / replStateCleared / suppressFollowup /
  // transcriptPath）随 9 段式退役；continuation 语义由独立的 compaction_continuation
  // attachment 承担（见 Task 6），transcriptPath 语义由恢复脚注承担（见 Task 7）。
  let message = `${KIMI_SUMMARY_PREFIX}\n\n${formatCompactSummary(summary)}`;
  if (options.recoveryFooter) {
    message += `\n\n${options.recoveryFooter}`;
  }
  return message;
}
```

同步修改 `runtime/methods/compact-active.ts:480-482` 的唯一生产调用点（去掉 `suppressFollowup`，暂不传 recoveryFooter，Task 7 接入）：

```typescript
      const summaryMessageContent = buildCompactSummaryMessage(persistedSummary);
```

- [ ] **Step 5: 运行测试并修正 runtime-compact.test.ts 的 prompt 断言**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-kimi-prompt.test.ts tests/runtime-compact.test.ts
```
预期：新测试 PASS。`runtime-compact.test.ts:368-405` 的旧断言（9 段式关键词、`<summary>` 解析、suppressFollowup 文案）失败——按 Kimi 模板重写这些断言（例如改为断言 `"Create a handoff summary"` 与 `KIMI_SUMMARY_PREFIX` 内容）。只改断言不改用例意图。

---

### Task 4: 新增 compaction_elision / compaction_continuation 系统注入源

**Files:**
- Modify: `apps/quin-cli/packages/core/src/system-reminder/source.ts`
- Test: `apps/quin-cli/packages/core/tests/system-reminder-sources.test.ts`（若已有同类测试文件则并入；用 Glob 确认 `tests/system-reminder*` 是否存在）

**Interfaces:**
- Produces: `SystemReminderSource` 联合新增 `"compaction_elision"` 与 `"compaction_continuation"`，`systemReminderAttachmentEntry` 可直接使用。

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-system-reminder-sources.test.ts
import { describe, expect, it } from "vitest";
import {
  SYSTEM_REMINDER_PERSISTED_SOURCES,
  getSystemReminderDescriptor,
  wrapSystemReminderForSource,
} from "../src/system-reminder/source.js";

describe("compaction 注入源", () => {
  it("两个新源已注册且可持久化（冷恢复后仍在）", () => {
    expect(SYSTEM_REMINDER_PERSISTED_SOURCES).toContain("compaction_elision");
    expect(SYSTEM_REMINDER_PERSISTED_SOURCES).toContain("compaction_continuation");
  });

  it("描述符齐全且 provider 可见", () => {
    for (const source of ["compaction_elision", "compaction_continuation"] as const) {
      const descriptor = getSystemReminderDescriptor(source);
      expect(descriptor.providerVisibility).toBe("provider_visible");
      expect(descriptor.isMeta).toBe(true);
      expect(descriptor.evidenceLabel.length).toBeGreaterThan(0);
    }
  });

  it("wrapSystemReminderForSource 可正常包裹两个新源", () => {
    expect(wrapSystemReminderForSource("compaction_elision", "omitted")).toContain(
      "<system-reminder>",
    );
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-system-reminder-sources.test.ts
```
预期：FAIL（源未注册）。

- [ ] **Step 3: 注册两个新源**

`system-reminder/source.ts`：

`SYSTEM_REMINDER_PERSISTED_SOURCES`（source.ts:22-40）数组追加两项：

```typescript
export const SYSTEM_REMINDER_PERSISTED_SOURCES = [
  "agent_listing_delta",
  // …原有项保持…
  "shell_environment_change",
  // Kimi 复刻：压缩交接注记。随 postCompactEntries 固化，冷恢复按原文重建。
  "compaction_elision",
  "compaction_continuation",
] as const;
```

`SYSTEM_REMINDER_DESCRIPTORS`（source.ts:92 起）追加两条：

```typescript
  // Kimi 复刻：压缩后用户消息中间省略注记，位于保留的 head 与 tail 用户消息之间。
  compaction_elision: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.compaction_elision",
  ),
  // Kimi 复刻：压缩完成继续提醒，位于摘要消息之后。
  compaction_continuation: descriptor(
    "history_continuity",
    "resume_history",
    true,
    "sr.compaction_continuation",
  ),
```

注意：**不要**加入 `NON_MID_CONVERSATION_SYSTEM_SOURCES`——这两个注记需要跟随 mid-conversation system 投影定位，保持默认即可。

- [ ] **Step 4: 运行测试**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-system-reminder-sources.test.ts && npx vitest run tests/ --reporter=dot 2>&1 | tail -5
```
预期：新测试 PASS；全量快速跑一轮确认 `Record<SystemReminderSource, …>` 全覆盖检查无编译遗漏（若有 `missing property` 编译错误按错误提示定位到遗漏的查表处补齐）。

---

### Task 5: 真实用户消息保留切分（handoff 纯函数）

**Files:**
- Create: `apps/quin-cli/packages/core/src/compact/handoff.ts`
- Test: `apps/quin-cli/packages/core/tests/compact-handoff.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `estimateTokensByScript`；`agent/message-history.ts` 的 `RuntimeMessageEntry` / `isRuntimeAttachmentEntry` / `cloneRuntimeMessageEntry`；`@quin/contracts` 的 `modelMessageContentToText`。
- Produces（Task 6 消费）:
  - `HANDOFF_HEAD_BUDGET_TOKENS = 2_000`、`HANDOFF_TAIL_BUDGET_TOKENS = 18_000`
  - `collectRealUserHandoffMessages(entries: readonly RuntimeMessageEntry[]): HandoffUserMessageEntry[]`
  - `splitRealUserMessagesByBudget(messages, budgets): HandoffSplitResult`
  - `buildHandoffEntries(split: HandoffSplitResult): RuntimeMessageEntry[]`

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-handoff.test.ts
import { describe, expect, it } from "vitest";
import {
  HANDOFF_HEAD_BUDGET_TOKENS,
  HANDOFF_TAIL_BUDGET_TOKENS,
  buildHandoffEntries,
  collectRealUserHandoffMessages,
  splitRealUserMessagesByBudget,
} from "../src/compact/handoff.js";
import { realUserRuntimeEntry, legacySyntheticRuntimeEntry } from "./helpers/runtime-entries.js";
import { modelMessageContentToText } from "@quin/contracts";

function realUser(text: string) {
  return realUserRuntimeEntry(text);
}

describe("collectRealUserHandoffMessages", () => {
  it("只收集 source=real_user 的用户消息，按原始顺序", () => {
    const entries = [
      realUser("第一条"),
      legacySyntheticRuntimeEntry("synthetic"),
      realUser("第二条"),
    ];
    const collected = collectRealUserHandoffMessages(entries);
    expect(collected).toHaveLength(2);
    expect(modelMessageContentToText(collected[0]!.entry.message.content)).toBe("第一条");
    expect(modelMessageContentToText(collected[1]!.entry.message.content)).toBe("第二条");
  });

  it("assistant 与 attachment 条目一律跳过", () => {
    const entries = [
      { kind: "attachment", content: "x", metadata: { source: "todo_reminder" } },
      { kind: "message", message: { role: "assistant", content: "hi" } },
      realUser("唯一"),
    ] as const;
    expect(collectRealUserHandoffMessages(entries as never)).toHaveLength(1);
  });
});

describe("splitRealUserMessagesByBudget", () => {
  it("少量消息全部进 tail，无省略", () => {
    const collected = [realUser("a"), realUser("b")].map((entry, index) => ({
      entry,
      index,
      estimatedTokens: 1,
    }));
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: HANDOFF_HEAD_BUDGET_TOKENS,
      tailBudget: HANDOFF_TAIL_BUDGET_TOKENS,
    });
    expect(split.tailMessages).toHaveLength(2);
    expect(split.headMessages).toHaveLength(0);
    expect(split.omittedTokens).toBe(0);
  });

  it("超预算时：老消息进 head、新消息进 tail、中间计入 omittedTokens", () => {
    // 构造 6 条消息，每条约 10_000 tokens；总 60_000 > head(2000)+tail(18000)
    const collected = Array.from({ length: 6 }, (_, index) => ({
      entry: realUser("压".repeat(10_000)),
      index,
      estimatedTokens: 10_000,
    }));
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 18_000,
    });
    expect(split.tailMessages).toHaveLength(1); // 最新一条完整保留
    expect(split.headMessages).toHaveLength(0); // head 预算 2000 < 单条 10000 → 截断保留
    expect(split.omittedTokens).toBe(50_000); // 中间 5 条全部省略
  });

  it("单条超预算的消息在 tail 内被截断并保留开头", () => {
    const collected = [
      { entry: realUser("压".repeat(30_000)), index: 0, estimatedTokens: 30_000 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 18_000,
    });
    expect(split.tailMessages).toHaveLength(1);
    expect(split.tailMessages[0]!.truncatedText.length).toBeLessThan(30_000);
    expect(split.tailMessages[0]!.truncated).toBe(true);
  });

  it("head 预算从最老消息回收，塞不下的进 omitted", () => {
    // head 2000 可容纳 2 条 800-token 消息；tail 18000 收 1 条 1000-token 最新消息；中间省略
    const collected = [
      { entry: realUser("a".repeat(3200)), index: 0, estimatedTokens: 800 },
      { entry: realUser("a".repeat(3200)), index: 1, estimatedTokens: 800 },
      { entry: realUser("a".repeat(4000)), index: 2, estimatedTokens: 1000 },
      { entry: realUser("a".repeat(4000)), index: 3, estimatedTokens: 1000 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 2_000,
      tailBudget: 18_000,
    });
    expect(split.headMessages).toHaveLength(2);
    expect(split.tailMessages).toHaveLength(1);
    expect(split.omittedTokens).toBe(1000);
  });
});

describe("buildHandoffEntries", () => {
  it("输出 head + elision attachment + tail 的 entry 序列", () => {
    const collected = [
      { entry: realUser("老消息"), index: 0, estimatedTokens: 3 },
      { entry: realUser("中消息"), index: 1, estimatedTokens: 4 },
      { entry: realUser("新消息"), index: 2, estimatedTokens: 3 },
    ];
    const split = splitRealUserMessagesByBudget(collected, {
      headBudget: 100,
      tailBudget: 100,
    });
    const entries = buildHandoffEntries(split);
    // head(老消息) + elision + tail(新消息)；中消息省略
    expect(entries).toHaveLength(3);
    const kinds = entries.map((entry) => ("message" in entry ? "message" : "attachment"));
    expect(kinds).toEqual(["message", "attachment", "message"]);
  });

  it("无省略时不插入 elision attachment", () => {
    const collected = [{ entry: realUser("唯一"), index: 0, estimatedTokens: 3 }];
    const entries = buildHandoffEntries(
      splitRealUserMessagesByBudget(collected, {
        headBudget: 100,
        tailBudget: 100,
      }),
    );
    expect(entries).toHaveLength(1);
    expect("message" in entries[0]!).toBe(true);
  });
});
```

注意：`tests/helpers/runtime-entries.ts` 若不存在，先在本任务创建该测试工具文件（从 `tests/` 现有测试里搜索 `source: "real_user"` 的构造方式复用其惯用法；若已有等价 helper 则直接 import 使用，删除上面测试中的本地定义）。

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-handoff.test.ts
```
预期：FAIL（模块不存在）。

- [ ] **Step 3: 实现 handoff.ts**

```typescript
// apps/quin-cli/packages/core/src/compact/handoff.ts
import { modelMessageContentToText, modelMessageContentBlockToText } from "@quin/contracts";
import type { ModelMessageContent } from "@quin/contracts";
import { cloneRuntimeMessageEntry, isRuntimeAttachmentEntry } from "../agent/message-history.js";
import type { RuntimeMessageEntry } from "../agent/message-history.js";
import { systemReminderAttachmentEntry } from "../agent/message-history.js";
import { estimateTokensByScript } from "./token-estimate.js";
import { buildElisionNotice } from "./kimi-prompt.js";

// Kimi 复刻：真实用户输入保留预算 —— head 固定 2000，其余给 tail（总计 20000）。
export const HANDOFF_HEAD_BUDGET_TOKENS = 2_000;
export const HANDOFF_TAIL_BUDGET_TOKENS = 18_000;

export interface HandoffUserMessageEntry {
  /** 原始 entry（截断时按 copy-on-write 替换 content）。 */
  entry: RuntimeMessageEntry;
  /** 在原 entries 数组中的下标。 */
  index: number;
  estimatedTokens: number;
}

export interface HandoffKeptMessage extends HandoffUserMessageEntry {
  /** 截断后的展示文本；未截断时与原文一致。 */
  truncatedText: string;
  truncated: boolean;
}

export interface HandoffSplitResult {
  headMessages: HandoffKeptMessage[];
  tailMessages: HandoffKeptMessage[];
  /** 中间省略部分的估算 tokens（含被截断丢弃的尾部）。 */
  omittedTokens: number;
}

export function collectRealUserHandoffMessages(
  entries: readonly RuntimeMessageEntry[],
): HandoffUserMessageEntry[] {
  const collected: HandoffUserMessageEntry[] = [];
  entries.forEach((entry, index) => {
    if (isRuntimeAttachmentEntry(entry)) return;
    if (entry.message.role !== "user") return;
    if (entry.metadata?.source !== "real_user") return;
    collected.push({
      entry,
      index,
      estimatedTokens: estimateTokensByScript(modelMessageContentToText(entry.message.content)),
    });
  });
  return collected;
}

export function splitRealUserMessagesByBudget(
  messages: readonly HandoffUserMessageEntry[],
  budgets: { headBudget?: number; tailBudget?: number },
): HandoffSplitResult {
  const headBudget = budgets.headBudget ?? HANDOFF_HEAD_BUDGET_TOKENS;
  const tailBudget = budgets.tailBudget ?? HANDOFF_TAIL_BUDGET_TOKENS;

  // Kimi 语义：tail 从最新往回收，可对单条消息做文本截断；head 从最老往前收；
  // 两端都容纳不下的中间消息整体省略并累计 token。
  const tailMessages: HandoffKeptMessage[] = [];
  let tailRemaining = tailBudget;
  let tailStartIndex = messages.length;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]!;
    if (message.estimatedTokens <= tailRemaining) {
      tailMessages.unshift({ ...message, truncatedText: messageTextOf(message.entry), truncated: false });
      tailRemaining -= message.estimatedTokens;
      tailStartIndex = i;
      continue;
    }
    if (tailRemaining > 0 && tailStartIndex === messages.length) {
      // 最新一条超预算：截断保住开头（最新请求的前文最重要）。
      tailMessages.unshift({
        ...message,
        truncatedText: truncateTextToTokenBudget(message.entry, tailRemaining),
        truncated: true,
      });
      tailStartIndex = i + 1; // 该条已消费，中间省略从下一条起算
    }
    break;
  }

  const headMessages: HandoffKeptMessage[] = [];
  let headRemaining = headBudget;
  let headEndIndex = -1;
  for (let i = 0; i < tailStartIndex; i += 1) {
    const message = messages[i]!;
    if (message.estimatedTokens <= headRemaining) {
      headMessages.push({ ...message, truncatedText: messageTextOf(message.entry), truncated: false });
      headRemaining -= message.estimatedTokens;
      headEndIndex = i;
      continue;
    }
    break;
  }

  // 中间省略 = (head 末尾, tail 起点) 之间的消息 + 被截断丢弃的部分。
  const omittedStart = headEndIndex + 1;
  const omittedEnd = tailStartIndex; // exclusive
  let omittedTokens = 0;
  for (let i = omittedStart; i < omittedEnd; i += 1) {
    omittedTokens += messages[i]!.estimatedTokens;
  }
  for (const kept of [...headMessages, ...tailMessages]) {
    if (!kept.truncated) continue;
    const fullText = messageTextOf(kept.entry);
    omittedTokens += estimateTokensByScript(fullText) - estimateTokensByScript(kept.truncatedText);
  }

  return { headMessages, tailMessages, omittedTokens };
}

export function buildHandoffEntries(split: HandoffSplitResult): RuntimeMessageEntry[] {
  const entries: RuntimeMessageEntry[] = [];
  for (const kept of split.headMessages) {
    entries.push(cloneKeptEntry(kept));
  }
  if (split.omittedTokens > 0) {
    entries.push(systemReminderAttachmentEntry("compaction_elision", buildElisionNotice(split.omittedTokens)));
  }
  for (const kept of split.tailMessages) {
    entries.push(cloneKeptEntry(kept));
  }
  return entries;
}

function cloneKeptEntry(kept: HandoffKeptMessage): RuntimeMessageEntry {
  const cloned = cloneRuntimeMessageEntry(kept.entry);
  if (!kept.truncated || isRuntimeAttachmentEntry(cloned)) return cloned;
  return {
    ...cloned,
    message: {
      ...cloned.message,
      content: kept.truncatedText,
    },
  };
}

function messageTextOf(entry: RuntimeMessageEntry): string {
  if (isRuntimeAttachmentEntry(entry)) return entry.content;
  return modelMessageContentToText(entry.message.content);
}

function truncateTextToTokenBudget(entry: RuntimeMessageEntry, budgetTokens: number): string {
  const text = messageTextOf(entry);
  // 按码点逐步收缩到预算内（中文 1:1 场景下近似按字符数即 token 数）。
  const chars = Array.from(text);
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (estimateTokensByScript(chars.slice(0, mid).join("")) <= budgetTokens) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return chars.slice(0, low).join("");
}

// modelMessageContentBlockToText 保留导入位：content 为结构块时 messageTextOf
// 经 modelMessageContentToText 已覆盖；若后续需要分块截断再启用。
void modelMessageContentBlockToText;
```

> 实现说明：`cloneRuntimeMessageEntry` / `systemReminderAttachmentEntry` 的实际导出名以 `agent/message-history.ts` 为准（本计划已确认 `systemReminderAttachmentEntry` 存在于该文件并被 `compact-post-reminders.ts` 使用；`cloneRuntimeMessageEntry` 被 `runtime/helpers/compact.ts:14` 导入）。若二分截断在二进制/多码点文本上退化为 0 长度，返回空串时调用方应回退为整条丢弃——在 `buildHandoffEntries` 的 `cloneKeptEntry` 前过滤 `truncatedText.length === 0` 的 kept 消息并把其 tokens 并入 omittedTokens。

- [ ] **Step 4: 运行测试**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-handoff.test.ts
```
预期：PASS。

---

### Task 6: 重建接线——Kimi 上下文布局 + TODO 重挂 + 继续提醒

**Files:**
- Modify: `apps/quin-cli/packages/core/src/runtime/helpers/compact.ts:72-88`（`buildPostCompactRuntimeEntries` 支持 handoff 段）
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/compact-active.ts`（成功路径集成）
- Test: `apps/quin-cli/packages/core/tests/compact-post-compact-layout.test.ts`
- Update: `apps/quin-cli/packages/core/tests/runtime-compact.test.ts` 与 `tests/compact-preserved-inputs.test.ts` 中受布局变化影响的断言

**Interfaces:**
- Consumes: Task 3（`KIMI_CONTINUATION_REMINDER_BODY`）、Task 4（新注入源）、Task 5（handoff 三函数）。
- Produces: 压缩后的 provider 上下文布局固定为
  `[context prefix] → [head 用户消息] → [elision] → [tail 用户消息] → [摘要消息] → [agent listing / plan / readState / TODO reminder / continuation reminders]`。

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-post-compact-layout.test.ts
import { describe, expect, it } from "vitest";
import { buildPostCompactRuntimeEntries } from "../src/runtime/helpers/compact.js";
import { realUserRuntimeEntry, legacySyntheticRuntimeEntry } from "./helpers/runtime-entries.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";

function summaryEntry(): RuntimeMessageEntry {
  return legacySyntheticRuntimeEntry("SUMMARY-TEXT");
}

describe("buildPostCompactRuntimeEntries（Kimi 布局）", () => {
  it("handoffEntries 插在摘要消息之前", () => {
    const activeEntries = [
      realUserRuntimeEntry("旧问题一"),
      { kind: "message", message: { role: "assistant", content: "回答" } },
      realUserRuntimeEntry("旧问题二"),
    ] as RuntimeMessageEntry[];
    const handoff = [realUserRuntimeEntry("旧问题一")];
    const result = buildPostCompactRuntimeEntries(activeEntries, summaryEntry(), {
      handoffEntries: handoff,
      preservedEntries: [],
      postCompactReminderEntries: [],
    });
    const roles = result.map((entry) =>
      "message" in entry ? entry.message.content : `attachment:${entry.content}`,
    );
    expect(roles[0]).toContain("旧问题一");
    expect(roles[1]).toContain("SUMMARY-TEXT");
    expect(result).toHaveLength(2);
  });

  it("reminders 全部位于摘要之后", () => {
    const result = buildPostCompactRuntimeEntries(
      [realUserRuntimeEntry("q")],
      summaryEntry(),
      {
        handoffEntries: [],
        preservedEntries: [],
        postCompactReminderEntries: [
          { kind: "attachment", content: "r1", metadata: { source: "compaction_continuation" } },
        ] as RuntimeMessageEntry[],
      },
    );
    const last = result.at(-1)!;
    expect("content" in last && last.content).toContain("r1");
  });

  it("context prefix 仍在最前（兼容原行为）", () => {
    const prefix = {
      kind: "attachment" as const,
      content: "PREFIX",
      metadata: { source: "context_prefix" as const },
    };
    const result = buildPostCompactRuntimeEntries([prefix, realUserRuntimeEntry("q")], summaryEntry(), {
      handoffEntries: [],
      preservedEntries: [],
      postCompactReminderEntries: [],
    });
    expect(result[0]).toEqual(prefix);
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-post-compact-layout.test.ts
```
预期：FAIL（`handoffEntries` 选项不存在）。

- [ ] **Step 3: 扩展 buildPostCompactRuntimeEntries**

`runtime/helpers/compact.ts:72-88`：

```typescript
export function buildPostCompactRuntimeEntries(
  activeEntries: readonly RuntimeMessageEntry[],
  summaryEntry: RuntimeMessageEntry,
  options: {
    handoffEntries?: readonly RuntimeMessageEntry[];
    postCompactReminderEntries?: readonly RuntimeMessageEntry[];
    preservedEntries?: readonly RuntimeMessageEntry[];
  } = {},
): RuntimeMessageEntry[] {
  // compact 后只保留 metadata 标记的 prefix，避免用户 literal <system-reminder> 被文本规则误留。
  // Kimi 复刻布局：prefix → 保留的真实用户消息（head/elision/tail）→ 摘要 → reminders。
  const prefixCount = countContextPrefixMessages(activeEntries);
  return [
    ...activeEntries.slice(0, prefixCount).map(cloneRuntimeEntry),
    ...(options.handoffEntries ?? []).map(cloneRuntimeEntry),
    cloneRuntimeEntry(summaryEntry),
    ...(options.preservedEntries ?? []).map(cloneCompactPreservedRuntimeEntry),
    ...(options.postCompactReminderEntries ?? []).map(cloneRuntimeEntry),
  ];
}
```

- [ ] **Step 4: compact-active.ts 成功路径集成**

在 `compact-active.ts` 成功路径（`const summary = formatCompactSummaryOrThrow(...)` 之后、`buildPostCompactRuntimeEntries` 调用之前）插入：

```typescript
      // ---- Kimi 复刻：真实用户消息保留 + TODO 重挂 + 继续提醒 ----
      const handoffSplit = splitRealUserMessagesByBudget(
        collectRealUserHandoffMessages(activeEntries),
        {
          headBudget: HANDOFF_HEAD_BUDGET_TOKENS,
          tailBudget: HANDOFF_TAIL_BUDGET_TOKENS,
        },
      );
      const handoffEntries = buildHandoffEntries(handoffSplit);
```

修改 `postCompactReminderEntries` 组装（compact-active.ts:456-463）为：

```typescript
      const todoReminderBody = await buildPostCompactTodoReminderBody(this, turnTraceContext);
      const postCompactReminderEntries = [
        ...(agentListingEntry ? [agentListingEntry] : []),
        ...(planFileReferenceEntry ? [planFileReferenceEntry] : []),
        ...buildPostCompactReadStateReminderEntries({
          preservedEntries,
          readFileState: this.readFileState,
        }),
        ...(todoReminderBody
          ? [systemReminderAttachmentEntry("todo_reminder", todoReminderBody)]
          : []),
        systemReminderAttachmentEntry(
          "compaction_continuation",
          KIMI_CONTINUATION_REMINDER_BODY,
        ),
      ];
```

修改 `buildPostCompactRuntimeEntries` 调用（compact-active.ts:493-506）为：

```typescript
      const postCompactEntries = buildPostCompactRuntimeEntries(
        activeEntries,
        {
          message: {
            role: "user",
            content: summaryMessageContent,
          },
          metadata: legacySyntheticRuntimeMetadata(),
        },
        {
          handoffEntries,
          postCompactReminderEntries,
          preservedEntries,
        },
      );
```

> `preservedEntries` 保持传入（Auto/Reactive 的 selectCompactEntries 仍保留最近 1 组；Kimi 布局允许在摘要后附带最近工作现场，且持久化层 `selectPersistedCompactTail`/`groupsPreserved` 语义不受影响——这是对 Kimi 结构的 Quin 化保留点，避免波及 compact-persistence 的 anchor/tail 逻辑）。

顶部 imports 增加：

```typescript
import {
  HANDOFF_HEAD_BUDGET_TOKENS,
  HANDOFF_TAIL_BUDGET_TOKENS,
  buildHandoffEntries,
  collectRealUserHandoffMessages,
  splitRealUserMessagesByBudget,
} from "../../compact/handoff.js";
import { KIMI_CONTINUATION_REMINDER_BODY } from "../../compact/kimi-prompt.js";
import { systemReminderAttachmentEntry } from "../../agent/message-history.js";
```

新增局部 helper（放在 compact-active.ts 文件底部或就近的 helpers 文件；若 `buildTodoReminderBody` 已从 `runtime/helpers` 导出则直接复用）：

```typescript
// 压缩完成后重挂 TODO 活版本（Kimi：摘要不许转录 TODO，由 live source 重挂）。
async function buildPostCompactTodoReminderBody(
  runtime: AgentRuntimeInternal,
  traceContext: TraceContext,
): Promise<string | undefined> {
  try {
    const todos = await runtime.readSessionTodosForContext(traceContext);
    if (!todos || todos.length === 0) return undefined;
    return buildTodoReminderBody(todos);
  } catch {
    // TODO 读取失败不阻断压缩主流程；下一轮 turn-loop 的常规 todo reminder 兜底。
    return undefined;
  }
}
```

> 执行者注意：`buildTodoReminderBody` 与 `readSessionTodosForContext` 的确切导出位置见 `runtime/helpers/index.ts` 与 `turn-loop.ts:146` 的现有用法，按现有签名对齐；若 `readSessionTodosForContext` 是 `AgentRuntimeInternal` 的方法则直接 `this.` 调用（helper 形态按上面签名传 runtime）。

- [ ] **Step 5: 运行测试**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-post-compact-layout.test.ts tests/runtime-compact.test.ts tests/compact-preserved-inputs.test.ts
```
预期：新测试 PASS；`runtime-compact.test.ts` 中断言"压缩后第一条非 prefix 消息是 summary"的用例会因 handoff 段插入而失败——把这些断言改为"摘要前允许存在 real_user 保留段"的等价形式；`compact-preserved-inputs.test.ts` 若断言 preserved 位置（摘要后）不受影响则应保持 PASS。

---

### Task 7: 恢复脚注（旁车 JSONL 导出）

**Files:**
- Modify: `apps/quin-cli/packages/contracts/src/interfaces/session-store.port.ts`（新增可选方法）
- Modify: `apps/quin-cli/packages/adapters/src/storage/session-store/sqlite-session-store.ts`（实现）
- Create: `apps/quin-cli/packages/core/src/runtime/methods/compact-recovery-log.ts`
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/compact-active.ts`（成功路径导出 + 摘要附脚注）
- Test: `apps/quin-cli/packages/core/tests/compact-recovery-log.test.ts`

**Interfaces:**
- Consumes: Task 3 的 `buildRecoveryFooter` / `RecoveryWindow`。
- Produces:
  - `SessionStorePort.getSessionStorageLocation?(sessionID: SessionId): Promise<string | null>`（可选方法，宿主未实现时功能优雅关闭）
  - `exportCompactedHistoryForRecovery(options): Promise<{ footer: string } | undefined>`

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-recovery-log.test.ts
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { renderRecoveryWindowLine, writeCompactionRecoveryLog } from "../src/runtime/methods/compact-recovery-log.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";

const tempRoot = await mkdtemp(join(tmpdir(), "quin-recovery-log-"));
afterAll(async () => {
  await rm(tempRoot, { recursive: true, force: true });
});

function userEntry(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "user", content: text }, metadata: { source: "real_user" } };
}
function assistantEntry(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "assistant", content: text } };
}

describe("writeCompactionRecoveryLog", () => {
  it("导出 JSONL 并返回带窗口标注的恢复脚注", async () => {
    const entries = [userEntry("第一问"), assistantEntry("第一答"), userEntry("第二问")];
    const result = await writeCompactionRecoveryLog({
      storageDir: tempRoot,
      sessionId: "sess-1",
      boundaryId: "compact_abc",
      entries,
    });
    expect(result).toBeDefined();
    expect(result!.footer).toContain("## Context Recovery");
    expect(result!.footer).toContain(join(tempRoot, "sess-1", "compact_abc.jsonl"));
    expect(result!.footer).toContain("window 1: lines 1-3");

    const raw = await readFile(result!.path, "utf8");
    const lines = raw.trim().split(/\r?\n/);
    expect(lines).toHaveLength(3);
    expect(JSON.parse(lines[0]!)).toMatchObject({ line: 1, role: "user", text: "第一问" });
  });

  it("空 entries 返回 undefined（无脚注）", async () => {
    const result = await writeCompactionRecoveryLog({
      storageDir: tempRoot,
      sessionId: "sess-2",
      boundaryId: "compact_empty",
      entries: [],
    });
    expect(result).toBeUndefined();
  });

  it("tool 消息带 toolCallId/name 序列化", async () => {
    const entries: RuntimeMessageEntry[] = [
      {
        kind: "message",
        message: { role: "tool", content: "result-text", toolCallId: "tc1", toolName: "Read" },
      },
    ];
    const result = await writeCompactionRecoveryLog({
      storageDir: tempRoot,
      sessionId: "sess-3",
      boundaryId: "compact_tool",
      entries,
    });
    const raw = await readFile(result!.path, "utf8");
    expect(JSON.parse(raw.trim())).toMatchObject({ role: "tool", toolName: "Read", toolCallId: "tc1" });
  });
});

describe("renderRecoveryWindowLine", () => {
  it("被摘要窗口带箭头标注", () => {
    expect(renderRecoveryWindowLine({ index: 2, startLine: 41, endLine: 120, summarized: true })).toContain(
      "← the conversation this note summarizes",
    );
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-recovery-log.test.ts
```
预期：FAIL（模块不存在）。

- [ ] **Step 3: 实现 compact-recovery-log.ts**

```typescript
// apps/quin-cli/packages/core/src/runtime/methods/compact-recovery-log.ts
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { modelMessageContentToText } from "@quin/contracts";
import { buildRecoveryFooter } from "../../compact/kimi-prompt.js";
import type { RecoveryWindow } from "../../compact/kimi-prompt.js";
import { isRuntimeAttachmentEntry } from "../../agent/message-history.js";
import type { RuntimeMessageEntry } from "../../agent/message-history.js";

export interface RecoveryLogWriteResult {
  footer: string;
  lineCount: number;
  path: string;
}

// Kimi 复刻：把被摘要压缩的历史区间导出为模型可读的 JSONL 旁车文件，
// 恢复脚注给出路径与行区间，模型可用 Read/Grep 自行查证被压缩掉的原文。
// Quin 的会话权威存储在 sqlite（模型不可读），旁车 JSONL 是可查证性的落点。
export async function writeCompactionRecoveryLog(input: {
  boundaryId: string;
  entries: readonly RuntimeMessageEntry[];
  sessionId: string;
  storageDir: string;
}): Promise<RecoveryLogWriteResult | undefined> {
  const records = input.entries
    .map((entry, index) => recoveryRecordFor(entry, index + 1))
    .filter((record) => record !== undefined);
  if (records.length === 0) return undefined;

  const sessionDir = join(input.storageDir, input.sessionId);
  const logPath = join(sessionDir, `${input.boundaryId}.jsonl`);
  try {
    await mkdir(sessionDir, { recursive: true });
    const body = records.map((record) => JSON.stringify(record)).join("\n") + "\n";
    await writeFile(logPath, body, "utf8");
  } catch {
    // 旁车导出失败不阻断压缩；恢复脚注跳过，摘要仍自足。
    return undefined;
  }

  const windows: RecoveryWindow[] = [
    { index: 1, startLine: 1, endLine: records.length, summarized: true },
  ];
  return {
    footer: buildRecoveryFooter(logPath, windows),
    lineCount: records.length,
    path: logPath,
  };
}

export function renderRecoveryWindowLine(window: RecoveryWindow): string {
  const marker = window.summarized ? "   ← the conversation this note summarizes" : "";
  return `window ${window.index}: lines ${window.startLine}-${window.endLine}${marker}`;
}

function recoveryRecordFor(entry: RuntimeMessageEntry, line: number): Record<string, unknown> | undefined {
  if (isRuntimeAttachmentEntry(entry)) return undefined;
  const record: Record<string, unknown> = {
    line,
    role: entry.message.role,
    text: modelMessageContentToText(entry.message.content),
  };
  if (entry.message.toolCallId) record.toolCallId = entry.message.toolCallId;
  if (entry.message.toolName) record.toolName = entry.message.toolName;
  if (entry.message.toolCalls && entry.message.toolCalls.length > 0) {
    record.toolCalls = entry.message.toolCalls.map((toolCall) => ({
      name: toolCall.name,
      input: toolCall.input,
    }));
  }
  return record;
}

// dirname 保留给宿主实现参考：SessionStorePort.getSessionStorageLocation 返回
// 数据库所在目录，旁车文件写在其下的 compactions/<sessionId>/ 子目录。
void dirname;
```

- [ ] **Step 4: contracts 可选方法 + sqlite 实现**

`packages/contracts/src/interfaces/session-store.port.ts`（`SessionStorePort` 接口内，靠近其他可选方法处）：

```typescript
  /**
   * Kimi 复刻（压缩恢复脚注）：返回会话存储的持久目录（模型可读的文件系统落点）；
   * 旁车导出写在其下 compactions/<sessionId>/。宿主可不实现——未实现时压缩恢复
   * 脚注自动跳过，摘要保持自足。
   */
  getSessionStorageLocation?(sessionID: SessionId): Promise<string | null>;
```

`packages/adapters/src/storage/session-store/sqlite-session-store.ts`（`getDatabasePath` 方法旁）：

```typescript
  async getSessionStorageLocation(): Promise<string | null> {
    // 旁车 JSONL 与 session db 同根：compactions/<sessionId>/ 由调用方创建。
    return dirname(this.dbPath);
  }
```

顶部若未导入则补 `import { dirname } from "node:path";`（该文件已大量使用 node:path 工具，按现有导入风格合并）。

- [ ] **Step 5: compact-active.ts 接入**

`runtime/methods/compact-active.ts`，在 Task 6 插入的 handoff 组装之后、`buildCompactSummaryMessage` 调用之前：

```typescript
      // ---- Kimi 复刻：恢复脚注（旁车 JSONL） ----
      const storageLocation = this.sessionStore
        ? await this.sessionStore.getSessionStorageLocation?.(this.sessionId)
        : undefined;
      const recoveryLog = storageLocation
        ? await writeCompactionRecoveryLog({
            boundaryId: compactBoundaryWillUseId,
            entries: entriesToSummarizeSnapshot,
            sessionId: this.sessionId,
            storageDir: storageLocation,
          })
        : undefined;
```

其中 `compactBoundaryWillUseId` 与 `entriesToSummarizeSnapshot` 需要把现有 `compactBoundary` 的构造提前（`boundaryId` 原本在 compact-active.ts:511 才生成——把 `const boundaryId = createCompactBoundaryId();` 提前到摘要构造之前，`buildManualCompactBoundary` 改传 `boundaryId`）；`entriesToSummarizeSnapshot` 即当前 `entriesToSummarize`（已在作用域内，直接使用）。

`summaryMessageContent` 构造改为：

```typescript
      const summaryMessageContent = buildCompactSummaryMessage(persistedSummary, {
        ...(recoveryLog ? { recoveryFooter: recoveryLog.footer } : {}),
      });
```

import 增加：

```typescript
import { writeCompactionRecoveryLog } from "./compact-recovery-log.js";
```

- [ ] **Step 6: 运行测试与类型检查**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-recovery-log.test.ts && cd ..\..\..\.. && npx tsc -p apps/quin-cli/packages/adapters/tsconfig.json --noEmit 2>&1 | tail -3
```
预期：测试 PASS；adapters 类型检查无新增错误。若 monorepo 其他 `SessionStorePort` 模拟实现（tests 内 Recording 类）因接口可选方法无影响——可选方法不要求实现。

---

### Task 8: 失败恢复强化（5 次尝试、比例收缩、前缀校验）

**Files:**
- Modify: `apps/quin-cli/packages/core/src/runtime/methods/compact-active.ts`
  - `AUTO_COMPACT_MAX_ATTEMPTS` 3 → 5（compact-active.ts:73）
  - 溢出重试序列接入比例收缩（替换 `canUseCompactSummaryTruncationFallback` 对 Auto/Reactive 的禁用逻辑）
  - 成功路径 replaceMessages 前加 `historySafeToCompact` 前缀校验
- Create: `apps/quin-cli/packages/core/src/runtime/helpers/compact-shrink.ts`
- Test: `apps/quin-cli/packages/core/tests/compact-shrink.test.ts`
- Update: `apps/quin-cli/packages/core/tests/runtime-compact.test.ts`（attempt 数相关断言）

**Interfaces:**
- Produces:
  - `KIMI_OVERFLOW_SHRINK_RATIOS = [0.7, 0.5, 0.35]`
  - `shrinkEntriesToTokenRatio(entries, ratio, options): { entries: RuntimeMessageEntry[]; droppedEntryCount: number } | undefined`
  - `isHistorySafeToCompact(snapshot, current): boolean`（前缀校验，引用相等）

- [ ] **Step 1: 写失败测试**

```typescript
// apps/quin-cli/packages/core/tests/compact-shrink.test.ts
import { describe, expect, it } from "vitest";
import {
  KIMI_OVERFLOW_SHRINK_RATIOS,
  isHistorySafeToCompact,
  shrinkEntriesToTokenRatio,
} from "../src/runtime/helpers/compact-shrink.js";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";

function assistant(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "assistant", content: text } };
}
function user(text: string): RuntimeMessageEntry {
  return { kind: "message", message: { role: "user", content: text }, metadata: { source: "real_user" } };
}

describe("shrinkEntriesToTokenRatio", () => {
  it("比例序列与 Kimi 一致：70% → 50% → 35%", () => {
    expect(KIMI_OVERFLOW_SHRINK_RATIOS).toEqual([0.7, 0.5, 0.35]);
  });

  it("从最老的非 prefix 条目开始丢弃至目标比例，边界落在条目序列上", () => {
    // 10 条等量消息，70% → 丢弃约 3 条
    const entries = Array.from({ length: 10 }, (_, index) => assistant(`m${index}`));
    const result = shrinkEntriesToTokenRatio(entries, 0.7);
    expect(result).toBeDefined();
    expect(result!.droppedEntryCount).toBeGreaterThanOrEqual(2);
    expect(result!.droppedEntryCount).toBeLessThanOrEqual(4);
    // 保留的一定是最新尾部
    expect(result!.entries.at(-1)).toBe(entries.at(-1));
  });

  it("收缩到无法再保留任何条目时返回 undefined", () => {
    const entries = [assistant("only")];
    expect(shrinkEntriesToTokenRatio(entries, 0.35)).toBeUndefined();
  });
});

describe("isHistorySafeToCompact（Kimi historySafeToCompact）", () => {
  it("当前历史以压缩快照为前缀（引用相等）→ 安全", () => {
    const snapshot = [user("q1"), assistant("a1")];
    expect(isHistorySafeToCompact(snapshot, [...snapshot, user("q2")])).toBe(true);
  });

  it("快照中任意条目被替换或移除 → 不安全", () => {
    const snapshot = [user("q1"), assistant("a1")];
    expect(isHistorySafeToCompact(snapshot, [user("q1-edited"), assistant("a1")])).toBe(false);
    expect(isHistorySafeToCompact(snapshot, [assistant("a1")])).toBe(false);
    expect(isHistorySafeToCompact(snapshot, [user("q1")])).toBe(true); // 截短但保持前缀（rewind 语义）→ 视为安全
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-shrink.test.ts
```
预期：FAIL。

- [ ] **Step 3: 实现 compact-shrink.ts**

```typescript
// apps/quin-cli/packages/core/src/runtime/helpers/compact-shrink.ts
import { isRuntimeAttachmentEntry } from "../../agent/message-history.js";
import type { RuntimeMessageEntry } from "../../agent/message-history.js";
import { estimateRuntimeEntryTokens } from "./compact-selection.js";

// Kimi 复刻：压缩请求自身撞上上下文溢出时的历史收缩比例序列（70% → 50% → 35%）。
export const KIMI_OVERFLOW_SHRINK_RATIOS = [0.7, 0.5, 0.35] as const;

// 按目标比例从最老的非 prefix 条目开始丢弃，保留最新尾部；返回 undefined 表示
// 已无可丢弃项（调用方应放弃该档位）。条目级粒度（不做组内劈开），简单且安全。
export function shrinkEntriesToTokenRatio(
  entries: readonly RuntimeMessageEntry[],
  ratio: number,
  options: { useMidConversationSystem?: boolean } = {},
): { entries: RuntimeMessageEntry[]; droppedEntryCount: number } | undefined {
  if (entries.length === 0) return undefined;
  const totalTokens = estimateRuntimeEntryTokens(entries, {
    useMidConversationSystem: options.useMidConversationSystem,
  });
  const targetTokens = Math.floor(totalTokens * ratio);

  let droppedEntryCount = 0;
  let keptTokens = totalTokens;
  let cutIndex = 0;
  for (; cutIndex < entries.length; cutIndex += 1) {
    if (keptTokens <= targetTokens) break;
    const entry = entries[cutIndex]!;
    if (isRuntimeAttachmentEntry(entry)) continue; // prefix/attachment 不作为丢弃起点
    const entryTokens = estimateRuntimeEntryTokens([entry], {
      useMidConversationSystem: options.useMidConversationSystem,
    });
    // 至少保留 1 条，避免收缩成空历史。
    if (entries.length - droppedEntryCount <= 1) break;
    keptTokens -= entryTokens;
    droppedEntryCount += 1;
  }
  if (droppedEntryCount === 0) return undefined;
  return {
    entries: entries.slice(droppedEntryCount),
    droppedEntryCount,
  };
}

// Kimi historySafeToCompact：压缩期间历史若被并发修改（steering 注入、rewind），
// 本次压缩结果作废。判定：快照必须是当前历史的前缀（引用相等）。
// 当前历史比快照短但仍是前缀（rewind 场景）同样视为安全——历史收缩不是改写。
export function isHistorySafeToCompact(
  snapshot: readonly RuntimeMessageEntry[],
  current: readonly RuntimeMessageEntry[],
): boolean {
  if (current.length < snapshot.length) {
    // 允许"截短但保持前缀"：rewind/undo 只会收缩尾部。
    return snapshot.every((entry, index) => index >= current.length || entry === current[index]);
  }
  return snapshot.every((entry, index) => entry === current[index]);
}
```

> `estimateRuntimeEntryTokens` 已从 `runtime/helpers/compact-selection.ts` 导出（经 `runtime/helpers/compact.ts:23` 再导出），按现有导入路径 `./compact-selection.js` 直接引用。

- [ ] **Step 4: compact-active.ts 接入**

4a. 常量调整（compact-active.ts:73）：

```typescript
// Kimi compactionMaxAttempts = 5：整体重试上限（含比例收缩与安全校验重来）。
const AUTO_COMPACT_MAX_ATTEMPTS = 5;
```

4b. 溢出重试序列：删除 `canUseCompactSummaryTruncationFallback`（compact-active.ts:652-654）及其调用点（compact-active.ts:251），把 `truncateEntriesAfterPromptTooLong`（compact-active.ts:250-267）替换为比例收缩版：

```typescript
      let shrinkRatioIndex = 0;
      const shrinkEntriesAfterPromptTooLong = (cause: unknown): boolean => {
        if (shrinkRatioIndex >= KIMI_OVERFLOW_SHRINK_RATIOS.length) return false;
        const ratio = KIMI_OVERFLOW_SHRINK_RATIOS[shrinkRatioIndex]!;
        shrinkRatioIndex += 1;
        const shrunk = shrinkEntriesToTokenRatio(activeEntries, ratio, {
          useMidConversationSystem,
        });
        if (!shrunk) return false;
        this.logger?.info("Compact summary overflow; shrinking history for retry", {
          ...traceContextToLogContext(modelTraceContext),
          event: "compact.request.overflow_shrink.retry",
          module: "core.runtime",
          ratio,
          droppedEntryCount: shrunk.droppedEntryCount,
        });
        entriesForSummary = shrunk.entries;
        entriesToSummarize = getRuntimeEntriesToSummarize(entriesForSummary);
        return true;
      };
```

原 `compact-active.ts:401-409` 与 `:425-436` 两处 `truncateEntriesAfterPromptTooLong(error)` 调用改为 `shrinkEntriesAfterPromptTooLong(error)`。

4c. 前缀校验：在成功路径 `this.messageHistory.replaceMessages(...)`（compact-active.ts:579）之前插入：

```typescript
      // Kimi historySafeToCompact：压缩期间历史被并发改动作废重来。
      if (!isHistorySafeToCompact(activeEntries, this.messageHistory.borrowReadOnlyRuntimeEntries())) {
        throw createCoreError(
          CoreErrorType.ModelError,
          "History changed during compaction; retrying with fresh snapshot",
          { recoverable: true, retryable: true },
        );
      }
```

该错误会被外层 `while (true)` 的 retry 分支（compact-active.ts:596-633，`isAutoCompactRetryableError` 对非 CoreError 返回 true、对 `retryable: true` 的 CoreError 也返回 true）捕获并 `attempt += 1` 重新开始；外层重试会以新快照重置 `currentSelection`（现有逻辑 compact-active.ts:628-631 已覆盖）。注意 `activeEntries` 是快照常量、`initialSelection` 的重置引用同一快照——语义正确（重新压缩以最新历史为准需重新快照：把 retry 分支中 `currentSelection = initialSelection;` 起的四行替换为重新执行 `selectInitialCompactEntriesForActiveConversation({ activeEntries: [...this.messageHistory.borrowReadOnlyRuntimeEntries()], trigger, useMidConversationSystem })` 并同步刷新 `activeEntries` 局部变量声明为 `let`）。

4d. imports 增加：

```typescript
import {
  KIMI_OVERFLOW_SHRINK_RATIOS,
  isHistorySafeToCompact,
  shrinkEntriesToTokenRatio,
} from "../helpers/compact-shrink.js";
```

- [ ] **Step 5: 运行测试**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests/compact-shrink.test.ts tests/runtime-compact.test.ts
```
预期：新测试 PASS；`runtime-compact.test.ts` 中断言 `maxAttempts: 3` 或重试次数上限的用例改为 5。

---

### Task 9: 集成回归与全量验证

**Files:**
- Update: 所有受影响测试（前 8 个任务中已逐一列出）
- 无新增生产代码

- [ ] **Step 1: core 包全量 vitest**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx vitest run tests --reporter=dot 2>&1 | tail -20
```
预期：全部 PASS。失败用例逐个检查：若是"断言冻结了旧行为"（旧阈值、旧提示词、旧布局、旧尝试次数），更新断言并在旁边加一行中文注释说明口径切换来源；若是实现 bug，回到对应任务修复。**禁止删除用例来"修复"。**

- [ ] **Step 2: core 包 node:test 目录回归**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npm test 2>&1 | tail -10
```
预期：`test/`（node:test）目录 PASS（`compact-strategy.test.ts` 等 24 个文件）。若有失败同样按"更新断言 or 修实现"原则处理。

- [ ] **Step 3: TypeScript 全量类型检查**

```bash
cd D:\projects\Quin\quin-work\apps\quin-cli\packages\core && npx tsc --noEmit 2>&1 | tail -5
```
预期：无错误。重点确认 `AutoCompactDecision` 新字段的全部消费方（`autoCompactDecisionLogContext`、v4-bridge 投影）未因新增 `reservedLine` 报错。

- [ ] **Step 4: 上层包冒烟**

```bash
cd D:\projects\Quin\quin-work && npx tsc -p apps/quin-cli/tsconfig.json --noEmit 2>&1 | tail -5
```
预期：无新增错误（`compactActiveConversation` 返回值新增字段、`SessionStorePort` 可选方法均为向后兼容变更）。

- [ ] **Step 5: 汇总报告**

向用户报告：
1. 变更文件清单（新增 5 个生产文件 + 5 个测试文件；修改约 10 个文件）；
2. 全量测试结果（原样贴出 PASS/FAIL 统计）；
3. 三个默认设计决策的实施情况；
4. 提醒：git 提交由用户手动执行（建议的 commit message 草稿：`feat: 复刻 Kimi-Code 自动压缩机制（双条件触发/用户消息保留/恢复脚注/TODO 重挂）`）。

---

## Self-Review 记录

1. **Spec 覆盖**（对照分析文档 §七 最小复刻清单）：
   - 清单 1（阈值双条件+防抖）→ Task 2 ✅
   - 清单 2（分语种 token 估算）→ Task 1 ✅
   - 清单 3（摘要请求 text-only + Kimi 指令）→ Task 3（输出上限保持 Quin 现值 20K，见下方"有意保留的差异"）✅
   - 清单 4（切分安全）→ Quin 现有 assistant 轮分组已等价，未动 ✅
   - 清单 5（2 万预算用户消息保留 + elision + 前缀 + 摘要 + 脚注 + 继续提醒）→ Task 4/5/6/7 ✅
   - 清单 6（TODO 重挂 + 禁止转录）→ Task 3（指令条款）+ Task 6（活版本重挂）✅
   - 清单 7（失败恢复：比例收缩/丢最老/前缀校验）→ Task 8（"丢最老消息重试"以比例收缩与现有 reselect 覆盖，未单独实现空响应丢最老——空响应已由现有 `isCompactEmptyLengthFinish` 归类超窗走收缩路径）✅
   - 清单 8（可观测）→ Quin CompactTimeline 已有 source/tokens_before/after/duration/attempt，零遥测约束下不加远端上报 ✅
2. **占位符扫描**：无 TBD/TODO；两处"执行者注意"是对既有 helper 签名的对齐指引而非占位。
3. **类型一致性**：`HandoffUserMessageEntry`/`HandoffKeptMessage`/`RecoveryWindow`/`getSessionStorageLocation` 签名在定义与消费任务间已核对一致。

## 有意保留的差异（与 Kimi 原版不同之处，均已在对应任务注明理由）

| 差异 | 理由 |
|------|------|
| 摘要输出上限保持 20K（Kimi 为 128K） | Quin 的 outputReserve/预算体系与 20K 联动；128K 摘要无必要且浪费 |
| 保留最近 1 组工作现场（Kimi 纯摘要交接） | 避免波及 compact-persistence 的 anchor/tail 持久化语义；与 Kimi readState 重注入哲学一致。最终审查 Critical 修复补充：冷恢复布局已通过 handoff 段重排（compactHandoff.order 标记 + compact-session 重排到摘要之前）与 live 布局 [prefix→handoff→摘要→preserved→reminders] 对齐（冷恢复无 prefix，即 [handoff→摘要→preserved→reminders]） |
| 旁车 JSONL 替代 wire.jsonl 脚注格式 | Quin 权威存储是 sqlite；旁车是模型可读的等价落点 |
| provider usage token 锚定保留（Kimi 纯本地估算） | Quin 已有的精度优势，只替换 fallback 估算口径 |
| 熔断器/rapid-refill 保留 | Kimi 无此机制但 Quin 的运行环境（多 provider）需要；防抖与其叠加 |
