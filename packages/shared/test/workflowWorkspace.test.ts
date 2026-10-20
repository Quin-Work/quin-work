import assert from "node:assert/strict";
import test from "node:test";
import {
  v4ConversationWorkflowRunNodeResultParamsSchema,
  v4ConversationWorkflowRunNodeResultResultSchema,
  v4ConversationWorkflowRunWorkspaceParamsSchema,
  v4ConversationWorkflowRunWorkspaceResultSchema,
  WORKFLOW_WORKSPACE_LIMITS,
  workflowRunWorkspaceNodeErrorSchema,
  workflowRunWorkspaceNodeKindSchema,
  workflowRunWorkspaceNodeSchema,
  workflowRunWorkspaceNodeStatusSchema,
  workflowRunWorkspaceNodeSummarySchema,
} from "../src/quin-protocol-v4/workflow-workspace.js";

/**
 * 工作区 transcript（`packages/shared/src/quin-protocol-v4/workflow-workspace.ts`）的可观察契约。
 *
 * 这个模块没有可执行逻辑，运行时面就是几个 zod schema——两条只读 v4 query 的线上闸门、
 * 以及侧板工具卡片的行形状。断言按三层：
 * 1. **形状与范围**：合法基准必须先过，越界一格必须被拒；数字一律指向
 *    `WORKFLOW_WORKSPACE_LIMITS`，不在测试里另抄一份（免得两侧各自漂移）；
 * 2. **严格性**：全部对象 strict，未知键被**拒**而不是被静默剥离；缺席的键也不会被注入默认值
 *    （`inputTruncated` 缺席 ≠ false，这是升级前历史行的唯一形状）；
 * 3. **长度按码点**：`op` 上界是 Unicode 码点数，不是字节数也不是 UTF-16 码元数——
 *    写方（引擎）与读方（UI）只要有一边按字节估，长 op 名就会在真机上截错。
 *
 * 每个负例都配同结构的合法基准，并把「被指责的字段 + 原因」也断言出来
 * （`failureReasons`）：只断 `success === false` 的话，负例完全可能因为别的原因失败而假通过。
 */

type ParseLike = { success: boolean; error?: unknown };
type SchemaProbe = { safeParse: (value: unknown) => ParseLike };

/** 失败时被指责的字段与原因（`<字段路径>:<zod code>`），用来把负例钉死在预期的失败上。 */
function failureReasons(result: ParseLike): string[] {
  if (result.success) return ["<success>"];
  const error = result.error as { issues: { path: PropertyKey[]; code: string }[] };
  return error.issues.map(
    (issue) => `${issue.path.map(String).join(".") || "<root>"}:${issue.code}`,
  );
}

function without(input: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...input };
  delete copy[key];
  return copy;
}

/** 最小合法行：只带 journal 一定有的六个字段（升级前的历史行就是这个形状）。 */
function legacyNode(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    siteId: "site-1",
    ordinal: 0,
    kind: "world-read",
    status: "completed",
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_500,
    ...overrides,
  };
}

/** facade 注册表里 `files.*` / `git.*` / `world.run` 的 op 名（`dynamic-workflow/src/facade/registry.ts`）。 */
const FACADE_OPS = [
  "glob",
  "read",
  "grep",
  "git-changed-files",
  "git-diff",
  "git-status",
  "git-log",
  "run",
] as const;

test("上界表就是契约：五个数字全部对上，且最长真实 op 名留有余量", () => {
  assert.deepEqual(WORKFLOW_WORKSPACE_LIMITS, {
    maxNodes: 2000,
    maxOpLength: 32,
    maxArgs: 16,
    maxErrorMessageLength: 2000,
    resultMaxBytes: 32 * 1024,
  });
  const longest = FACADE_OPS.reduce((a, b) => (b.length > a.length ? b : a));
  assert.equal(longest, "git-changed-files");
  assert.ok(
    longest.length <= WORKFLOW_WORKSPACE_LIMITS.maxOpLength,
    "op 上界必须容得下真实最长的 op 名",
  );
  assert.ok(
    WORKFLOW_WORKSPACE_LIMITS.maxArgs >= 3,
    "未截断的原值按 facade 签名最多 3 个实参，上界不能低于它",
  );
});

