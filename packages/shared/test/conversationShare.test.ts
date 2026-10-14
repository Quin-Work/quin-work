import assert from "node:assert/strict";
import test from "node:test";

import { conversationRowSchema } from "../src/luan-protocol-v4/rows.js";
import {
  CONVERSATION_SHARE_SCHEMA_VERSION,
  conversationShareAccessModeSchema,
  conversationShareArtifactDescriptorSchema,
  conversationShareArtifactUploadDataSchema,
  conversationShareCapabilitiesDataSchema,
  conversationShareCapabilitiesWireSchema,
  conversationShareConfirmDataSchema,
  conversationShareConfirmRequestSchema,
  conversationShareContinuationDataSchema,
  conversationShareContinuationRequestSchema,
  conversationShareErrorEnvelopeSchema,
  conversationShareInboundArtifactDescriptorSchema,
  conversationShareIntegritySchema,
  conversationShareKnownErrorCodeSchema,
  conversationSharePreparationDataSchema,
  conversationSharePreparationRequestSchema,
  conversationSharePreviewArtifactSchema,
  conversationSharePreviewDataSchema,
  conversationShareRevokeDataSchema,
  conversationShareRevokeRequestSchema,
  conversationShareSha256Schema,
  createConversationShareSuccessEnvelopeSchema,
  decodeConversationShareRows,
  isConversationShareSchemaVersionSupported,
  localizeConversationShareUrl,
  narrowConversationShareCapabilities,
  parseConversationSharePathname,
} from "../src/conversation-share.js";

/**
 * 分享链接解析/改写、rows 逐行降级、以及各端 schema 的收放边界。
 *
 * 三条贯穿全文件的纪律，负例都靠同形状的正例当基准：
 * 1. **出站严格、入站宽容**：我们发出去的 payload 多一个字段就该当场炸（strict），
 *    服务端回来的多一个字段只能被忽略（非 strict），否则对方加字段会打死老客户端；
 * 2. **认不出的语义只丢一条，不打死整份分享**：wire 上 rows 是 unknown[]、capabilities 的
 *    取值是字符串，收窄与降级都发生在调用方，且必须把丢弃的东西回报出来；
 * 3. **rewrite 不碰 code 段**：分享码不允许被 decode/encode 往返改写。
 */

const SHA256 = "a".repeat(64);

// 合法 row 基准：出站投影必须完全合法，负例（投影里有本端认不出的行）都以它为前提。
const TURN_HEADER_ROW = {
  rowId: 1,
  turnId: "turn-1",
  createdAt: 1,
  createdAtSeq: 1,
  kind: "turnHeader",
  origin: "userInput",
  state: "completedSuccess",
  startedAt: 1,
};

const USER_INPUT_ROW = {
  rowId: 2,
  turnId: "turn-1",
  createdAt: 2,
  createdAtSeq: 2,
  kind: "userInput",
  text: "帮我总结这份季度报告",
  origin: "realUser",
};

const ARTIFACT_DESCRIPTOR = {
  artifact_id: "artifact-1",
  logical_artifact_key: "logical-1",
  producer_product_turn_id: "turn-1",
  artifact_version: 1,
  state: "current",
  ref: "luan-artifact://share/abc123",
  artifact_type: "md",
  display_name: "季度报告.md",
  extension: "md",
  mime_type: "text/markdown",
  size_bytes: 0,
  sha256: SHA256,
};

const CAPABILITIES_WIRE = {
  ttl_ms: 86_400_000,
  max_rows: 5_000,
  max_payload_bytes: 4_194_304,
  max_artifact_count: 0,
  max_artifact_bytes: 10_485_760,
  max_total_artifact_bytes: 52_428_800,
  schema_version: 1,
  // 服务端可能已经在提供本端还不认识的取值
  access_modes: ["private", "public_readonly", "public_importable", "sneaky_mode", "sneaky_mode"],
  allowed_artifacts: [
    { type: "md", extensions: ["md"], mime_types: ["text/markdown"] },
    { type: "video", extensions: ["mp4"], mime_types: ["video/mp4"] },
    { type: "video", extensions: ["mp4"], mime_types: ["video/mp4"] },
  ],
};

