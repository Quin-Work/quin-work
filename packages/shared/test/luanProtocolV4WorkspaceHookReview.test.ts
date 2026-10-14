import assert from "node:assert/strict";
import test from "node:test";
import {
  presentWorkspaceHookReviewRequestSchema,
  requestWorkspaceHookReviewTargetSchema,
  workspaceHookReviewCommandTargetSchema,
  workspaceHookReviewDecisionSchema,
  workspaceHookReviewRequestPayloadSchema,
  workspaceHookReviewTrustStateSchema,
  workspaceHookTrustRevokeTargetSchema,
} from "../src/luan-protocol-v4/workspace-hook-review.js";

/**
 * 工作区 Hook 审核协议的验收边界（`packages/shared/src/luan-protocol-v4/workspace-hook-review.ts`）。
 *
 * 这个模块只有 zod schema，所以唯一的运行时证据就是边界校验器本身。四类容易写错的规则：
 *
 * 1. **合法性不等于「字段都对」**：`deadlineAt` 不得早于 `createdAt`，`summary` 的三个计数
 *    必须与 `items` 严格一致（条数 / 去重事件数 / 待准入状态数）。任一处不符都是硬拒绝——
 *    否则 UI 会显示「3 个待确认」而实际只有 1 条待处理。
 * 2. **跨字段检查只在结构合法时发生**：结构本身不合法时只报缺失字段，不叠加计数错误。
 * 3. **字符串一律 trim 后非空，且 trim 结果写回解析输出**；`matcher` 是唯一例外（可选自由文本）。
 * 4. **各处字段面并不对称**：`remoteSessionId` 在 flow 目标、revoke 目标与请求载荷上可选，
 *    在 present 请求上则是未知字段（strict 直接拒）。
 */

const DIGEST_A = "a".repeat(64);
const DIGEST_B = "b".repeat(64);
const PENDING_TRUST_STATES: readonly string[] = ["pending_trust", "revoked", "stale_digest"];

interface RejectedResult {
  success: boolean;
  error?: { issues: readonly { path: readonly PropertyKey[] }[] };
}

/** 断言样本被拒，并返回错误归因路径（如 `summary.hookCount`）——客户端靠它定位到具体字段。 */
function rejectedPaths(result: RejectedResult, label: string): string[] {
  assert.equal(result.success, false, `${label}：该样本必须被拒，否则断言失去意义`);
  const issues = result.error?.issues ?? [];
  assert.notEqual(issues.length, 0, `${label}：拒绝必须附带可归因的 issue`);
  return issues.map((issue) => issue.path.join("."));
}

function baselineItem(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    reviewItemId: "item-1",
    event: "PreToolUse",
    matcher: "Bash",
    type: "command",
    displayName: "格式化脚本",
    displayCommand: "pnpm fmt",
    sourcePath: ".luan/hooks.json",
    resolvedTimeoutMs: 60_000,
    resolvedMaxOutputBytes: 1_048_576,
    executionMode: "foreground",
    configuredEnabled: true,
    editable: true,
    trustState: "pending_trust",
    ...overrides,
  };
}

/** 合法基准样本：两条 item（一条待确认、一条已持久信任），三个计数与之一致。 */
function baselinePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: "workspaceHookReview",
    reviewFlowId: "flow-1",
    generation: 1,
    interactionId: "interaction-1",
    sessionId: "session-1",
    taskId: "task-1",
    runId: "run-1",
    workspaceIdentity: "ws-1",
    workspaceLabel: "luan-work",
    bundleDigest: DIGEST_A,
    createdAt: 1_700_000_000_000,
    deadlineAt: 1_700_000_060_000,
    sourceFiles: [{ path: ".luan/hooks.json", displayPath: "hooks.json", editable: true }],
    summary: { eventCount: 2, hookCount: 2, pendingCount: 1 },
    items: [
      baselineItem(),
      baselineItem({ reviewItemId: "item-2", event: "Stop", trustState: "trusted_persistent" }),
    ],
    warningCode: "workspace_hooks_execute_code",
    ...overrides,
  };
}

/** 由 items 反推一份合法 summary：待准入状态口径独立写在这里，与实现互为对照。 */
function itemsPayload(items: Record<string, unknown>[]): Record<string, unknown> {
  return baselinePayload({
    items,
    summary: {
      hookCount: items.length,
      eventCount: new Set(items.map((entry) => entry.event)).size,
      pendingCount: items.filter((entry) => PENDING_TRUST_STATES.includes(String(entry.trustState)))
        .length,
    },
  });
}

