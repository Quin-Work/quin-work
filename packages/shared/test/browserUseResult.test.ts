import assert from "node:assert/strict";
import test from "node:test";
import {
  browserCommandResultSchema,
  browserDialogSchema,
  browserRecordingArtifactSchema,
  browserRecordingJobSchema,
  browserResponseMetaSchema,
  browserTabSummarySchema,
  browserUserTabInfoSchema,
} from "../src/browser-use/result.js";

/**
 * browser 命令统一结果（`packages/shared/src/browser-use/result.ts`）的可观察契约。
 *
 * 这个 schema 是 agent BrowserControlPort、协议 result 与 main executor 三处共用的唯一
 * 收口，所以断言只盯「什么形状能过、什么形状必须被拒」，不盯字段拼写：
 * 1. **载荷并存**：state / snapshot / image / tabs / userTabs / tab / value / element /
 *    dialog / recording / error / meta 各自可选，合法载荷互不干扰，解析后字段原样保留；
 * 2. **strict 穿透嵌套**：顶层与每层嵌套的未知字段都必须报错——静默丢弃会让调用方
 *    以为自己传的参数生效了；
 * 3. **闭集是白名单**：errorCode、sideEffect、dialog.type、recording.status/phase、
 *    backendType、lifecycle 只认枚举值；
 * 4. **数字边界**：viewport 正整数、progress 落在 [0,1]、fps 必须为正、elapsedMs 非负。
 */

const MINIMAL_RESULT = { ok: true, elapsedMs: 12 };

const PAGE_STATE = {
  url: "https://example.test/",
  title: "Example",
  canGoBack: false,
  canGoForward: false,
};

const TAB_SUMMARY = {
  tabId: "tab-1",
  url: "https://example.test/",
  title: "Example",
  viewport: { width: 1280, height: 800 },
};

const RESPONSE_META = {
  browserUse: true,
  backendType: "iab",
  browserId: "browser-1",
  browserGeneration: 3,
  openTabIds: ["tab-1"],
};

const RECORDING_ARTIFACT = {
  path: "recordings/a.webm",
  mimeType: "video/webm",
  width: 1280,
  height: 800,
  fps: 12.5,
  durationMs: 1_500,
  frameCount: 30,
};

interface LooseIssue {
  code: string;
  path: readonly PropertyKey[];
}

interface LooseSchema {
  safeParse(input: unknown): { success: boolean; error?: { issues: readonly LooseIssue[] } };
}

function issueList(outcome: { error?: { issues: readonly LooseIssue[] } }): string {
  return JSON.stringify(
    (outcome.error?.issues ?? []).map(
      (issue) => `${issue.code}@${issue.path.join(".") || "<root>"}`,
    ),
  );
}

/** 合法样本必须先通过；返回解析后的数据以便断言字段没有被改写。 */
function parseOk(schema: LooseSchema, input: unknown): unknown {
  const outcome = schema.safeParse(input);
  assert(outcome.success, `期待校验通过，实际报错：${issueList(outcome)}`);
  return (outcome as { data: unknown }).data;
}

function parseRejected(schema: LooseSchema, input: unknown): string[] {
  const outcome = schema.safeParse(input);
  assert.equal(outcome.success, false, `期待校验失败，实际通过：${JSON.stringify(input)}`);
  return (outcome.error?.issues ?? []).map(
    (issue) => `${issue.code}@${issue.path.join(".") || "<root>"}`,
  );
}

/** 断言被拒，且拒绝原因正好是预期的字段与错误码，避免因为别的原因假通过。 */
function expectIssue(schema: LooseSchema, input: unknown, expected: string): void {
  assert.deepEqual(parseRejected(schema, input), [expected]);
}

function withExtraKey<T extends Record<string, unknown>>(base: T): T & { extraField: number } {
  return { ...base, extraField: 1 };
}

test("基准样本合法：最小成功结果解析后原样保留", () => {
  assert.deepEqual(parseOk(browserCommandResultSchema, MINIMAL_RESULT), MINIMAL_RESULT);
});