test("主路径：一条带 op / args / 摘要的 completed 行原样通过且不丢字段", () => {
  const line = legacyNode({
    ordinal: 3,
    op: "glob",
    args: ["**/*.ts", { cwd: "src" }],
    summary: { resultBytes: 1024, resultCount: 12 },
  });
  assert.equal(workflowRunWorkspaceNodeSchema.safeParse(line).success, true);
  assert.deepEqual(
    workflowRunWorkspaceNodeSchema.parse(line),
    line,
    "过闸不该改写正文：args 里的对象引用与值都原样透传",
  );
});

test("主路径：历史行（无 op / args）与失败的 world-run 行都合法", () => {
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode()).success,
    true,
    "升级前的历史行没有 op / args，必须照样过闸",
  );
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(
      legacyNode({
        kind: "world-run",
        status: "failed",
        op: "git-changed-files",
        args: [],
        error: { code: "E_NONZERO_EXIT", message: "command exited with 1" },
        summary: { resultBytes: 4096, exitCode: 1, stdoutBytes: 4090, stderrBytes: 6 },
      }),
    ).success,
    true,
  );
});

test("facade 的八个 op 名都能当 op 过闸：少一个名字就是侧板图上对不上步标签", () => {
  for (const op of FACADE_OPS) {
    assert.equal(
      workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ op })).success,
      true,
      `${op} 必须能作为 op 过闸`,
    );
  }
});

test("op 的上界按 Unicode 码点计，不是字节也不是 UTF-16 码元", () => {
  const withOp = (op: string) => workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ op }));
  assert.equal(withOp("git-changed-files").success, true, "基准样本必须合法");
  // 32 个汉字 = 96 字节，仍然合法：上界不是字节数。
  assert.equal(withOp("小".repeat(32)).success, true, "32 个码点的汉字合法");
  assert.deepEqual(failureReasons(withOp("小".repeat(33))), ["op:too_big"]);
  // 32 个 emoji = 64 个 UTF-16 码元，仍然合法：上界不是码元数。
  assert.equal(withOp("🦢".repeat(32)).success, true, "32 个码点的 emoji 合法");
  assert.deepEqual(failureReasons(withOp("🦢".repeat(33))), ["op:too_big"]);
  // 空串不是「没有 op」：没有就缺席，有就必须非空。
  assert.deepEqual(failureReasons(withOp("")), ["op:too_small"]);
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(without(legacyNode(), "op")).success,
    true,
    "op 是 optional：漏掉键才表示「老行没有这一步的名字」",
  );
});

test("args 只限项数不限内容：16 项通过，17 项被拒，单条正文可以很大", () => {
  const withArgs = (args: unknown[]) =>
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ args }));
  assert.equal(
    withArgs(Array.from({ length: WORKFLOW_WORKSPACE_LIMITS.maxArgs }, () => "x")).success,
    true,
  );
  assert.deepEqual(
    failureReasons(
      withArgs(Array.from({ length: WORKFLOW_WORKSPACE_LIMITS.maxArgs + 1 }, () => "x")),
    ),
    ["args:too_big"],
  );
  // 实参正文本身不受 schema 约束（这正是 inputTruncated 存在的理由：有界化在引擎侧做）。
  assert.equal(withArgs(["x".repeat(1_000_000)]).success, true);
  assert.equal(withArgs([undefined, null, 42, { nested: [] }]).success, true);
  assert.equal(withArgs([]).success, true, "空实参合法：world.run 可以不带参数");
});