const PREVIEW_WIRE = {
  schema_version: 1,
  share: { title: "季度报告", access_mode: "public_readonly", created_at: 0, expires_at: 10 },
  rows: [{ kind: "brandNewKind" }, 42, null],
  artifacts: [],
  integrity: { projection_sha256: SHA256, artifact_set_sha256: SHA256 },
};

test("路径解析：裸 /share/<code> 判为英文站并原样返回 code", () => {
  assert.deepEqual(parseConversationSharePathname("/share/abc123"), {
    rawCode: "abc123",
    locale: "en-US",
  });
});

test("路径解析：/cn 前缀判为中文站，末尾斜杠可有可无", () => {
  assert.deepEqual(parseConversationSharePathname("/cn/share/abc123"), {
    rawCode: "abc123",
    locale: "zh-CN",
  });
  assert.deepEqual(parseConversationSharePathname("/cn/share/abc123/"), {
    rawCode: "abc123",
    locale: "zh-CN",
  });
  // 末尾斜杠只是可选的收尾，不带前缀时语言仍然按英文站判
  assert.deepEqual(parseConversationSharePathname("/share/abc123/"), {
    rawCode: "abc123",
    locale: "en-US",
  });
});

test("路径解析：不替调用方做百分号解码，转义序列与中文都原样返回", () => {
  assert.equal(parseConversationSharePathname("/share/ab%2Fcd")?.rawCode, "ab%2Fcd");
  assert.equal(parseConversationSharePathname("/share/中文")?.rawCode, "中文");
});

test("路径解析：只认这两种形状，其余一律 null", () => {
  // 基准：同形状的合法输入必须先能通过，下面的 null 才说明得了问题。
  assert.notEqual(parseConversationSharePathname("/share/abc123"), null);
  for (const pathname of [
    "/share/",
    "/cn/share/",
    "/share/a/b",
    "/cn/share/a/b",
    "/SHARE/abc123",
    "/cncn/share/abc123",
    "/other/share/abc123",
    "",
  ]) {
    assert.equal(parseConversationSharePathname(pathname), null, pathname);
  }
});

test("回链改写：英文站链接补 /cn 前缀，中文站链接去 /cn 前缀", () => {
  assert.equal(
    localizeConversationShareUrl("https://share.example/share/abc123", "zh-CN"),
    "https://share.example/cn/share/abc123",
  );
  assert.equal(
    localizeConversationShareUrl("https://share.example/cn/share/abc123", "en-US"),
    "https://share.example/share/abc123",
  );
  // 已经是目标语言时是空操作，不会叠出 /cn/cn
  assert.equal(
    localizeConversationShareUrl("https://share.example/cn/share/abc123", "zh-CN"),
    "https://share.example/cn/share/abc123",
  );
});

test("回链改写：只换语言前缀，code 段不做解码编码往返，查询串与锚点保留", () => {
  assert.equal(
    localizeConversationShareUrl("https://share.example/share/a%2Fb?from=mail#top", "zh-CN"),
    "https://share.example/cn/share/a%2Fb?from=mail#top",
  );
  assert.equal(
    localizeConversationShareUrl("https://share.example/share/%E4%B8%AD%E6%96%87", "zh-CN"),
    "https://share.example/cn/share/%E4%B8%AD%E6%96%87",
  );
});

test("回链改写：非分享形状与非法 URL 原样返回，不猜也不改错", () => {
  // 基准：同一批输入里合法的那条确实会被改写，说明下面的原样返回是形状判断的结果。
  assert.notEqual(
    localizeConversationShareUrl("https://share.example/share/abc123", "zh-CN"),
    "https://share.example/share/abc123",
  );
  for (const url of [
    "https://share.example/other/share/abc123",
    "https://share.example/share/",
    "https://share.example/docs",
    "/share/abc123",
    "not-a-url",
  ]) {
    assert.equal(localizeConversationShareUrl(url, "zh-CN"), url, url);
  }
});

test("回链改写：同语言幂等，来回改写回到原链接", () => {
  const source = "https://share.example/share/abc123";
  const localized = localizeConversationShareUrl(source, "zh-CN");
  assert.equal(localizeConversationShareUrl(localized, "zh-CN"), localized);
  assert.equal(localizeConversationShareUrl(localized, "en-US"), source);
});

