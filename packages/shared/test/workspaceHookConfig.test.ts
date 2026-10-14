import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_WORKSPACE_HOOK_MAX_OUTPUT_BYTES,
  DEFAULT_WORKSPACE_HOOK_TIMEOUT_MS,
  WORKSPACE_HOOK_EVENT_NAMES,
  resolveWorkspaceHookConfiguredGates,
  resolveWorkspaceHookMaxOutputBytes,
  resolveWorkspaceHookRuntimeRoot,
  resolveWorkspaceHookTimeoutMs,
  workspaceHooksConfigSchema,
} from "../src/workspace-hook-config.js";

/**
 * 工作区 Hook 的配置解析与门禁（FR-6）。
 *
 * 这一层决定**hook 到底会不会跑**，有两处特别容易写错：
 *
 * 1. **门禁是三重 AND，且两个"未声明"默认是开**：`enabled` 没写不等于关，
 *    但显式写 `false` 必须真的关掉。写反一处的后果是"用户以为关了，其实在跑"。
 * 2. **配额有下限**：超时与输出上限都被夹到 ≥1——0 或负数会被下游当成"不限制"，
 *    而"不限制"与"立刻超时"是两个极端，任何一个都不该由一次笔误产生。
 */

test("事件名是 PRD 列出的那七个（少一个等于该事件永远不触发）", () => {
  assert.deepEqual(
    [...WORKSPACE_HOOK_EVENT_NAMES],
    [
      "SessionStart",
      "UserPromptSubmit",
      "PreToolUse",
      "PermissionRequest",
      "PostToolUse",
      "PostToolUseFailure",
      "Stop",
    ],
  );
  // schema 的事件键必须与事件名清单一致，否则会出现"能配但不触发"或"能触发但配不了"。
  const parsed = workspaceHooksConfigSchema.parse({ events: { Stop: [] } });
  assert.deepEqual(Object.keys(parsed.events ?? {}), ["Stop"]);
});

test("根配置 schema 是 strict：未知事件名与未知顶层键都被拒", () => {
  assert.equal(workspaceHooksConfigSchema.safeParse({ events: { NotAnEvent: [] } }).success, false);
  assert.equal(workspaceHooksConfigSchema.safeParse({ unexpected: 1 }).success, false);
});

test("根配置：timeoutMs / maxOutputBytes 必须是正数（0 与负数非法）", () => {
  assert.equal(workspaceHooksConfigSchema.safeParse({ timeoutMs: 0 }).success, false);
  assert.equal(workspaceHooksConfigSchema.safeParse({ timeoutMs: -1 }).success, false);
  assert.equal(workspaceHooksConfigSchema.safeParse({ maxOutputBytes: 1 }).success, true);
});

test("matcher 项是 strict 且 hooks 至少一条（空数组等于声明了一个不存在的 matcher）", () => {
  const matcher = (hooks: unknown[]) => ({ events: { Stop: [{ hooks }] } });
  assert.equal(workspaceHooksConfigSchema.safeParse(matcher([])).success, false);
  assert.equal(
    workspaceHooksConfigSchema.safeParse(matcher([{ command: "x", type: "command" }])).success,
    true,
  );
  assert.equal(
    workspaceHooksConfigSchema.safeParse({ events: { Stop: [{ hooks: [], extra: 1 }] } }).success,
    false,
  );
});

test("配额夹取：超时与输出上限都夹到 ≥1 且取整", () => {
  assert.equal(resolveWorkspaceHookMaxOutputBytes(0), 1);
  assert.equal(resolveWorkspaceHookMaxOutputBytes(-100), 1);
  assert.equal(resolveWorkspaceHookMaxOutputBytes(1024.6), 1025);
});