test("序号与时刻：0 合法、负数与小数被拒、安全整数是隐藏的硬顶", () => {
  const withOrdinal = (ordinal: unknown) =>
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ ordinal }));
  assert.equal(withOrdinal(0).success, true, "第一行序号是 0");
  assert.equal(withOrdinal(-0).success, true, "-0 与 0 同值，非负判断放它过");
  assert.equal(withOrdinal(Number.MAX_SAFE_INTEGER).success, true);
  assert.deepEqual(failureReasons(withOrdinal(-1)), ["ordinal:too_small"]);
  assert.deepEqual(failureReasons(withOrdinal(1.5)), ["ordinal:invalid_type"]);
  assert.deepEqual(failureReasons(withOrdinal("1")), ["ordinal:invalid_type"]);
  assert.deepEqual(failureReasons(withOrdinal(Number.NaN)), ["ordinal:invalid_type"]);
  assert.deepEqual(failureReasons(withOrdinal(Number.POSITIVE_INFINITY)), ["ordinal:invalid_type"]);
  // z.number().int() 实际按安全整数收口：超过 MAX_SAFE_INTEGER 报 too_big 而不是 invalid_type。
  assert.deepEqual(failureReasons(withOrdinal(2 ** 53)), ["ordinal:too_big"]);
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ createdAt: 0 })).success,
    true,
    "epoch 0 是合法时刻",
  );
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ createdAt: 1.0000001 }))),
    ["createdAt:invalid_type"],
  );
});

test("清单上界含等号：2000 行进得来，2001 行被拒；空清单是合法的空态", () => {
  const rows = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      legacyNode({ ordinal: index, kind: "world-run", status: "running" }),
    );
  const listResult = (nodes: unknown[], truncated?: boolean) =>
    v4ConversationWorkflowRunWorkspaceResultSchema.safeParse(
      truncated === undefined ? { nodes } : { nodes, truncated },
    );
  assert.equal(listResult([]).success, true, "空清单是「还没跑」的正常空态");
  assert.equal(
    listResult(rows(WORKFLOW_WORKSPACE_LIMITS.maxNodes), true).success,
    true,
    "正好 2000 行合法（上界含等号）",
  );
  assert.deepEqual(failureReasons(listResult(rows(WORKFLOW_WORKSPACE_LIMITS.maxNodes + 1))), [
    "nodes:too_big",
  ]);
  assert.deepEqual(
    failureReasons(v4ConversationWorkflowRunWorkspaceResultSchema.safeParse({ truncated: true })),
    ["nodes:invalid_type"],
  );
});

test("清单结果上的 truncated 可缺席可显式；节点正文壳上的 truncated 必填", () => {
  assert.equal(
    v4ConversationWorkflowRunWorkspaceResultSchema.parse({ nodes: [], truncated: true }).truncated,
    true,
  );
  assert.equal(
    "truncated" in v4ConversationWorkflowRunWorkspaceResultSchema.parse({ nodes: [] }),
    false,
    "清单：缺席表示「没被截尾」，不是 false",
  );

  // 同名字段在正文壳上是必填的：那里「截断了没有」必须被明确回答。
  const shell = { status: "completed", truncated: false, totalBytes: 0 };
  assert.equal(v4ConversationWorkflowRunNodeResultResultSchema.safeParse(shell).success, true);
  assert.equal(
    v4ConversationWorkflowRunNodeResultResultSchema.safeParse({
      status: "completed",
      totalBytes: 0,
    }).success,
    false,
  );
  // 而且它只认布尔，不认真值字符串 / 数字。
  assert.deepEqual(
    failureReasons(
      v4ConversationWorkflowRunNodeResultResultSchema.safeParse({ ...shell, truncated: "false" }),
    ),
    ["truncated:invalid_type"],
  );
  assert.deepEqual(
    failureReasons(
      v4ConversationWorkflowRunNodeResultResultSchema.safeParse({ ...shell, truncated: 0 }),
    ),
    ["truncated:invalid_type"],
  );
});