test("版本：本端常量是 1，判定只设上界（版本 0 与负数也算支持）", () => {
  assert.equal(CONVERSATION_SHARE_SCHEMA_VERSION, 1);
  assert.equal(isConversationShareSchemaVersionSupported(CONVERSATION_SHARE_SCHEMA_VERSION), true);
  // 比本端更新必须拒，调用方据此提示「请升级 Luan」而不是通用契约错误
  assert.equal(
    isConversationShareSchemaVersionSupported(CONVERSATION_SHARE_SCHEMA_VERSION + 1),
    false,
  );
  assert.equal(isConversationShareSchemaVersionSupported(1.5), false);
  // 判定只比较上界；非正整数的把关由 conversationShareSchemaVersionSchema 负责
  assert.equal(isConversationShareSchemaVersionSupported(0), true);
  assert.equal(isConversationShareSchemaVersionSupported(-1), true);
});

test("rows 解码：合法行按原顺序解码，零跳过", () => {
  const result = decodeConversationShareRows([TURN_HEADER_ROW, USER_INPUT_ROW]);
  assert.equal(result.unsupportedCount, 0);
  assert.deepEqual(result.unsupportedKinds, []);
  assert.deepEqual(
    result.rows.map((row) => row.kind),
    ["turnHeader", "userInput"],
  );
});

test("rows 解码：空数组给出空结果而不是抛错", () => {
  assert.deepEqual(decodeConversationShareRows([]), {
    rows: [],
    unsupportedCount: 0,
    unsupportedKinds: [],
  });
});

test("rows 解码：认不出的行被跳过并计数，合法行照旧保留", () => {
  const result = decodeConversationShareRows([
    USER_INPUT_ROW,
    { kind: "brandNewKind", rowId: 9 },
    null,
    "plain-string",
  ]);
  assert.deepEqual(
    result.rows.map((row) => row.kind),
    ["userInput"],
  );
  assert.equal(result.unsupportedCount, 3);
  assert.deepEqual(result.unsupportedKinds, ["brandNewKind", "unknown"]);
});

test("rows 解码：已知 kind 但载荷不合法的行同样计入跳过（按行解析，不按 kind 认脸）", () => {
  const result = decodeConversationShareRows([
    USER_INPUT_ROW,
    { ...TURN_HEADER_ROW, state: "no-such-state" },
    { ...TURN_HEADER_ROW, rowId: "1" },
  ]);
  assert.deepEqual(
    result.rows.map((row) => row.kind),
    ["userInput"],
  );
  assert.equal(result.unsupportedCount, 2);
  assert.deepEqual(result.unsupportedKinds, ["turnHeader"]);
});

test("rows 解码：跳过原因按 kind 去重并 trim，缺 kind 的一律归为 unknown", () => {
  const result = decodeConversationShareRows([
    { kind: "newKind" },
    { kind: " newKind " },
    { kind: 42 },
    {},
    0,
  ]);
  assert.equal(result.unsupportedCount, 5);
  assert.deepEqual(result.unsupportedKinds, ["newKind", "unknown"]);
  assert.deepEqual(result.rows, []);
});

test("摘要校验：只收 64 位小写十六进制", () => {
  assert.equal(conversationShareSha256Schema.safeParse(SHA256).success, true);
  for (const bad of ["A".repeat(64), "a".repeat(63), "a".repeat(65), `${"a".repeat(63)}g`, ""]) {
    assert.equal(conversationShareSha256Schema.safeParse(bad).success, false, bad.length);
  }
});

test("访问模式枚举：三个已知取值通过，未知取值被拒", () => {
  for (const mode of ["private", "public_readonly", "public_importable"]) {
    assert.equal(conversationShareAccessModeSchema.safeParse(mode).success, true, mode);
  }
  assert.equal(conversationShareAccessModeSchema.safeParse("public").success, false);
  assert.equal(conversationShareAccessModeSchema.safeParse("public_link").success, false);
});

test("结果物描述符：出站 strict 拒多字段，入站允许服务端加字段", () => {
  assert.equal(
    conversationShareArtifactDescriptorSchema.safeParse(ARTIFACT_DESCRIPTOR).success,
    true,
  );
  const withServerField = { ...ARTIFACT_DESCRIPTOR, server_side_field: 1 };
  assert.equal(conversationShareArtifactDescriptorSchema.safeParse(withServerField).success, false);
  assert.equal(
    conversationShareInboundArtifactDescriptorSchema.safeParse(withServerField).success,
    true,
  );
});