test("timeoutMs：hook 自带值优先，其次默认；两种时间键的单位不同", () => {
  const withDefault = resolveWorkspaceHookTimeoutMs({ type: "command" }, 60_000);
  assert.equal(withDefault, 60_000);

  assert.equal(resolveWorkspaceHookTimeoutMs({ timeoutMs: 5_000, type: "command" }, 60_000), 5_000);
  // `timeout` 是**秒**：5 表示 5 秒，不是 5 毫秒。
  assert.equal(resolveWorkspaceHookTimeoutMs({ timeout: 5, type: "command" }, 60_000), 5_000);
  // process 类型只认 timeoutMs（不支持秒单位那条）。
  assert.equal(resolveWorkspaceHookTimeoutMs({ timeout: 5, type: "process" }, 60_000), 60_000);
  // 夹到 ≥1：0 会被下游当成"不限制"，不该由一次笔误产生。
  assert.equal(resolveWorkspaceHookTimeoutMs({ timeoutMs: 0, type: "command" }, 60_000), 1);
});

test("运行时根：enabled 是**或**（任何一层打开就打开），配额是**后者覆盖**", () => {
  const merged = resolveWorkspaceHookRuntimeRoot([
    { enabled: false, maxOutputBytes: 1_024, timeoutMs: 1_000 },
    { enabled: true, timeoutMs: 2_000 },
    undefined,
    {},
  ]);

  assert.equal(merged.enabled, true);
  assert.equal(merged.timeoutMs, 2_000);
  // 后一层没写 maxOutputBytes，前一层保留。
  assert.equal(merged.maxOutputBytes, 1_024);
});

test("运行时根：全空时给出安全默认，且默认值本身是合法的", () => {
  const merged = resolveWorkspaceHookRuntimeRoot([undefined, {}]);
  assert.deepEqual(merged, {
    enabled: false,
    maxOutputBytes: DEFAULT_WORKSPACE_HOOK_MAX_OUTPUT_BYTES,
    timeoutMs: DEFAULT_WORKSPACE_HOOK_TIMEOUT_MS,
  });
  assert.equal(DEFAULT_WORKSPACE_HOOK_TIMEOUT_MS > 0, true);
  assert.equal(DEFAULT_WORKSPACE_HOOK_MAX_OUTPUT_BYTES > 0, true);
});

test("运行时根：显式 false 但上层 true 仍是 true（这是「或」而不是「后者覆盖」）", () => {
  const merged = resolveWorkspaceHookRuntimeRoot([{ enabled: true }, { enabled: false }]);
  assert.equal(merged.enabled, true);
});

test("门禁：三重 AND，且两个未声明默认是**开**（不写不等于关）", () => {
  const allDefault = resolveWorkspaceHookConfiguredGates({ runtimeHooksEnabled: true });
  assert.deepEqual(allDefault, {
    configuredEnabled: true,
    declarationEnabled: true,
    runtimeHooksEnabled: true,
    sourceRootEnabled: true,
  });

  // 显式关掉任意一重，configuredEnabled 即为 false——但**各重自身的值如实反映**，
  // 界面上才能显示"是哪一重关掉的"，而不是笼统一个 disabled。
  const sourceOff = resolveWorkspaceHookConfiguredGates({
    runtimeHooksEnabled: true,
    sourceEnabled: false,
  });
  assert.equal(sourceOff.configuredEnabled, false);
  assert.equal(sourceOff.sourceRootEnabled, false);
  assert.equal(sourceOff.declarationEnabled, true);

  const declarationOff = resolveWorkspaceHookConfiguredGates({
    runtimeHooksEnabled: true,
    declarationEnabled: false,
  });
  assert.equal(declarationOff.configuredEnabled, false);
  assert.equal(declarationOff.declarationEnabled, false);

  const runtimeOff = resolveWorkspaceHookConfiguredGates({ runtimeHooksEnabled: false });
  assert.equal(runtimeOff.configuredEnabled, false);
  assert.equal(runtimeOff.runtimeHooksEnabled, false);
  // 运行时关了，但来源与声明本身仍是"开"的状态（供界面区分）。
  assert.equal(runtimeOff.sourceRootEnabled, true);
  assert.equal(runtimeOff.declarationEnabled, true);
});

test("门禁：三重全关仍是 false（不会因为「多个 false」而异或回来）", () => {
  const allOff = resolveWorkspaceHookConfiguredGates({
    declarationEnabled: false,
    runtimeHooksEnabled: false,
    sourceEnabled: false,
  });
  assert.equal(allOff.configuredEnabled, false);
});