function baselineCommandTarget(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sessionId: "session-1",
    taskId: "task-1",
    runId: "run-1",
    workspaceIdentity: "ws-1",
    bundleDigest: DIGEST_A,
    reviewFlowId: "flow-1",
    generation: 1,
    interactionId: "interaction-1",
    ...overrides,
  };
}

function baselineRevokeTarget(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sessionId: "session-1",
    workspaceIdentity: "ws-1",
    bundleDigest: DIGEST_A,
    hookDeclarationDigests: [DIGEST_B],
    ...overrides,
  };
}

function baselineRequestTarget(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sessionId: "session-1",
    workspaceIdentity: "ws-1",
    bundleDigest: DIGEST_A,
    ...overrides,
  };
}

function baselinePresentRequest(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    reviewFlowId: "flow-1",
    generation: 1,
    interactionId: "interaction-1",
    sessionId: "session-1",
    workspaceIdentity: "ws-1",
    bundleDigest: DIGEST_A,
    settingsSection: "hooks",
    settingsScope: "workspace",
    ...overrides,
  };
}

test("完整合法的审核请求通过，items 顺序与标识原样保留", () => {
  const result = workspaceHookReviewRequestPayloadSchema.safeParse(baselinePayload());
  assert.equal(result.success, true, "基准样本必须合法，后面的负例才有意义");
  assert.ok(result.success);

  assert.equal(result.data.kind, "workspaceHookReview");
  assert.equal(result.data.warningCode, "workspace_hooks_execute_code");
  assert.equal(result.data.bundleDigest, DIGEST_A);
  assert.deepEqual(result.data.summary, { eventCount: 2, hookCount: 2, pendingCount: 1 });
  assert.deepEqual(
    result.data.items.map((entry) => entry.reviewItemId),
    ["item-1", "item-2"],
    "审核列表按提交顺序展示，schema 不得重排或去重",
  );
  assert.deepEqual(result.data.sourceFiles, [
    { path: ".luan/hooks.json", displayPath: "hooks.json", editable: true },
  ]);
});

test("items 为空也合法：三个计数必须同时为 0", () => {
  const empty = itemsPayload([]);
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(empty).success,
    true,
    "没有待审核项的 flow 是合法状态（开场先展示「无待确认」而不是报错）",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse({
        ...empty,
        summary: { eventCount: 0, hookCount: 0, pendingCount: 1 },
      }),
      "空 items 却声称有一个待确认项",
    ),
    ["summary.pendingCount"],
  );
});

test("deadlineAt 允许等于 createdAt，严格早于才被拒并归因到 deadlineAt", () => {
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(
      baselinePayload({ createdAt: 1_700_000_000_000, deadlineAt: 1_700_000_000_000 }),
    ).success,
    true,
    "同刻到期是合法边界，只有严格早于才是笔误",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        baselinePayload({ createdAt: 100, deadlineAt: 99 }),
      ),
      "到期早于创建",
    ),
    ["deadlineAt"],
  );
});

test("hookCount 等于 items 条数，eventCount 等于去重后的事件数", () => {
  const sameEventTwice = [baselineItem(), baselineItem({ reviewItemId: "item-2" })];
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(
      baselinePayload({
        items: sameEventTwice,
        summary: { eventCount: 1, hookCount: 2, pendingCount: 2 },
      }),
    ).success,
    true,
    "同一事件下的两条 hook 只算一个事件",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        baselinePayload({
          items: sameEventTwice,
          summary: { eventCount: 2, hookCount: 2, pendingCount: 2 },
        }),
      ),
      "把两条同事件 hook 当成两个事件",
    ),
    ["summary.eventCount"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        baselinePayload({ summary: { eventCount: 2, hookCount: 3, pendingCount: 1 } }),
      ),
      "hookCount 与 items 条数不符",
    ),
    ["summary.hookCount"],
  );
});

test("pendingCount 只数 pending_trust / revoked / stale_digest，blocked 与已信任都不算", () => {
  for (const trustState of PENDING_TRUST_STATES) {
    assert.equal(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ trustState })]),
      ).success,
      true,
      `${trustState} 计入待准入，pendingCount 应为 1`,
    );
  }
  for (const trustState of [
    "not_applicable",
    "trusted_persistent",
    "blocked_untrusted",
    "blocked_policy",
  ]) {
    assert.equal(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ trustState })]),
      ).success,
      true,
      `${trustState} 不是待准入状态，pendingCount 应为 0`,
    );
    assert.deepEqual(
      rejectedPaths(
        workspaceHookReviewRequestPayloadSchema.safeParse(
          baselinePayload({
            items: [baselineItem({ trustState })],
            summary: { eventCount: 1, hookCount: 1, pendingCount: 1 },
          }),
        ),
        `${trustState} 被误计入待确认`,
      ),
      ["summary.pendingCount"],
    );
  }
});