test("结果物描述符：ref 只能是分享引用，版本号与尺寸有下界", () => {
  assert.equal(
    conversationShareArtifactDescriptorSchema.safeParse(ARTIFACT_DESCRIPTOR).success,
    true,
  );
  for (const [label, patch] of [
    ["本地文件路径冒充引用", { ref: "file:///C:/Users/me/report.md" }],
    ["非分享命名空间的引用", { ref: "luan-artifact://local/abc123" }],
    ["缺少 id 段的分享引用", { ref: "luan-artifact://share/" }],
    ["结果物版本号为 0", { artifact_version: 0 }],
    ["字节数为负", { size_bytes: -1 }],
    ["结果物类型超出枚举", { artifact_type: "video" }],
    ["展示名只有空白", { display_name: "   " }],
    ["state 不是 current", { state: "expired" }],
  ] as const) {
    assert.equal(
      conversationShareArtifactDescriptorSchema.safeParse({ ...ARTIFACT_DESCRIPTOR, ...patch })
        .success,
      false,
      label,
    );
  }
});

test("能力发现 wire：服务端新增访问模式或结果物类型不会打死整个响应", () => {
  const parsed = conversationShareCapabilitiesWireSchema.safeParse(CAPABILITIES_WIRE);
  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.data?.access_modes, CAPABILITIES_WIRE.access_modes);
  // 对照组：内部严格形状不接受同样的输入，说明上面通过是刻意的宽容而不是校验缺失
  assert.equal(conversationShareCapabilitiesDataSchema.safeParse(CAPABILITIES_WIRE).success, false);
});

test("能力发现 narrow：丢弃本端不认识的取值并按首次出现回报", () => {
  const wire = conversationShareCapabilitiesWireSchema.parse(CAPABILITIES_WIRE);
  const { capabilities, unsupportedArtifactTypes, unsupportedAccessModes } =
    narrowConversationShareCapabilities(wire);
  assert.deepEqual(unsupportedArtifactTypes, ["video"]);
  assert.deepEqual(unsupportedAccessModes, ["sneaky_mode"]);
  assert.deepEqual(capabilities.access_modes, ["private", "public_readonly", "public_importable"]);
  assert.deepEqual(
    capabilities.allowed_artifacts.map((entry) => entry.type),
    ["md"],
  );
  // narrow 结果必须自己满足内部严格形状，下游才能当已收窄数据用
  assert.equal(conversationShareCapabilitiesDataSchema.safeParse(capabilities).success, true);
  // 额度字段原样带过，narrow 不顺手改额度
  assert.equal(capabilities.ttl_ms, CAPABILITIES_WIRE.ttl_ms);
  assert.equal(capabilities.max_rows, CAPABILITIES_WIRE.max_rows);
  assert.equal(capabilities.max_artifact_count, CAPABILITIES_WIRE.max_artifact_count);
});

test("能力发现 narrow：认识的值一个不丢，未知类型过不了内部严格 schema", () => {
  const wire = conversationShareCapabilitiesWireSchema.parse({
    ...CAPABILITIES_WIRE,
    access_modes: ["private"],
    allowed_artifacts: [
      { type: "docx", extensions: ["docx"], mime_types: ["application/vnd.openxmlformats"] },
    ],
  });
  const { capabilities, unsupportedArtifactTypes, unsupportedAccessModes } =
    narrowConversationShareCapabilities(wire);
  assert.deepEqual(unsupportedArtifactTypes, []);
  assert.deepEqual(unsupportedAccessModes, []);
  assert.deepEqual(
    capabilities.allowed_artifacts.map((entry) => entry.type),
    ["docx"],
  );
  // 负例：被丢弃的未知类型塞回内部严格 schema 必须失败
  assert.equal(
    conversationShareCapabilitiesDataSchema.safeParse({
      ...capabilities,
      allowed_artifacts: [{ type: "video", extensions: ["mp4"], mime_types: ["video/mp4"] }],
    }).success,
    false,
  );
  assert.equal(
    conversationShareCapabilitiesDataSchema.safeParse({ ...capabilities, extra_field: 1 }).success,
    false,
  );
});