test("缺省键缺席就是缺席：schema 不注入默认值", () => {
  const parsed = workflowRunWorkspaceNodeSchema.parse(legacyNode());
  for (const key of ["op", "args", "inputTruncated", "error", "summary"]) {
    assert.equal(key in parsed, false, `${key} 不该被凭空造出来`);
  }
  for (const key of ["siteId", "ordinal", "kind", "status", "createdAt", "updatedAt"]) {
    assert.equal(key in parsed, true);
  }
  // 缺省 32 KiB 的钳制在网关侧做，schema 不补一个 maxBytes 出来。
  const params = { sessionId: "sess-1", runId: "run-1", siteId: "site-1", ordinal: 0 };
  assert.equal("maxBytes" in v4ConversationWorkflowRunNodeResultParamsSchema.parse(params), false);
  // 连可选字段显式在场时也不代填兄弟字段。
  const withSummary = workflowRunWorkspaceNodeSchema.parse(
    legacyNode({ summary: { resultBytes: 0 } }),
  );
  assert.deepEqual(withSummary.summary, { resultBytes: 0 }, "摘要只带写入方给的那几个数");
});

test("所有对象都 strict：未知键报 unrecognized_keys，不静默剥离", () => {
  const cases: Array<[string, SchemaProbe, Record<string, unknown>]> = [
    ["node", workflowRunWorkspaceNodeSchema, legacyNode()],
    ["node error", workflowRunWorkspaceNodeErrorSchema, { code: "E", message: "m" }],
    ["node summary", workflowRunWorkspaceNodeSummarySchema, { resultBytes: 0 }],
    [
      "workspace params",
      v4ConversationWorkflowRunWorkspaceParamsSchema,
      { sessionId: "sess-1", runId: "run-1" },
    ],
    ["workspace result", v4ConversationWorkflowRunWorkspaceResultSchema, { nodes: [legacyNode()] }],
    [
      "node result params",
      v4ConversationWorkflowRunNodeResultParamsSchema,
      { sessionId: "sess-1", runId: "run-1", siteId: "site-1", ordinal: 0 },
    ],
    [
      "node result result",
      v4ConversationWorkflowRunNodeResultResultSchema,
      { status: "completed", truncated: false, totalBytes: 0 },
    ],
  ];
  for (const [label, schema, sample] of cases) {
    assert.equal(schema.safeParse(sample).success, true, `${label} 的基准样本必须合法`);
    assert.deepEqual(
      failureReasons(schema.safeParse({ ...sample, __probe: 1 })),
      ["<root>:unrecognized_keys"],
      `${label} 必须 strict 报错：剥离会把协议漂移藏起来`,
    );
  }
  // journal 的 error_json 里有更多字段，但只有 code 与 message 出协议。
  assert.deepEqual(
    failureReasons(
      workflowRunWorkspaceNodeSchema.safeParse(
        legacyNode({ error: { code: "E", message: "m", stack: "at x" } }),
      ),
    ),
    ["error:unrecognized_keys"],
  );
  // 摘要上的几个数由存储层在库内算好，不许夹带别的列。
  assert.deepEqual(
    failureReasons(
      workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ summary: { resultBytes: 0, pid: 1 } })),
    ),
    ["summary:unrecognized_keys"],
  );
  // 行上多一个键就红：正文永远不进清单。
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ result: "正文" }))),
    ["<root>:unrecognized_keys"],
  );
});

test("两条 query 刻意不带 atSeq / atLogEpoch：多带一个键就整帧被拒", () => {
  for (const field of ["atSeq", "atLogEpoch"]) {
    assert.deepEqual(
      failureReasons(
        v4ConversationWorkflowRunWorkspaceParamsSchema.safeParse({
          sessionId: "sess-1",
          runId: "run-1",
          [field]: 7,
        }),
      ),
      ["<root>:unrecognized_keys"],
      `清单查询读的是 journal，没有陈旧可防`,
    );
    assert.deepEqual(
      failureReasons(
        v4ConversationWorkflowRunNodeResultParamsSchema.safeParse({
          sessionId: "sess-1",
          runId: "run-1",
          siteId: "site-1",
          ordinal: 0,
          [field]: 7,
        }),
      ),
      ["<root>:unrecognized_keys"],
      `正文查询同样是无状态只读`,
    );
  }
});

