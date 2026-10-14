import assert from "node:assert/strict";
import test from "node:test";
import type { ConversationShareFailureIssue } from "@quin/services";
import {
  formatConversationShareAllowedArtifacts,
  formatConversationShareArtifactType,
  getConversationShareErrorDetails,
  resolveConversationShareFallbackIssueCode,
  resolveConversationShareIssueMessageId,
  resolveConversationSharePublishErrorMessageId,
  resolveConversationShareWarningMessageId,
  sanitizeConversationShareWarnings,
} from "../src/lib/conversationShareError.js";

/**
 * 会话分享发布失败时，Renderer 侧只做三件事：把任意错误对象收敛成可渲染的 details 快照、
 * 把 code / reasonCode 映射成 i18n 文案 id、把制品信息格式化成人类可读标签。
 * 契约按这三层分组断言：
 * 1. `getConversationShareErrorDetails` —— name / kind 只取顶层，其余诊断字段顶层优先、
 *    回落到 details；字符串一律过脱敏（长度上限、拒绝路径与 URL），issue 白名单字段同样脱敏。
 * 2. 文案 id 映射 —— reasonCode 优先于 kind，warning 表只覆盖五种「已跳过」情形，其余沿用阻断文案。
 * 3. 格式化 —— 标签只有精确 en-US 走英文，未知类型回落大写原文。
 */

const FALLBACK_DETAILS = { name: "UnknownError", kind: "unknown" } as const;

function issue(
  partial: Partial<ConversationShareFailureIssue> = {},
): ConversationShareFailureIssue {
  return { code: "artifact_type_not_allowed", scope: "artifact", ...partial };
}

function looseIssue(value: Record<string, unknown>): ConversationShareFailureIssue {
  return value as unknown as ConversationShareFailureIssue;
}

test("主路径：details 里的诊断字段并入顶层，顶层同名非空值优先", () => {
  assert.deepEqual(
    getConversationShareErrorDetails({
      name: "SharePublishError",
      kind: "rate_limited",
      details: { reasonCode: "running_turn", status: 429, code: 7, requestId: "req-1" },
    }),
    {
      name: "SharePublishError",
      kind: "rate_limited",
      reasonCode: "running_turn",
      status: 429,
      code: 7,
      requestId: "req-1",
    },
  );

  assert.deepEqual(
    getConversationShareErrorDetails({
      name: "SharePublishError",
      kind: "network",
      status: 500,
      details: { status: 429, reasonCode: "streaming_row" },
    }),
    { name: "SharePublishError", kind: "network", reasonCode: "streaming_row", status: 500 },
  );
});

test("不变量：name 与 kind 只从顶层读取，缺失时回落 UnknownError 与 unknown", () => {
  assert.deepEqual(
    getConversationShareErrorDetails({ details: { name: "Nested", kind: "rate_limited" } }),
    FALLBACK_DETAILS,
  );
  assert.deepEqual(getConversationShareErrorDetails({ name: "SharePublishError" }), {
    name: "SharePublishError",
    kind: "unknown",
  });
  // 空字符串仍算字符串，因此会被原样透传，而不是回落缺省值。
  assert.deepEqual(getConversationShareErrorDetails({ kind: "" }), {
    name: "UnknownError",
    kind: "",
  });
});

test("负例：非对象错误一律归为 UnknownError，Error 实例保留真实 name", () => {
  assert.deepEqual(getConversationShareErrorDetails(new TypeError("boom")), {
    name: "TypeError",
    kind: "unknown",
  });
  assert.deepEqual(
    getConversationShareErrorDetails(
      Object.assign(new Error("boom"), { name: "SharePublishError", kind: "network" }),
    ),
    { name: "SharePublishError", kind: "network" },
  );
  for (const candidate of [null, undefined, 0, "boom", [1, 2], () => {}]) {
    assert.deepEqual(getConversationShareErrorDetails(candidate), FALLBACK_DETAILS);
  }
  assert.deepEqual(getConversationShareErrorDetails({ name: 42 }), FALLBACK_DETAILS);
});