test("撤销：revoked 恒为 true，撤销请求出站 strict 且版本写死本端常量", () => {
  assert.equal(
    conversationShareRevokeDataSchema.safeParse({ share_code: "code-1", revoked: true }).success,
    true,
  );
  assert.equal(
    conversationShareRevokeDataSchema.safeParse({ share_code: "code-1", revoked: false }).success,
    false,
  );
  assert.equal(
    conversationShareRevokeDataSchema.safeParse({ share_code: "code-1" }).success,
    false,
  );

  const request = { share_code: "code-1", schema_version: CONVERSATION_SHARE_SCHEMA_VERSION };
  assert.equal(conversationShareRevokeRequestSchema.safeParse(request).success, true);
  for (const [label, patch] of [
    ["版本不是本端常量", { schema_version: 2 }],
    ["多带一个字段", { force: true }],
    ["分享码只有空白", { share_code: "   " }],
  ] as const) {
    assert.equal(
      conversationShareRevokeRequestSchema.safeParse({ ...request, ...patch }).success,
      false,
      label,
    );
  }
});

test("发布准备：preparing 不带 share，confirmed 必须带 share", () => {
  const base = { preparation_id: "prep-1", access_mode: "public_readonly", expires_at: 0 };
  const preparing = conversationSharePreparationDataSchema.safeParse({
    ...base,
    status: "preparing",
  });
  assert.equal(preparing.success, true);
  assert.equal(preparing.data !== undefined && "share" in preparing.data, false);

  const share = {
    share_code: "code-1",
    share_url: "https://share.example/share/code-1",
    access_mode: "public_readonly",
    expires_at: 0,
  };
  const confirmed = conversationSharePreparationDataSchema.safeParse({
    ...base,
    status: "confirmed",
    share,
  });
  assert.equal(confirmed.success, true);
  assert.equal(confirmed.data?.status, "confirmed");
  assert.equal(
    confirmed.data?.status === "confirmed" ? confirmed.data.share.share_code : null,
    "code-1",
  );

  assert.equal(
    conversationSharePreparationDataSchema.safeParse({ ...base, status: "confirmed" }).success,
    false,
  );
  assert.equal(
    conversationSharePreparationDataSchema.safeParse({ ...base, status: "no-such-status" }).success,
    false,
  );
});

test("发布准备请求：出站 strict，摘要与结果物计数有下界", () => {
  const request = {
    client_request_id: "req-1",
    title: "季度报告",
    schema_version: CONVERSATION_SHARE_SCHEMA_VERSION,
    access_mode: "public_readonly",
    payload_sha256: SHA256,
    artifact_count: 0,
  };
  assert.equal(conversationSharePreparationRequestSchema.safeParse(request).success, true);
  for (const [label, patch] of [
    ["摘要长度不足", { payload_sha256: "abc123" }],
    ["标题只有空白", { title: "   " }],
    ["结果物计数为负", { artifact_count: -1 }],
    ["访问模式不在枚举内", { access_mode: "public" }],
    ["多带一个字段", { extra: true }],
  ] as const) {
    assert.equal(
      conversationSharePreparationRequestSchema.safeParse({ ...request, ...patch }).success,
      false,
      label,
    );
  }
});

test("确认请求：合法投影通过，空投影与未确认披露都拒", () => {
  const request = {
    selected_product_turn_ids: ["turn-1"],
    projection: { rows: [TURN_HEADER_ROW] },
    integrity: { projection_sha256: SHA256, artifact_set_sha256: SHA256 },
    disclosure_confirmation: { version: 1, accepted_at: 0, acknowledged_no_secret_detection: true },
  };
  assert.equal(conversationRowSchema.safeParse(TURN_HEADER_ROW).success, true);
  assert.equal(conversationShareConfirmRequestSchema.safeParse(request).success, true);

  for (const [label, patch] of [
    ["投影一行都没有", { projection: { rows: [] } }],
    ["投影里有本端认不出的行", { projection: { rows: [{ kind: "brandNewKind" }] } }],
    ["没有选中任何轮次", { selected_product_turn_ids: [] }],
    ["选中轮次 id 只有空白", { selected_product_turn_ids: ["   "] }],
    [
      "未确认无密钥检测",
      {
        disclosure_confirmation: {
          version: 1,
          accepted_at: 0,
          acknowledged_no_secret_detection: false,
        },
      },
    ],
    [
      "披露版本不是 1",
      {
        disclosure_confirmation: {
          version: 2,
          accepted_at: 0,
          acknowledged_no_secret_detection: true,
        },
      },
    ],
    [
      "出站 integrity 多带 payload_sha256",
      {
        integrity: {
          projection_sha256: SHA256,
          artifact_set_sha256: SHA256,
          payload_sha256: SHA256,
        },
      },
    ],
    ["投影多带字段", { projection: { rows: [TURN_HEADER_ROW], extra: 1 } }],
    ["顶层多带字段", { payload_sha256: SHA256 }],
  ] as const) {
    assert.equal(
      conversationShareConfirmRequestSchema.safeParse({ ...request, ...patch }).success,
      false,
      label,
    );
  }
});