test("必填键缺席报 invalid_type，而不是被当成「用不着」", () => {
  const cases: Array<[SchemaProbe, Record<string, unknown>, string, string]> = [
    [workflowRunWorkspaceNodeSchema, legacyNode(), "updatedAt", "updatedAt:invalid_type"],
    [workflowRunWorkspaceNodeSchema, legacyNode(), "siteId", "siteId:invalid_type"],
    [v4ConversationWorkflowRunWorkspaceResultSchema, { nodes: [] }, "nodes", "nodes:invalid_type"],
    [
      workflowRunWorkspaceNodeSummarySchema,
      { resultBytes: 0 },
      "resultBytes",
      "resultBytes:invalid_type",
    ],
    [
      v4ConversationWorkflowRunNodeResultParamsSchema,
      { sessionId: "sess-1", runId: "run-1", siteId: "site-1", ordinal: 0 },
      "ordinal",
      "ordinal:invalid_type",
    ],
    [
      v4ConversationWorkflowRunNodeResultResultSchema,
      { status: "completed", truncated: false, totalBytes: 0 },
      "totalBytes",
      "totalBytes:invalid_type",
    ],
    [
      v4ConversationWorkflowRunNodeResultResultSchema,
      { status: "completed", truncated: false, totalBytes: 0 },
      "truncated",
      "truncated:invalid_type",
    ],
    [
      workflowRunWorkspaceNodeErrorSchema,
      { code: "E", message: "m" },
      "message",
      "message:invalid_type",
    ],
  ];
  for (const [schema, sample, key, expected] of cases) {
    assert.equal(schema.safeParse(sample).success, true, `${key} 的基准样本必须合法`);
    assert.deepEqual(failureReasons(schema.safeParse(without(sample, key))), [expected]);
  }
  // 时刻没有默认值：两栏的差就是这一步的耗时，绝不能一方缺席。
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(without(legacyNode(), "createdAt"))),
    ["createdAt:invalid_type"],
  );
});

test("清单摘要：resultBytes 必填非负，退出码可以是负数", () => {
  const summary = (overrides: Record<string, unknown> = {}) =>
    workflowRunWorkspaceNodeSummarySchema.safeParse({ resultBytes: 0, ...overrides });
  assert.equal(summary().success, true, "基准样本必须合法");
  assert.equal(
    summary({ resultCount: 0, exitCode: 0, stdoutBytes: 0, stderrBytes: 0 }).success,
    true,
  );
  assert.equal(summary({ exitCode: -1 }).success, true, "负数退出码是信号终止，不是非法值");
  assert.deepEqual(failureReasons(workflowRunWorkspaceNodeSummarySchema.safeParse({})), [
    "resultBytes:invalid_type",
  ]);
  assert.deepEqual(failureReasons(summary({ resultBytes: -1 })), ["resultBytes:too_small"]);
  assert.deepEqual(failureReasons(summary({ resultBytes: 1.5 })), ["resultBytes:invalid_type"]);
  assert.deepEqual(failureReasons(summary({ resultCount: -1 })), ["resultCount:too_small"]);
  assert.deepEqual(failureReasons(summary({ stdoutBytes: -1 })), ["stdoutBytes:too_small"]);
  assert.deepEqual(failureReasons(summary({ stderrBytes: -1 })), ["stderrBytes:too_small"]);
  assert.deepEqual(failureReasons(summary({ exitCode: 1.5 })), ["exitCode:invalid_type"]);
});

test("失败信息只出 code 与 message：code 非空 ≤64，message 可为空但 ≤2000", () => {
  const error = (overrides: Record<string, unknown> = {}) =>
    workflowRunWorkspaceNodeErrorSchema.safeParse({
      code: "E_TIMEOUT",
      message: "boom",
      ...overrides,
    });
  assert.equal(error().success, true, "基准样本必须合法");
  assert.equal(
    error({ code: "E".repeat(64), message: "" }).success,
    true,
    "空 message 合法：有些失败没有正文",
  );
  assert.equal(error({ message: "m".repeat(2000) }).success, true, "取上界 2000 合法");
  assert.deepEqual(failureReasons(error({ code: "" })), ["code:too_small"]);
  assert.deepEqual(failureReasons(error({ code: "E".repeat(65) })), ["code:too_big"]);
  assert.deepEqual(failureReasons(error({ message: "m".repeat(2001) })), ["message:too_big"]);
  assert.deepEqual(failureReasons(error({ message: undefined })), ["message:invalid_type"]);
});