test("主路径：getState 结果携带 state 与单个 tab 摘要时两者都保留", () => {
  const input = {
    ok: true,
    state: PAGE_STATE,
    tab: { ...TAB_SUMMARY, active: true, lifecycle: "deliverable" },
    elapsedMs: 8,
  };

  assert.deepEqual(parseOk(browserCommandResultSchema, input), input);
});

test("主路径：截图结果携带 image、meta 与 elapsedMs 时逐字段保留", () => {
  const input = {
    ok: true,
    image: { base64: "iVBORw0KGgo=", mimeType: "image/png" },
    meta: {
      ...RESPONSE_META,
      tabId: "tab-1",
      currentUrl: "https://example.test/",
      lifecycle: "active",
    },
    elapsedMs: 42.5,
  };

  assert.deepEqual(parseOk(browserCommandResultSchema, input), input);
});

test("主路径：list 结果同批返回 tabs 与 userTabs，userTabs 只强制 id", () => {
  const input = {
    ok: true,
    tabs: [TAB_SUMMARY, { ...TAB_SUMMARY, tabId: "tab-2", active: false }],
    userTabs: [
      { id: "user-tab-1" },
      {
        id: "user-tab-2",
        lastOpened: "2026-09-22T10:00:00.000Z",
        tabGroup: "group-1",
        title: "User Tab",
        url: "https://user.example.test/",
      },
    ],
    elapsedMs: 5,
  };

  assert.deepEqual(parseOk(browserCommandResultSchema, input), input);
});

test("主路径：evaluate 的 value 承载任意 JSON 值", () => {
  const payloads = [
    { rows: [1, 2, 3], nested: { ok: true } },
    [1, "two", null],
    null,
    "plain text",
    7,
  ];

  for (const value of payloads) {
    const input = { ...MINIMAL_RESULT, value };
    assert.deepEqual(parseOk(browserCommandResultSchema, input), input);
  }
});

test("失败路径：结构化 error 携带闭集 code 与 sideEffect", () => {
  const errors = [
    { code: "timeout", message: "页面加载超时" },
    { code: "ref_not_found", message: "ref 已失效", sideEffect: "none" },
    { code: "execution_error", message: "执行失败", sideEffect: "uncertain" },
  ];

  for (const error of errors) {
    const input = { ok: false, error, elapsedMs: 3 };
    assert.deepEqual(parseOk(browserCommandResultSchema, input), input);
  }

  expectIssue(
    browserCommandResultSchema,
    { ok: false, elapsedMs: 3, error: { code: "not_a_code", message: "x" } },
    "invalid_value@error.code",
  );
  expectIssue(
    browserCommandResultSchema,
    { ok: false, elapsedMs: 3, error: { code: "timeout", message: "x", sideEffect: "maybe" } },
    "invalid_value@error.sideEffect",
  );
});

test("边界：elapsedMs 必填且非负，但允许小数毫秒", () => {
  assert.deepEqual(parseOk(browserCommandResultSchema, { ok: true, elapsedMs: 0 }), {
    ok: true,
    elapsedMs: 0,
  });
  assert.deepEqual(parseOk(browserCommandResultSchema, { ok: true, elapsedMs: 12.75 }), {
    ok: true,
    elapsedMs: 12.75,
  });

  expectIssue(browserCommandResultSchema, { ok: true }, "invalid_type@elapsedMs");
  expectIssue(browserCommandResultSchema, { ok: true, elapsedMs: -0.5 }, "too_small@elapsedMs");
});

test("边界：dialog 用 null 表达无弹窗，未知弹窗类型被拒", () => {
  assert.deepEqual(parseOk(browserCommandResultSchema, { ...MINIMAL_RESULT, dialog: null }), {
    ...MINIMAL_RESULT,
    dialog: null,
  });

  const promptDialog = { type: "prompt", message: "请输入名称", defaultPrompt: "" };
  assert.deepEqual(parseOk(browserDialogSchema, promptDialog), promptDialog);
  assert.deepEqual(
    parseOk(browserCommandResultSchema, { ...MINIMAL_RESULT, dialog: promptDialog }),
    {
      ...MINIMAL_RESULT,
      dialog: promptDialog,
    },
  );

  expectIssue(browserDialogSchema, { type: "modal", message: "x" }, "invalid_value@type");
});