test("边界：数值字段接受 0，status 为 null 时回落到 details，非数字一律丢弃", () => {
  assert.deepEqual(
    getConversationShareErrorDetails({ status: 0, code: 0, details: { status: 429 } }),
    { name: "UnknownError", kind: "unknown", status: 0, code: 0 },
  );
  assert.deepEqual(getConversationShareErrorDetails({ status: null, details: { status: 429 } }), {
    name: "UnknownError",
    kind: "unknown",
    status: 429,
  });
  for (const input of [{ status: "429" }, { code: null }, { details: null }, { details: [] }]) {
    assert.deepEqual(getConversationShareErrorDetails(input), FALLBACK_DETAILS);
  }
});

test("诊断白名单：只保留安全键，含路径的字符串与嵌套对象被丢弃", () => {
  assert.deepEqual(
    getConversationShareErrorDetails({
      diagnostics: {
        rowId: 3,
        phase: "uploading",
        expectedBytes: 10,
        artifactType: true,
        errno: "EPERM",
        secretPath: "/etc/passwd",
        field: "a\\b",
        nested: { a: 1 },
      },
    }).diagnostics,
    { rowId: 3, phase: "uploading", expectedBytes: 10, artifactType: true },
  );

  // 字典值不做长度裁剪，只按「字符串不能含路径或 URL」这一条过滤。
  assert.deepEqual(
    getConversationShareErrorDetails({ diagnostics: { rowId: "p".repeat(300) } }).diagnostics,
    {
      rowId: "p".repeat(300),
    },
  );
  assert.deepEqual(
    getConversationShareErrorDetails({ diagnostics: { rowId: "C:\\x" } }),
    FALLBACK_DETAILS,
  );
  assert.deepEqual(getConversationShareErrorDetails({ diagnostics: {} }), FALLBACK_DETAILS);
  assert.deepEqual(
    getConversationShareErrorDetails({ diagnostics: [{ rowKind: "user" }] }),
    FALLBACK_DETAILS,
  );
  assert.deepEqual(
    getConversationShareErrorDetails({ details: { diagnostics: { rowKind: "user" } } }).diagnostics,
    {
      rowKind: "user",
    },
  );
});

test("边界：requestId 只接受长度 1 到 128 的安全字符集", () => {
  assert.equal(
    getConversationShareErrorDetails({ requestId: "a.b_c:d-e1" }).requestId,
    "a.b_c:d-e1",
  );
  assert.equal(
    getConversationShareErrorDetails({ requestId: "a".repeat(128) }).requestId,
    "a".repeat(128),
  );
  assert.equal(
    getConversationShareErrorDetails({ requestId: "a".repeat(129) }).requestId,
    undefined,
  );
  assert.equal(getConversationShareErrorDetails({ requestId: "abc/def" }).requestId, undefined);
  assert.equal(getConversationShareErrorDetails({ requestId: "" }).requestId, undefined);
  assert.equal(getConversationShareErrorDetails({ requestId: 7 }).requestId, undefined);
});

test("主路径：合法 issue 的安全字段原样保留，并按条数给出 issueCount", () => {
  const sanitized = {
    code: "artifact_changed",
    scope: "artifact",
    rowId: 4,
    turnOrdinal: 2,
    productTurnId: "pt-1",
    artifactDisplayName: "slide.pptx",
    artifactType: "pptx",
    extension: ".pptx",
    mimeType: "application/pdf",
    actual: 11,
    limit: 10,
    retryAfterMs: 500,
    phase: "uploading",
    availability: "not_found",
  } as const;

  const details = getConversationShareErrorDetails({ issues: [sanitized] });
  assert.deepEqual(details.issues, [sanitized]);
  assert.equal(details.issueCount, 1);
  assert.equal(details.omittedIssueCount, undefined);
});

test("边界：issue 字符串字段上限 128，越界即丢弃", () => {
  const at128 = getConversationShareErrorDetails({
    issues: [
      {
        code: "artifact_type_not_allowed",
        scope: "artifact",
        artifactDisplayName: "d".repeat(128),
        artifactType: "t".repeat(128),
        extension: "e".repeat(128),
        productTurnId: "p".repeat(128),
      },
    ],
  }).issues;
  assert.deepEqual(at128, [
    {
      code: "artifact_type_not_allowed",
      scope: "artifact",
      artifactDisplayName: "d".repeat(128),
      artifactType: "t".repeat(128),
      extension: "e".repeat(128),
      productTurnId: "p".repeat(128),
    },
  ]);

  const at129 = getConversationShareErrorDetails({
    issues: [
      {
        code: "artifact_type_not_allowed",
        scope: "artifact",
        artifactDisplayName: "d".repeat(129),
        artifactType: "t".repeat(129),
        extension: "e".repeat(129),
        productTurnId: "p".repeat(129),
      },
    ],
  }).issues;
  assert.deepEqual(at129, [{ code: "artifact_type_not_allowed", scope: "artifact" }]);
});