test("inputTruncated 只认字面量 true：误传 false 会被拒而不是被当作未截断", () => {
  const withFlag = (inputTruncated: unknown) =>
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ inputTruncated }));
  assert.equal(withFlag(true).success, true);
  assert.deepEqual(failureReasons(withFlag(false)), ["inputTruncated:invalid_value"]);
  assert.deepEqual(failureReasons(withFlag(1)), ["inputTruncated:invalid_value"]);
  assert.deepEqual(failureReasons(withFlag("true")), ["inputTruncated:invalid_value"]);
});

test("正文 query 的 maxBytes：缺省合法、上界含等号、0 与小数被拒", () => {
  const params = { sessionId: "sess-1", runId: "run-1", siteId: "site-1", ordinal: 0 };
  const withMaxBytes = (maxBytes: unknown) =>
    v4ConversationWorkflowRunNodeResultParamsSchema.safeParse({ ...params, maxBytes });
  assert.equal(
    v4ConversationWorkflowRunNodeResultParamsSchema.safeParse(params).success,
    true,
    "maxBytes 是 optional：缺省与上限都是 resultMaxBytes",
  );
  assert.equal(withMaxBytes(1).success, true);
  assert.equal(withMaxBytes(WORKFLOW_WORKSPACE_LIMITS.resultMaxBytes).success, true, "取上界合法");
  assert.deepEqual(failureReasons(withMaxBytes(WORKFLOW_WORKSPACE_LIMITS.resultMaxBytes + 1)), [
    "maxBytes:too_big",
  ]);
  assert.deepEqual(failureReasons(withMaxBytes(0)), ["maxBytes:too_small"]);
  assert.deepEqual(failureReasons(withMaxBytes(-1)), ["maxBytes:too_small"]);
  assert.deepEqual(failureReasons(withMaxBytes(1.5)), ["maxBytes:invalid_type"]);
  assert.deepEqual(failureReasons(withMaxBytes("32768")), ["maxBytes:invalid_type"]);
});

test("siteId 在清单行与正文 query 上共用同一上界；会话与 run id 只要求非空", () => {
  const params = { sessionId: "sess-1", runId: "run-1", siteId: "site-1", ordinal: 0 };
  const withParams = (overrides: Record<string, unknown>) =>
    v4ConversationWorkflowRunNodeResultParamsSchema.safeParse({ ...params, ...overrides });
  assert.equal(withParams({}).success, true, "基准样本必须合法");
  assert.equal(withParams({ siteId: "x".repeat(64) }).success, true);
  assert.deepEqual(failureReasons(withParams({ siteId: "x".repeat(65) })), ["siteId:too_big"]);
  assert.deepEqual(failureReasons(withParams({ siteId: "" })), ["siteId:too_small"]);
  assert.deepEqual(failureReasons(withParams({ sessionId: "" })), ["sessionId:too_small"]);
  assert.deepEqual(failureReasons(withParams({ runId: "" })), ["runId:too_small"]);
  assert.equal(withParams({ sessionId: "x".repeat(5000) }).success, true, "会话 id 没有上界");
  assert.deepEqual(failureReasons(withParams({ ordinal: -1 })), ["ordinal:too_small"]);
  // 清单行上的 siteId 是同一个上界。
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ siteId: "x".repeat(64) })).success,
    true,
  );
  assert.deepEqual(
    failureReasons(
      workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ siteId: "x".repeat(65) })),
    ),
    ["siteId:too_big"],
  );
});