test("边界：tab 摘要必须带真实 viewport，lifecycle 不接受 meta 专属的 closed", () => {
  assert.deepEqual(parseOk(browserTabSummarySchema, TAB_SUMMARY), TAB_SUMMARY);

  expectIssue(
    browserTabSummarySchema,
    { tabId: "tab-1", url: "https://example.test/", title: "Example" },
    "invalid_type@viewport",
  );
  expectIssue(
    browserTabSummarySchema,
    { ...TAB_SUMMARY, lifecycle: "closed" },
    "invalid_value@lifecycle",
  );
  expectIssue(
    browserTabSummarySchema,
    { ...TAB_SUMMARY, viewport: { width: 0, height: 800 } },
    "too_small@viewport.width",
  );
});

test("边界：meta 的 browserUse 是字面量 true，lifecycle 额外允许 closed", () => {
  const closedMeta = { ...RESPONSE_META, tabId: "tab-1", lifecycle: "closed" };
  assert.deepEqual(parseOk(browserResponseMetaSchema, closedMeta), closedMeta);

  expectIssue(
    browserResponseMetaSchema,
    { ...RESPONSE_META, browserUse: false },
    "invalid_value@browserUse",
  );
  expectIssue(
    browserResponseMetaSchema,
    { ...RESPONSE_META, backendType: "webkit" },
    "invalid_value@backendType",
  );
  expectIssue(
    browserResponseMetaSchema,
    { ...RESPONSE_META, browserGeneration: -1 },
    "too_small@browserGeneration",
  );
});

test("边界：recording 进度落在区间内，artifact 只在完成态出现且 fps 必须为正", () => {
  const running = {
    id: "job-1",
    status: "running",
    phase: "capturing",
    progress: 0,
    startedAt: 1_000,
    updatedAt: 1_200,
  };
  assert.deepEqual(parseOk(browserRecordingJobSchema, running), running);

  const completed = {
    id: "job-1",
    status: "completed",
    phase: "completed",
    progress: 1,
    startedAt: 1_000,
    updatedAt: 2_500,
    artifact: RECORDING_ARTIFACT,
  };
  assert.deepEqual(parseOk(browserRecordingJobSchema, completed), completed);
  assert.deepEqual(
    parseOk(browserCommandResultSchema, { ...MINIMAL_RESULT, recording: completed }),
    {
      ...MINIMAL_RESULT,
      recording: completed,
    },
  );

  expectIssue(browserRecordingJobSchema, { ...running, progress: 1.5 }, "too_big@progress");
  expectIssue(browserRecordingJobSchema, { ...running, status: "paused" }, "invalid_value@status");
  expectIssue(browserRecordingArtifactSchema, { ...RECORDING_ARTIFACT, fps: 0 }, "too_small@fps");
});

test("边界：snapshot 必须显式携带 elements 与 truncated，空数组也算合法快照", () => {
  const snapshot = {
    url: "https://example.test/",
    title: "Example",
    elements: [],
    truncated: false,
  };
  assert.deepEqual(parseOk(browserCommandResultSchema, { ...MINIMAL_RESULT, snapshot }), {
    ...MINIMAL_RESULT,
    snapshot,
  });

  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, snapshot: { url: "u", title: "t", truncated: false } },
    "invalid_type@snapshot.elements",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, snapshot: { ...snapshot, domTruncated: "yes" } },
    "invalid_type@snapshot.domTruncated",
  );
});

test("边界：element 复用快照元素结构，缺少 rect 的半成品被拒", () => {
  const element = {
    ref: "e1",
    tag: "button",
    name: "提交",
    selector: "button[type=submit]",
    xpath: "/html/body/form/button",
    rect: { x: 10, y: 20, width: 100, height: 32 },
    inViewport: true,
  };
  assert.deepEqual(parseOk(browserCommandResultSchema, { ...MINIMAL_RESULT, element }), {
    ...MINIMAL_RESULT,
    element,
  });

  expectIssue(
    browserCommandResultSchema,
    {
      ...MINIMAL_RESULT,
      element: { ref: "e1", tag: "button", selector: "b", xpath: "/b", inViewport: true },
    },
    "invalid_type@element.rect",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, element: { ...element, ref: "" } },
    "too_small@element.ref",
  );
});