test("负例：含路径或非法取值的字段被剥离，越界的允许项被过滤或整条丢弃", () => {
  const details = getConversationShareErrorDetails({
    issues: [
      {
        code: "artifact_type_not_allowed",
        scope: "artifact",
        artifactDisplayName: "C:\\Users\\me\\secret.pdf",
        artifactType: "/abs/type",
        extension: "../escape",
        mimeType: "not a mime",
        productTurnId: "",
        phase: "installing",
        availability: "maybe",
        allowedFormats: ["pdf", "bad/path", 7, "x".repeat(129), "ok"],
        allowedArtifacts: [
          { type: "html", extensions: [".html"], mimeTypes: [], displayName: "HTML" },
          { type: "a".repeat(65), extensions: [".x"], mimeTypes: ["a/b"] },
          { type: "zip", extensions: [".zip", "p/q"], mimeTypes: ["a/b"] },
          {
            type: "pdf",
            extensions: [".pdf"],
            mimeTypes: ["application/pdf"],
            displayName: "n".repeat(65),
          },
          null,
          "raw",
        ],
      },
    ],
  });

  // displayName 含路径时只剥离该字段，code / scope 等定位信息保留，避免整条诊断信息丢失。
  assert.deepEqual(details.issues, [
    {
      code: "artifact_type_not_allowed",
      scope: "artifact",
      allowedFormats: ["pdf", "ok"],
      allowedArtifacts: [
        { type: "zip", extensions: [".zip"], mimeTypes: ["a/b"] },
        { type: "pdf", extensions: [".pdf"], mimeTypes: ["application/pdf"] },
      ],
    },
  ]);
});

test("边界：phase 只接受四个发布阶段，availability 只接受五个取值", () => {
  const phases = ["collecting", "uploading", "checking", "complete"];
  for (const phase of phases) {
    assert.equal(
      getConversationShareErrorDetails({ issues: [issue({ phase: phase as never })] }).issues?.[0]
        ?.phase,
      phase,
    );
  }
  for (const phase of ["downloading", "installing", "committing", "bogus"]) {
    assert.equal(
      getConversationShareErrorDetails({ issues: [issue({ phase: phase as never })] }).issues?.[0]
        ?.phase,
      undefined,
    );
  }

  const availabilities = [
    "not_found",
    "permission_denied",
    "connection_unavailable",
    "changed",
    "unknown",
  ];
  for (const availability of availabilities) {
    assert.equal(
      getConversationShareErrorDetails({ issues: [issue({ availability: availability as never })] })
        .issues?.[0]?.availability,
      availability,
    );
  }
  assert.equal(
    getConversationShareErrorDetails({ issues: [issue({ availability: "maybe" as never })] })
      .issues?.[0]?.availability,
    undefined,
  );
});

test("负例：缺 code 或 scope 的条目、非对象条目一律丢弃且不计入条数", () => {
  const details = getConversationShareErrorDetails({
    issues: [
      { code: "artifact_changed", scope: "artifact" },
      { code: "artifact_changed" },
      { scope: "artifact" },
      "raw",
      7,
      null,
      [["nested"]],
    ],
    issueCount: 5,
  });
  assert.deepEqual(details.issues, [{ code: "artifact_changed", scope: "artifact" }]);
  assert.equal(details.issueCount, 5);
  assert.equal(details.omittedIssueCount, 4);

  // 校验只看类型不看内容：空字符串 scope 仍算合法条目。
  assert.deepEqual(
    getConversationShareErrorDetails({ issues: [{ code: "unknown", scope: "" }] }).issues,
    [{ code: "unknown", scope: "" }],
  );
  assert.deepEqual(getConversationShareErrorDetails({ issues: "nope" }), FALLBACK_DETAILS);
  assert.deepEqual(getConversationShareErrorDetails({ issues: [] }), FALLBACK_DETAILS);
});