test("reviewItemId 必须唯一：重复即被拒并归因到 items", () => {
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem(), baselineItem({ event: "Stop" })]),
      ),
      "同一 reviewItemId 出现两次（计数本身自洽，只有重复这一条错）",
    ),
    ["items"],
  );
});

test("item 结构不合法时只报缺失字段，不叠加跨字段计数错误", () => {
  const paths = rejectedPaths(
    workspaceHookReviewRequestPayloadSchema.safeParse(
      baselinePayload({
        items: [{}],
        summary: { eventCount: 9, hookCount: 9, pendingCount: 9 },
      }),
    ),
    "item 缺字段且计数同时不符",
  );
  assert.equal(
    paths.every((path) => path.startsWith("items.0.")),
    true,
    `结构错误应当先于计数错误上报，实际报了 ${paths.join(", ")}`,
  );
});

test("每一层 object 都是 strict：未知字段被拒，根层归因为空路径", () => {
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(baselinePayload({ surprise: 1 })),
      "根层多字段",
    ),
    [""],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([{ ...baselineItem(), surprise: 1 }]),
      ),
      "item 多字段",
    ),
    ["items.0"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        baselinePayload({
          summary: { eventCount: 2, hookCount: 2, pendingCount: 1, surprise: 1 },
        }),
      ),
      "summary 多字段",
    ),
    ["summary"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        baselinePayload({
          sourceFiles: [{ path: "hooks.json", displayPath: "hooks.json", editable: true, x: 1 }],
        }),
      ),
      "sourceFiles 多字段",
    ),
    ["sourceFiles.0"],
  );
});

test("item.trustState 是封闭枚举，未知准入状态被拒", () => {
  assert.equal(
    workspaceHookReviewTrustStateSchema.safeParse("trusted_persistent").success,
    true,
    "枚举本身要认已知状态",
  );
  assert.equal(workspaceHookReviewTrustStateSchema.safeParse("trusted").success, false);
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ trustState: "trusted" })]),
      ),
      "未知准入状态",
    ),
    ["items.0.trustState"],
  );
});

test("item.event 是封闭的七个事件名，其它事件名被拒", () => {
  const events = [
    "SessionStart",
    "UserPromptSubmit",
    "PreToolUse",
    "PermissionRequest",
    "PostToolUse",
    "PostToolUseFailure",
    "Stop",
  ];
  const items = events.map((event, index) =>
    baselineItem({ reviewItemId: `item-${index}`, event }),
  );
  const allEvents = itemsPayload(items);
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(allEvents).success,
    true,
    "七个事件名都应被接受",
  );
  assert.deepEqual(allEvents.summary, { eventCount: 7, hookCount: 7, pendingCount: 7 });
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ event: "TaskEnd" })]),
      ),
      "未知事件名",
    ),
    ["items.0.event"],
  );
});

test("item 的枚举与配额：type / executionMode 封闭，超时与输出上限不接受 0", () => {
  for (const type of ["command", "process"]) {
    assert.equal(
      workspaceHookReviewRequestPayloadSchema.safeParse(itemsPayload([baselineItem({ type })]))
        .success,
      true,
      `${type} 是合法 hook 类型`,
    );
  }
  for (const executionMode of ["foreground", "background"]) {
    assert.equal(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ executionMode })]),
      ).success,
      true,
      `${executionMode} 是合法执行模式`,
    );
  }
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ type: "hook" })]),
      ),
      "未知 hook 类型",
    ),
    ["items.0.type"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ resolvedTimeoutMs: 0 })]),
      ),
      "超时为 0",
    ),
    ["items.0.resolvedTimeoutMs"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ resolvedMaxOutputBytes: 0 })]),
      ),
      "输出上限为 0",
    ),
    ["items.0.resolvedMaxOutputBytes"],
  );
});

test("bundleDigest 只接受小写 64 位十六进制", () => {
  assert.equal(
    workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget()).success,
    true,
    "合法基准必须通过",
  );
  const rejected = [
    ["A".repeat(64), "全大写"],
    [DIGEST_A.slice(0, 63), "63 位"],
    [`${DIGEST_A}a`, "65 位"],
    ["g".repeat(64), "含非十六进制字符"],
    [` ${DIGEST_A}`, "带空白"],
  ] as const;
  for (const [bundleDigest, label] of rejected) {
    assert.deepEqual(
      rejectedPaths(
        workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget({ bundleDigest })),
        `摘要${label}`,
      ),
      ["bundleDigest"],
    );
  }
});