test("预览 wire：rows 是 unknown[]，一行认不出不影响整份响应解析", () => {
  const parsed = conversationSharePreviewDataSchema.safeParse(PREVIEW_WIRE);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data?.rows.length, 3);
  // 传输层刻意不过滤：逐行降级是 decodeConversationShareRows 的职责
  assert.equal(decodeConversationShareRows(parsed.data?.rows ?? []).unsupportedCount, 3);

  for (const [label, patch] of [
    ["版本号不是正整数", { schema_version: 0 }],
    ["rows 不是数组", { rows: "nope" }],
    ["integrity 缺一个摘要", { integrity: { projection_sha256: SHA256 } }],
    ["访问模式不在枚举内", { share: { ...PREVIEW_WIRE.share, access_mode: "sneaky_mode" } }],
  ] as const) {
    assert.equal(
      conversationSharePreviewDataSchema.safeParse({ ...PREVIEW_WIRE, ...patch }).success,
      false,
      label,
    );
  }
});

test("预览结果物：在入站描述符上补下载地址与过期时间，缺任一都拒", () => {
  const artifact = {
    ...ARTIFACT_DESCRIPTOR,
    url: "https://share.example/artifacts/artifact-1",
    url_expires_at: 0,
  };
  assert.equal(conversationSharePreviewArtifactSchema.safeParse(artifact).success, true);
  // 入站允许多字段（对照出站描述符的 strict）
  assert.equal(
    conversationSharePreviewArtifactSchema.safeParse({ ...artifact, extra: 1 }).success,
    true,
  );
  assert.equal(
    conversationSharePreviewArtifactSchema.safeParse({ ...ARTIFACT_DESCRIPTOR, url_expires_at: 0 })
      .success,
    false,
  );
  assert.equal(
    conversationSharePreviewArtifactSchema.safeParse({ ...artifact, url: "not-a-url" }).success,
    false,
  );
});

test("续传 wire：分享元数据必须带 share_id，访问模式收窄在本端已知枚举", () => {
  const continuation = {
    schema_version: 1,
    import_grant_id: "grant-1",
    import_grant_expires_at: 0,
    share: {
      share_id: "share-1",
      title: "季度报告",
      access_mode: "public_importable",
      created_at: 0,
      expires_at: 10,
    },
    rows: [{ kind: "brandNewKind" }],
    artifacts: [],
    integrity: { projection_sha256: SHA256, artifact_set_sha256: SHA256 },
  };
  assert.equal(conversationShareContinuationDataSchema.safeParse(continuation).success, true);
  for (const [label, patch] of [
    ["分享元数据缺 share_id", { share: { ...continuation.share, share_id: undefined } }],
    ["访问模式是未知取值", { share: { ...continuation.share, access_mode: "sneaky_mode" } }],
    ["导入授权 id 只有空白", { import_grant_id: "   " }],
  ] as const) {
    assert.equal(
      conversationShareContinuationDataSchema.safeParse({ ...continuation, ...patch }).success,
      false,
      label,
    );
  }
});

test("续传请求：出站 strict，版本写死本端常量", () => {
  const request = { schema_version: CONVERSATION_SHARE_SCHEMA_VERSION, client_request_id: "req-1" };
  assert.equal(conversationShareContinuationRequestSchema.safeParse(request).success, true);
  for (const [label, patch] of [
    ["版本不是本端常量", { schema_version: 2 }],
    ["请求 id 只有空白", { client_request_id: "   " }],
    ["多带一个字段", { extra: true }],
  ] as const) {
    assert.equal(
      conversationShareContinuationRequestSchema.safeParse({ ...request, ...patch }).success,
      false,
      label,
    );
  }
});