test("节点正文壳：totalBytes 必填非负，result 的形状随 op 变化但都不被再校验", () => {
  const withResult = (result: unknown, totalBytes = 3) =>
    v4ConversationWorkflowRunNodeResultResultSchema.safeParse({
      status: "completed",
      result,
      truncated: true,
      totalBytes,
    });
  // 保形有界化后的三种正文：字符串切尾、数组去尾、run 的两路输出各自切尾。
  assert.equal(withResult("git status 的输出").success, true);
  assert.equal(withResult(["a.ts", "b.ts"]).success, true);
  assert.equal(withResult({ stdout: "...", stderr: "", exitCode: 1 }).success, true);
  assert.equal(withResult(null).success, true, "正文可以是 null：JSON 的 null 不等于缺席");
  assert.equal(withResult(undefined).success, true, "result 是 optional：running 行就没有正文");
  // totalBytes 是「截断前的字节数」，可以远大于 maxBytes。
  assert.equal(withResult("x", 50 * 1024 * 1024).success, true);
  assert.equal(withResult("x", 0).success, true, "空正文的 totalBytes 是 0");
  assert.deepEqual(failureReasons(withResult("x", -1)), ["totalBytes:too_small"]);
  assert.deepEqual(failureReasons(withResult("x", 1.5)), ["totalBytes:invalid_type"]);
  // failed 行的失败信息与正文壳同层，可缺席。
  assert.equal(
    v4ConversationWorkflowRunNodeResultResultSchema.safeParse({
      status: "failed",
      error: { code: "E_NONZERO_EXIT", message: "exit 1" },
      truncated: false,
      totalBytes: 0,
    }).success,
    true,
  );
  assert.equal(
    v4ConversationWorkflowRunNodeResultResultSchema.safeParse({
      status: "failed",
      truncated: false,
      totalBytes: 0,
    }).success,
    true,
    "error 是 optional：不是所有失败都有结构化 code",
  );
});

test("两个枚举就是线上词汇表：顺序与取值都是闭集，加值是破坏性偏斜", () => {
  assert.deepEqual([...workflowRunWorkspaceNodeKindSchema.options], ["world-read", "world-run"]);
  assert.deepEqual(
    [...workflowRunWorkspaceNodeStatusSchema.options],
    ["running", "completed", "failed"],
  );
  for (const kind of workflowRunWorkspaceNodeKindSchema.options) {
    assert.equal(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ kind })).success, true);
  }
  for (const status of workflowRunWorkspaceNodeStatusSchema.options) {
    assert.equal(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ status })).success, true);
  }
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ kind: "world-write" }))),
    ["kind:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ kind: "WORLD-READ" }))),
    ["kind:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ status: "pending" }))),
    ["status:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ status: null }))),
    ["status:invalid_value"],
  );
  assert.deepEqual(
    failureReasons(workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ kind: null }))),
    ["kind:invalid_value"],
  );
});

test("schema 只做形状与范围：跨字段一致性不在闸门里", () => {
  // 「running / failed 行缺席正文」是端口实现的责任，不是这里的约束；
  // 两处都断言，免得读方以为解析通过就等于语义自洽。
  assert.equal(
    v4ConversationWorkflowRunNodeResultResultSchema.safeParse({
      status: "running",
      result: "半截输出",
      truncated: false,
      totalBytes: 9,
    }).success,
    true,
    "running 行带正文仍过闸",
  );
  assert.equal(
    v4ConversationWorkflowRunNodeResultResultSchema.safeParse({
      status: "completed",
      error: { code: "E_X", message: "与 completed 矛盾" },
      truncated: false,
      totalBytes: 0,
    }).success,
    true,
    "completed 行带失败信息仍过闸",
  );
  assert.equal(
    v4ConversationWorkflowRunWorkspaceResultSchema.safeParse({
      nodes: [legacyNode()],
      truncated: true,
    }).success,
    true,
    "只有一行却自称被截尾，schema 不管",
  );
  // inputTruncated 只说 args 是逐项字符串预览，不说 op 也没了：二者各自独立。
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ inputTruncated: true, args: ["x"] }))
      .success,
    true,
  );
  assert.equal(
    workflowRunWorkspaceNodeSchema.safeParse(legacyNode({ inputTruncated: true })).success,
    true,
    "没有 args 也允许标记已截断：schema 不查二者配套",
  );
});