test("边界：计数缺省派生出实际条数，omittedIssueCount 不会为负，显式 0 被省略", () => {
  assert.deepEqual(getConversationShareErrorDetails({ issueCount: 2 }), {
    name: "UnknownError",
    kind: "unknown",
    issueCount: 2,
    omittedIssueCount: 2,
  });

  const derived = getConversationShareErrorDetails({
    issues: [{ code: "artifact_changed", scope: "artifact" }],
    issueCount: 9,
  });
  assert.equal(derived.issues?.length, 1);
  assert.equal(derived.issueCount, 9);
  assert.equal(derived.omittedIssueCount, 8);

  // issueCount 原样透传（含负数），只有 omittedIssueCount 被夹到 0。
  assert.deepEqual(getConversationShareErrorDetails({ issueCount: -1 }), {
    name: "UnknownError",
    kind: "unknown",
    issueCount: -1,
  });
  assert.deepEqual(getConversationShareErrorDetails({ issueCount: 0 }), FALLBACK_DETAILS);
  assert.deepEqual(getConversationShareErrorDetails({ issueCount: 2, omittedIssueCount: 0 }), {
    name: "UnknownError",
    kind: "unknown",
    issueCount: 2,
  });
});

test("文案映射：issue 文案按 code 查表，无效对话类共用一条，未知 code 回落 unknown", () => {
  assert.equal(
    resolveConversationShareIssueMessageId(issue({ code: "payload_limit", scope: "transport" })),
    "conversationShare.issue.payloadSizeLimit",
  );
  assert.equal(
    resolveConversationShareIssueMessageId(
      issue({ code: "payload_size_limit", scope: "transport" }),
    ),
    "conversationShare.issue.payloadSizeLimit",
  );
  assert.equal(
    resolveConversationShareIssueMessageId(issue({ code: "artifact_protocol_not_ready" })),
    "conversationShare.issue.invalidConversation",
  );
  assert.equal(
    resolveConversationShareIssueMessageId(
      issue({ code: "invalid_conversation", scope: "conversation" }),
    ),
    "conversationShare.issue.invalidConversation",
  );
  assert.equal(
    resolveConversationShareIssueMessageId(looseIssue({ code: "no_such_code", scope: "turn" })),
    "conversationShare.issue.unknown",
  );
});

test("文案映射：warning 只覆盖五种降级情形，其余沿用阻断文案", () => {
  const warningMessageIds: Record<string, string> = {
    artifact_type_not_allowed: "conversationShare.warning.artifactTypeSkipped",
    artifact_changed: "conversationShare.warning.artifactChangedSkipped",
    artifact_read_failed: "conversationShare.warning.artifactSkipped",
    input_attachment: "conversationShare.warning.inputAttachmentSkipped",
    input_attachment_unavailable: "conversationShare.warning.inputAttachmentUnavailable",
  };
  for (const [code, expected] of Object.entries(warningMessageIds)) {
    assert.equal(
      resolveConversationShareWarningMessageId(looseIssue({ code, scope: "artifact" })),
      expected,
    );
  }

  const blocking = issue({ code: "running_turn", scope: "turn" });
  assert.equal(
    resolveConversationShareWarningMessageId(blocking),
    resolveConversationShareIssueMessageId(blocking),
  );
  assert.equal(
    resolveConversationShareWarningMessageId(looseIssue({ code: "no_such_code", scope: "turn" })),
    "conversationShare.issue.unknown",
  );
});

test("文案映射：发布失败文案以 reasonCode 优先，其次 kind，最后通用兜底", () => {
  assert.equal(
    resolveConversationSharePublishErrorMessageId({ kind: "network", reasonCode: "payload_limit" }),
    "conversationShare.error.payloadLimit",
  );
  assert.equal(
    resolveConversationSharePublishErrorMessageId({
      kind: "network",
      details: { reasonCode: "streaming_row" },
    }),
    "conversationShare.error.streamingRow",
  );
  assert.equal(
    resolveConversationSharePublishErrorMessageId({ kind: "rate_limited" }),
    "conversationShare.error.rateLimited",
  );
  assert.equal(
    resolveConversationSharePublishErrorMessageId({ kind: "unsafe_structure" }),
    "conversationShare.error.invalidConversation",
  );
  assert.equal(
    resolveConversationSharePublishErrorMessageId({ kind: "upload_incomplete" }),
    "conversationShare.error.uploadFailed",
  );

  // 未知 reasonCode 不影响已知 kind 的命中；两者都没命中才用通用文案。
  assert.equal(
    resolveConversationSharePublishErrorMessageId({
      kind: "network",
      reasonCode: "no_such_reason",
    }),
    "conversationShare.error.network",
  );
  for (const input of [
    {},
    { kind: "whatever" },
    null,
    "boom",
    { diagnostics: { rowKind: "user" } },
  ]) {
    assert.equal(
      resolveConversationSharePublishErrorMessageId(input),
      "conversationShare.publishFailed",
    );
  }
});