test("上传结果：status 恒为 uploaded，摘要按 64 位小写十六进制校验", () => {
  const upload = {
    artifact_id: "artifact-1",
    size_bytes: 0,
    sha256: SHA256,
    status: "uploaded",
    safety_status: "clean",
  };
  assert.equal(conversationShareArtifactUploadDataSchema.safeParse(upload).success, true);
  assert.equal(
    conversationShareArtifactUploadDataSchema.safeParse({ ...upload, status: "pending" }).success,
    false,
  );
  assert.equal(
    conversationShareArtifactUploadDataSchema.safeParse({ ...upload, sha256: "ABC" }).success,
    false,
  );
  assert.equal(
    conversationShareArtifactUploadDataSchema.safeParse({ ...upload, size_bytes: -1 }).success,
    false,
  );
});

test("确认数据：share_url 必须是可解析 URL，expires_at 不能为负", () => {
  const record = {
    share_code: "code-1",
    share_url: "https://share.example/share/code-1",
    access_mode: "public_importable",
    expires_at: 0,
  };
  assert.equal(conversationShareConfirmDataSchema.safeParse(record).success, true);
  // 相对路径不是 URL：本地回链不能冒充服务端分享地址
  assert.equal(
    conversationShareConfirmDataSchema.safeParse({ ...record, share_url: "/share/code-1" }).success,
    false,
  );
  assert.equal(
    conversationShareConfirmDataSchema.safeParse({ ...record, expires_at: -1 }).success,
    false,
  );
});

test("integrity：入站允许服务端多带摘要，但两个摘要仍然缺一不可", () => {
  const integrity = { projection_sha256: SHA256, artifact_set_sha256: SHA256 };
  assert.equal(conversationShareIntegritySchema.safeParse(integrity).success, true);
  assert.equal(
    conversationShareIntegritySchema.safeParse({ ...integrity, extra_summary: SHA256 }).success,
    true,
  );
  assert.equal(
    conversationShareIntegritySchema.safeParse({ projection_sha256: SHA256 }).success,
    false,
  );
  assert.equal(
    conversationShareIntegritySchema.safeParse({ ...integrity, projection_sha256: "short" })
      .success,
    false,
  );
});

test("错误信封：未知业务码照样能读到服务端 msg，只有已知码枚举是白名单", () => {
  assert.equal(
    conversationShareErrorEnvelopeSchema.safeParse({ code: 3216, msg: "撤销被拒" }).success,
    true,
  );
  const unknownCode = conversationShareErrorEnvelopeSchema.safeParse({
    code: 9999,
    msg: "服务端新错误",
  });
  assert.equal(unknownCode.success, true);
  assert.equal(unknownCode.data?.msg, "服务端新错误");
  // 对照组：同一个 9999 在已知码枚举里被拒——信封刻意不这么严
  assert.equal(conversationShareKnownErrorCodeSchema.safeParse(3216).success, true);
  assert.equal(conversationShareKnownErrorCodeSchema.safeParse(9999).success, false);
  // code 仍必须是整数，1.5 这种没法当业务码用
  assert.equal(
    conversationShareErrorEnvelopeSchema.safeParse({ code: 1.5, msg: "x" }).success,
    false,
  );
});

test("成功信封：code 必须为 0，msg 不再限定空串，data 仍走传入的 schema", () => {
  const envelope = createConversationShareSuccessEnvelopeSchema(conversationSharePreviewDataSchema);
  assert.equal(envelope.safeParse({ code: 0, msg: "ok", data: PREVIEW_WIRE }).success, true);
  assert.equal(envelope.safeParse({ code: 0, msg: "", data: PREVIEW_WIRE }).success, true);
  assert.equal(envelope.safeParse({ code: 1, msg: "ok", data: PREVIEW_WIRE }).success, false);
  assert.equal(
    envelope.safeParse({
      code: 0,
      msg: "ok",
      data: { ...PREVIEW_WIRE, integrity: { projection_sha256: SHA256 } },
    }).success,
    false,
  );
});