test("generation 是正整数：0 与非整数被拒", () => {
  assert.equal(
    workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget({ generation: 2 }))
      .success,
    true,
    "代次 2 合法",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget({ generation: 0 })),
      "代次 0",
    ),
    ["generation"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget({ generation: 1.5 })),
      "代次非整数",
    ),
    ["generation"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(baselinePayload({ generation: 0 })),
      "载荷代次 0",
    ),
    ["generation"],
  );
});

test("decision 只能 trust_selected，reviewItemIds trim 后去空、去重且大小写敏感", () => {
  assert.equal(
    workspaceHookReviewDecisionSchema.safeParse({
      action: "trust_selected",
      reviewItemIds: ["item-1"],
    }).success,
    true,
    "合法基准必须通过",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewDecisionSchema.safeParse({
        action: "trust_all",
        reviewItemIds: ["item-1"],
      }),
      "未知动作",
    ),
    ["action"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewDecisionSchema.safeParse({ action: "trust_selected", reviewItemIds: [] }),
      "空选择",
    ),
    ["reviewItemIds"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewDecisionSchema.safeParse({
        action: "trust_selected",
        reviewItemIds: ["   "],
      }),
      "只有空白的标识",
    ),
    ["reviewItemIds.0"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewDecisionSchema.safeParse({
        action: "trust_selected",
        reviewItemIds: [" item-1 ", "item-1"],
      }),
      "trim 之后重复",
    ),
    ["reviewItemIds"],
    "去重发生在 trim 之后，否则同一条 hook 会被信任两次",
  );
  assert.deepEqual(
    workspaceHookReviewDecisionSchema.parse({
      action: "trust_selected",
      reviewItemIds: [" item-1 ", " item-2"],
    }).reviewItemIds,
    ["item-1", "item-2"],
    "标识按 trim 后的值写回",
  );
  assert.equal(
    workspaceHookReviewDecisionSchema.safeParse({
      action: "trust_selected",
      reviewItemIds: ["item-1", "ITEM-1"],
    }).success,
    true,
    "去重区分大小写：reviewItemId 由生成方保证，这里不做大小写归一",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewDecisionSchema.safeParse({
        action: "trust_selected",
        reviewItemIds: ["item-1"],
        extra: 1,
      }),
      "decision 多字段",
    ),
    [""],
  );
});

test("revoke 目标：hookDeclarationDigests 至少一项且必须唯一", () => {
  assert.equal(
    workspaceHookTrustRevokeTargetSchema.safeParse(baselineRevokeTarget()).success,
    true,
    "合法基准必须通过",
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookTrustRevokeTargetSchema.safeParse(
        baselineRevokeTarget({ hookDeclarationDigests: [] }),
      ),
      "空摘要清单",
    ),
    ["hookDeclarationDigests"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookTrustRevokeTargetSchema.safeParse(
        baselineRevokeTarget({ hookDeclarationDigests: [DIGEST_B, DIGEST_B] }),
      ),
      "重复摘要",
    ),
    ["hookDeclarationDigests"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookTrustRevokeTargetSchema.safeParse(
        baselineRevokeTarget({ hookDeclarationDigests: [DIGEST_B, "B".repeat(64)] }),
      ),
      "第二条摘要非法",
    ),
    ["hookDeclarationDigests.1"],
  );
});

test("审核命令 target 的必填面：缺字段与未知字段都被拒", () => {
  assert.equal(
    workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget()).success,
    true,
    "合法基准必须通过",
  );
  assert.equal(
    workspaceHookReviewCommandTargetSchema.safeParse(
      baselineCommandTarget({ remoteSessionId: "remote-1" }),
    ).success,
    true,
    "远程会话标识可选",
  );
  const missingWorkspace = baselineCommandTarget();
  delete missingWorkspace.workspaceIdentity;
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewCommandTargetSchema.safeParse(missingWorkspace),
      "缺 workspaceIdentity",
    ),
    ["workspaceIdentity"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewCommandTargetSchema.safeParse(baselineCommandTarget({ extra: 1 })),
      "未知字段",
    ),
    [""],
  );
});