test("边界：userTabs 条目 id 必须非空，其余字段可省略", () => {
  assert.deepEqual(parseOk(browserUserTabInfoSchema, { id: "user-tab-1" }), { id: "user-tab-1" });

  expectIssue(browserUserTabInfoSchema, { id: "" }, "too_small@id");
  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, userTabs: [{ id: "" }] },
    "too_small@userTabs.0.id",
  );
});

test("边界：error.message 允许空串，但字段本身必填", () => {
  const emptyMessage = { ok: false, elapsedMs: 1, error: { code: "cancelled", message: "" } };
  assert.deepEqual(parseOk(browserCommandResultSchema, emptyMessage), emptyMessage);

  expectIssue(
    browserCommandResultSchema,
    { ok: false, elapsedMs: 1, error: { code: "cancelled" } },
    "invalid_type@error.message",
  );
});

test("边界：ok 与 error 无交叉校验，矛盾组合仍按形状通过", () => {
  assert.deepEqual(parseOk(browserCommandResultSchema, { ok: false, elapsedMs: 1 }), {
    ok: false,
    elapsedMs: 1,
  });

  const contradictory = { ok: true, error: { code: "timeout", message: "x" }, elapsedMs: 1 };
  assert.deepEqual(parseOk(browserCommandResultSchema, contradictory), contradictory);
});

test("负例：顶层未知字段被拒，strict 不静默丢弃", () => {
  assert.deepEqual(parseOk(browserCommandResultSchema, MINIMAL_RESULT), MINIMAL_RESULT);

  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, tabId: "tab-1" },
    "unrecognized_keys@<root>",
  );
  expectIssue(browserCommandResultSchema, withExtraKey(MINIMAL_RESULT), "unrecognized_keys@<root>");
});

test("负例：嵌套未知字段在 state、image、tabs、snapshot 各层被拒", () => {
  const image = { base64: "iVBORw0KGgo=", mimeType: "image/png" };
  const snapshot = {
    url: "https://example.test/",
    title: "Example",
    elements: [],
    truncated: false,
  };
  const legal = {
    ...MINIMAL_RESULT,
    state: PAGE_STATE,
    image,
    tabs: [TAB_SUMMARY],
    snapshot,
    meta: RESPONSE_META,
  };
  assert.deepEqual(parseOk(browserCommandResultSchema, legal), legal);

  expectIssue(
    browserCommandResultSchema,
    { ...legal, state: withExtraKey(PAGE_STATE) },
    "unrecognized_keys@state",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...legal, image: withExtraKey(image) },
    "unrecognized_keys@image",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...legal, tabs: [withExtraKey(TAB_SUMMARY)] },
    "unrecognized_keys@tabs.0",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...legal, snapshot: withExtraKey(snapshot) },
    "unrecognized_keys@snapshot",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...legal, meta: withExtraKey(RESPONSE_META) },
    "unrecognized_keys@meta",
  );
  expectIssue(
    browserCommandResultSchema,
    {
      ...MINIMAL_RESULT,
      recording: {
        id: "job-1",
        status: "completed",
        phase: "completed",
        progress: 1,
        startedAt: 0,
        updatedAt: 1,
        artifact: withExtraKey(RECORDING_ARTIFACT),
      },
    },
    "unrecognized_keys@recording.artifact",
  );
});

test("负例：image 只接受 image/png，缺 base64 被拒", () => {
  const image = { base64: "iVBORw0KGgo=", mimeType: "image/png" };
  assert.deepEqual(parseOk(browserCommandResultSchema, { ...MINIMAL_RESULT, image }), {
    ...MINIMAL_RESULT,
    image,
  });

  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, image: { ...image, mimeType: "image/jpeg" } },
    "invalid_value@image.mimeType",
  );
  expectIssue(
    browserCommandResultSchema,
    { ...MINIMAL_RESULT, image: { mimeType: "image/png" } },
    "invalid_type@image.base64",
  );
});