test("兜底 code：reasonCode 命中 issue 表时优先，否则按 kind 映射，都未命中回落 unknown", () => {
  assert.equal(
    resolveConversationShareFallbackIssueCode({
      name: "E",
      kind: "network",
      reasonCode: "artifact_size_limit",
    }),
    "artifact_size_limit",
  );
  assert.equal(
    resolveConversationShareFallbackIssueCode({
      name: "E",
      kind: "invalid_conversation",
      reasonCode: "running_turn",
    }),
    "running_turn",
  );
  assert.equal(
    resolveConversationShareFallbackIssueCode({ name: "E", kind: "invalid_conversation" }),
    "invalid_conversation",
  );
  assert.equal(
    resolveConversationShareFallbackIssueCode({ name: "E", kind: "artifact_not_allowed" }),
    "artifact_type_not_allowed",
  );
  assert.equal(
    resolveConversationShareFallbackIssueCode({ name: "E", kind: "limit_exceeded" }),
    "payload_limit",
  );
  assert.equal(
    resolveConversationShareFallbackIssueCode({ name: "E", kind: "upload_incomplete" }),
    "upload_incomplete",
  );

  assert.equal(
    resolveConversationShareFallbackIssueCode({ name: "E", kind: "network" }),
    "unknown",
  );
  assert.equal(
    resolveConversationShareFallbackIssueCode({
      name: "E",
      kind: "network",
      reasonCode: "no_such_reason",
    }),
    "unknown",
  );
  // 原型链上的键不算命中。
  assert.equal(
    resolveConversationShareFallbackIssueCode({
      name: "E",
      kind: "network",
      reasonCode: "constructor",
    }),
    "unknown",
  );

  // 典型调用链：错误对象先收敛成 details，再据此取兜底 code。
  assert.equal(
    resolveConversationShareFallbackIssueCode(
      getConversationShareErrorDetails({
        name: "E",
        kind: "network",
        details: { reasonCode: "artifact_size_limit" },
      }),
    ),
    "artifact_size_limit",
  );
});

test("格式化：制品类型按语言取标签，扩展名去点、未知类型给大写原文", () => {
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "pptx" }), "zh-CN"),
    "PPT",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "pptx" }), "en-US"),
    "PowerPoint",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "PPTX" }), "zh-CN"),
    "PPT",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ extension: ".docx" }), "zh-CN"),
    "Word 文档",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: ".PDF" }), "zh-CN"),
    "PDF",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "image" }), "en-US"),
    "image",
  );

  // 只有精确的 en-US 走英文标签，其余 locale 一律用中文标签。
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "docx" }), "en-GB"),
    "Word 文档",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "docx" }), "en-us"),
    "Word 文档",
  );

  // 未收录的类型返回大写原文（不去点），并按 artifactType / extension / mimeType 顺序取第一个非空值。
  assert.equal(
    formatConversationShareArtifactType(issue({ extension: ".tar.gz" }), "zh-CN"),
    ".TAR.GZ",
  );
  assert.equal(
    formatConversationShareArtifactType(issue({ mimeType: "text/markdown" }), "zh-CN"),
    "TEXT/MARKDOWN",
  );
  assert.equal(
    formatConversationShareArtifactType(
      issue({ artifactType: "pdf", extension: ".pptx", mimeType: "image/png" }),
      "zh-CN",
    ),
    "PDF",
  );
});

test("边界：三个制品字段都为空时给缺省文案，空字符串不算有效取值", () => {
  assert.equal(formatConversationShareArtifactType(issue(), "zh-CN"), "文件");
  assert.equal(
    formatConversationShareArtifactType(issue({ artifactType: "", extension: "xlsx" }), "zh-CN"),
    "Excel 表格",
  );
  assert.equal(
    formatConversationShareArtifactType(
      issue({ artifactType: null as never, extension: undefined }),
      "zh-CN",
    ),
    "文件",
  );
});