test("三种协议形状的字段面不同：remoteSessionId 的可选性并不一致", () => {
  assert.equal(
    requestWorkspaceHookReviewTargetSchema.safeParse(baselineRequestTarget()).success,
    true,
    "开流程 target 的合法基准",
  );
  assert.equal(
    requestWorkspaceHookReviewTargetSchema.safeParse(
      baselineRequestTarget({ remoteSessionId: "remote-1" }),
    ).success,
    true,
    "开流程 target 支持远程会话",
  );
  assert.deepEqual(
    rejectedPaths(
      requestWorkspaceHookReviewTargetSchema.safeParse(
        baselineRequestTarget({ hookDeclarationDigests: [DIGEST_B] }),
      ),
      "开流程时指定 declaration",
    ),
    [""],
    "开流程从当前 snapshot 拉全部 pending items，不接受指定 declaration",
  );
  assert.equal(
    workspaceHookTrustRevokeTargetSchema.safeParse(
      baselineRevokeTarget({ remoteSessionId: "remote-1" }),
    ).success,
    true,
    "revoke 目标要能定位远程会话",
  );
  assert.equal(
    presentWorkspaceHookReviewRequestSchema.safeParse(baselinePresentRequest()).success,
    true,
    "present 请求的合法基准",
  );
  assert.deepEqual(
    rejectedPaths(
      presentWorkspaceHookReviewRequestSchema.safeParse(
        baselinePresentRequest({ remoteSessionId: "remote-1" }),
      ),
      "present 请求带 remoteSessionId",
    ),
    [""],
    "present 请求用于跳本地设置页，字段面里没有 remoteSessionId",
  );
  assert.deepEqual(
    rejectedPaths(
      presentWorkspaceHookReviewRequestSchema.safeParse(
        baselinePresentRequest({ settingsSection: "hook" }),
      ),
      "设置分区写错",
    ),
    ["settingsSection"],
  );
  assert.deepEqual(
    rejectedPaths(
      presentWorkspaceHookReviewRequestSchema.safeParse(
        baselinePresentRequest({ settingsScope: "user" }),
      ),
      "设置范围写错",
    ),
    ["settingsScope"],
  );
  assert.deepEqual(
    rejectedPaths(
      presentWorkspaceHookReviewRequestSchema.safeParse(baselinePresentRequest({ generation: 0 })),
      "present 代次 0",
    ),
    ["generation"],
  );
});

test("时间戳必须是有限数字，负数与小数放行", () => {
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(
      baselinePayload({ createdAt: -10, deadlineAt: -5 }),
    ).success,
    true,
    "协议不约束时间戳符号，只比较先后",
  );
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(
      baselinePayload({ createdAt: 0.5, deadlineAt: 0.75 }),
    ).success,
    true,
    "小数毫秒也放行",
  );
  const rejected = [
    [Number.NaN, "NaN"],
    [Number.POSITIVE_INFINITY, "Infinity"],
    ["1700000000000", "字符串"],
  ] as const;
  for (const [createdAt, label] of rejected) {
    assert.deepEqual(
      rejectedPaths(
        workspaceHookReviewRequestPayloadSchema.safeParse(baselinePayload({ createdAt })),
        `createdAt 为${label}`,
      ),
      ["createdAt"],
    );
  }
});

test("字符串字段 trim 后非空且写回 trim 结果，matcher 是唯一例外", () => {
  const parsed = workspaceHookReviewRequestPayloadSchema.parse(
    baselinePayload({ sessionId: " session-1 ", workspaceLabel: " luan-work " }),
  );
  assert.equal(parsed.sessionId, "session-1");
  assert.equal(parsed.workspaceLabel, "luan-work");
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(baselinePayload({ workspaceLabel: "   " })),
      "只有空白的标签",
    ),
    ["workspaceLabel"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(baselinePayload({ remoteSessionId: "" })),
      "空 remoteSessionId",
    ),
    ["remoteSessionId"],
  );
  assert.deepEqual(
    rejectedPaths(
      workspaceHookReviewRequestPayloadSchema.safeParse(
        itemsPayload([baselineItem({ displayName: "" })]),
      ),
      "空展示名",
    ),
    ["items.0.displayName"],
  );
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(itemsPayload([baselineItem({ matcher: "" })]))
      .success,
    true,
    "matcher 是可选自由文本，空串表示匹配全部",
  );
  const withoutMatcher = baselineItem();
  delete withoutMatcher.matcher;
  assert.equal(
    workspaceHookReviewRequestPayloadSchema.safeParse(itemsPayload([withoutMatcher])).success,
    true,
    "不写 matcher 也合法",
  );
});