test("主路径：允许制品按 displayName 或类型取标签，去重后用顿号或逗号连接", () => {
  const details = getConversationShareErrorDetails({
    issues: [
      {
        code: "artifact_type_not_allowed",
        scope: "artifact",
        allowedArtifacts: [
          {
            type: "pptx",
            extensions: [".pptx"],
            mimeTypes: ["application/vnd.ms-powerpoint"],
            displayName: "幻灯片",
          },
          { type: "pdf", extensions: [".pdf", ".PDF"], mimeTypes: ["application/pdf"] },
          { type: "pdf", extensions: [".pdf"], mimeTypes: ["application/pdf"], displayName: "PDF" },
        ],
      },
    ],
  });
  const [sanitized] = details.issues ?? [];
  assert.ok(sanitized);
  assert.deepEqual(sanitized.allowedArtifacts, [
    {
      type: "pptx",
      extensions: [".pptx"],
      mimeTypes: ["application/vnd.ms-powerpoint"],
      displayName: "幻灯片",
    },
    { type: "pdf", extensions: [".pdf", ".PDF"], mimeTypes: ["application/pdf"] },
    { type: "pdf", extensions: [".pdf"], mimeTypes: ["application/pdf"], displayName: "PDF" },
  ]);

  // displayName 与 type 映射到同一标签时只输出一次。
  assert.equal(formatConversationShareAllowedArtifacts(sanitized, "zh-CN"), "幻灯片、PDF");
  assert.equal(formatConversationShareAllowedArtifacts(sanitized, "en-US"), "幻灯片, PDF");
});

test("格式化：允许制品优先于允许格式，允许格式按原文拼接，两者都缺才兜底", () => {
  assert.equal(
    formatConversationShareAllowedArtifacts(issue({ allowedFormats: ["pdf", "pptx"] }), "zh-CN"),
    "pdf、pptx",
  );
  assert.equal(
    formatConversationShareAllowedArtifacts(issue({ allowedFormats: ["PDF", "docx"] }), "en-US"),
    "PDF, docx",
  );
  assert.equal(
    formatConversationShareAllowedArtifacts(
      issue({
        allowedArtifacts: [{ type: "pdf", extensions: [".pdf"], mimeTypes: ["application/pdf"] }],
        allowedFormats: ["pptx"],
      }),
      "zh-CN",
    ),
    "PDF",
  );
  assert.equal(
    formatConversationShareAllowedArtifacts(
      issue({ allowedArtifacts: [], allowedFormats: [] }),
      "zh-CN",
    ),
    "暂时无法获取",
  );
  assert.equal(formatConversationShareAllowedArtifacts(issue(), "zh-CN"), "暂时无法获取");
  assert.equal(
    formatConversationShareAllowedArtifacts(issue({ allowedFormats: [] }), "en-US"),
    "temporarily unavailable",
  );
});

test("守卫：合法 warning 条目能通过，非降级类 code 被过滤", () => {
  const baseline = sanitizeConversationShareWarnings([
    { code: "artifact_changed", scope: "artifact" },
  ]);
  assert.deepEqual(baseline, [{ code: "artifact_changed", scope: "artifact" }]);

  assert.deepEqual(
    sanitizeConversationShareWarnings([
      { code: "artifact_changed", scope: "artifact" },
      { code: "input_attachment", scope: "transport", availability: "permission_denied" },
      { code: "inline_tool_image", scope: "transport" },
      { code: "unsupported_timeline", scope: "conversation" },
    ]),
    [
      { code: "artifact_changed", scope: "artifact" },
      { code: "input_attachment", scope: "transport", availability: "permission_denied" },
    ],
  );
});

test("负例：非数组输入返回空列表，含路径的 displayName 被剥离但条目保留", () => {
  for (const candidate of [
    null,
    undefined,
    "nope",
    { 0: { code: "artifact_changed", scope: "artifact" } },
  ]) {
    assert.deepEqual(sanitizeConversationShareWarnings(candidate), []);
  }

  const sanitized = sanitizeConversationShareWarnings([
    {
      code: "artifact_read_failed",
      scope: "artifact",
      artifactDisplayName: "C:\\Users\\me\\secret.pdf",
      artifactType: "pdf",
    },
  ]);
  assert.deepEqual(sanitized, [
    { code: "artifact_read_failed", scope: "artifact", artifactType: "pdf" },
  ]);

  const [warning] = sanitized;
  assert.ok(warning);
  assert.equal(
    resolveConversationShareWarningMessageId(warning),
    "conversationShare.warning.artifactSkipped",
  );
});
