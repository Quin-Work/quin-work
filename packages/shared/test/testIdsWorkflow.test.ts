import assert from "node:assert/strict";
import test from "node:test";
import * as registry from "../src/test-ids.js";
import * as workflowIds from "../src/test-ids-workflow.js";

/**
 * 动态工作流这一族 data-testid 的登记表。
 *
 * 这里没有函数，**取值本身就是契约**：UI 把它写进 `data-testid`，桌面 e2e 用它选元素，
 * 两边读的是同一份字面量。所以断言分三层：
 * 1. 逐条钉住 40 个「导出名 → 取值」映射（改名或改值都必须在这里留下痕迹）；
 * 2. 形状与唯一性不变量（小写 kebab、非空、两两互异——e2e 选择器靠这几条才不歧义）；
 * 3. 拆分带来的后果：这一族不许和主登记表 `test-ids.ts` 重名或重值，否则桶文件里
 *    `export *` 两份同名导出会变成歧义导出而整个消失。
 */

const EXPORTED = workflowIds as unknown as Record<string, string>;
const NAMES = Object.keys(EXPORTED);
const VALUES = Object.values(EXPORTED);

/** 取值即契约，逐条钉死；顺序大致沿用源文件里的表面分组。 */
const EXPECTED_LITERALS: Record<string, string> = {
  TID_AUTOMATIONS_PAGE_TAB: "automations-page-tab",
  TID_WORKFLOWS_LIST: "workflows-list",
  TID_WORKFLOWS_EMPTY: "workflows-empty",
  TID_WORKFLOWS_REFRESH: "workflows-refresh",
  TID_WORKFLOWS_CREATE_VIA_CHAT: "workflows-create-via-chat",
  TID_WORKFLOW_PROJECT_GROUP: "workflow-project-group",
  TID_WORKFLOW_GLOBAL_GROUP: "workflow-global-group",
  TID_WORKFLOW_CARD: "workflow-card",
  TID_WORKFLOW_CARD_RUN: "workflow-card-run",
  TID_WORKFLOW_CARD_MENU: "workflow-card-menu",
  TID_WORKFLOW_ACTION_DELETE: "workflow-action-delete",
  TID_WORKFLOW_LAUNCH_DIALOG: "workflow-launch-dialog",
  TID_WORKFLOW_LAUNCH_ARG: "workflow-launch-arg",
  TID_WORKFLOW_LAUNCH_TARGET: "workflow-launch-target",
  TID_WORKFLOW_LAUNCH_SUBMIT: "workflow-launch-submit",
  TID_WORKFLOW_LAUNCH_ERROR: "workflow-launch-error",
  TID_CHAT_WORKFLOW_RUN_DIGEST: "workflow-run-digest",
  TID_WORKFLOW_ACTION_MOVE: "workflow-action-move",
  TID_WORKFLOW_MOVE_DIALOG: "workflow-move-dialog",
  TID_WORKFLOW_MOVE_DIALOG_TARGET: "workflow-move-dialog-target",
  TID_WORKFLOW_MOVE_DIALOG_SUBMIT: "workflow-move-dialog-submit",
  TID_WORKFLOW_DETAIL: "workflow-detail",
  TID_WORKFLOW_DETAIL_RUN: "workflow-detail-run",
  TID_WORKFLOW_DETAIL_MENU: "workflow-detail-menu",
  TID_WORKFLOW_DETAIL_TAB: "workflow-detail-tab",
  TID_WORKFLOW_DETAIL_DESCRIPTION: "workflow-detail-description",
  TID_WORKFLOW_DETAIL_WHEN_TO_USE: "workflow-detail-when-to-use",
  TID_WORKFLOW_DETAIL_SCRIPT: "workflow-detail-script",
  TID_WORKFLOW_META_SAVE: "workflow-meta-save",
  TID_WORKFLOW_META_DISCARD: "workflow-meta-discard",
  TID_WORKFLOW_RUN_ROW: "workflow-run-row",
  TID_WORKFLOW_ARTIFACTS_SECTION: "workflow-run-artifacts",
  TID_WORKFLOW_ARTIFACTS_TOGGLE: "workflow-run-artifacts-toggle",
  TID_WORKFLOW_ARTIFACT_CARD: "workflow-run-artifact-card",
  TID_WORKFLOW_ARTIFACT_PANE: "workflow-artifact-pane",
  TID_WORKFLOW_ARTIFACT_CHIP: "workflow-run-artifact-chip",
  TID_CHAT_WORKFLOW_ARTIFACT_CHIP: "workflow-notification-artifact-chip",
  TID_SETTINGS_DYNAMIC_WORKFLOW_MODE_TRIGGER: "settings-dynamic-workflow-mode-trigger",
  TID_SETTINGS_DYNAMIC_WORKFLOW_MODE_ITEM: "settings-dynamic-workflow-mode-item",
  TID_WORKFLOWS_OPEN_SETTINGS: "workflows-open-settings",
};

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FAMILY = /^(?:automations|workflows|workflow|settings-dynamic-workflow)-/;
const TID_NAME = /^TID_[A-Z0-9_]+$/;

test("全量字面量：40 个导出 id 与取值一一对应，不多不少", () => {
  assert.equal(NAMES.length, 40, "导出数量变了：要么新增登记，要么有 id 被误删");
  assert.deepEqual({ ...EXPORTED }, EXPECTED_LITERALS);
});

test("形状边界：取值非空、已裁剪、小写 kebab，可直接进 data-testid 选择器", () => {
  assert.equal(VALUES.length, 40);
  for (const value of VALUES) {
    assert.equal(typeof value, "string");
    // 空值边界：空串、纯空白、首尾空白、纯分隔符都不行。
    assert.notEqual(value, "");
    assert.equal(value, value.trim(), `${value} 有首尾空白`);
    assert.ok(value.length > 0);
    assert.ok(!/^-|-$/.test(value), `${value} 以分隔符开头或结尾`);
    assert.ok(
      value.split("-").every((seg) => seg.length > 0),
      `${value} 有空的连字符段`,
    );
    assert.match(value, KEBAB);
  }
  // 判别力样本：同一个正则接受规范 kebab 形态，拒绝下划线与驼峰形态。
  assert.equal(KEBAB.test("workflow-artifact-pane"), true);
  assert.equal(KEBAB.test("workflow_artifact_pane"), false);
  assert.equal(KEBAB.test("WorkflowArtifactPane"), false);
});

test("负例：下划线变体与大写变体一律不在册，避免同形近义 id 并存", () => {
  const present = new Set(VALUES);
  // 基准：规范取值确实在册，所以下面「不在册」的断言不是因为集合是空的。
  assert.equal(present.has("workflow-card"), true);
  assert.equal(present.has("workflow-card-run"), true);
  for (const value of VALUES) {
    assert.equal(present.has(value.replace(/-/g, "_")), false, `${value} 的下划线变体不该并存`);
    assert.equal(present.has(value.toUpperCase()), false, `${value} 的大写变体不该并存`);
  }
});

test("不变量：取值两两互异，且导出名统一是 TID_ 大写蛇形", () => {
  assert.equal(new Set(VALUES).size, VALUES.length, "有重复取值：选择器会同时命中两处");
  for (const name of NAMES) assert.match(name, TID_NAME);
  assert.equal(TID_NAME.test("workflowRunDigest"), false);
});

test("轮尾 run 卡 id 只是前缀基：拼上 `${turnKey}-${toolCallId}` 才成完整 id", () => {
  assert.equal(EXPORTED.TID_CHAT_WORKFLOW_RUN_DIGEST, "workflow-run-digest");
  assert.equal(
    registry.testId(EXPORTED.TID_CHAT_WORKFLOW_RUN_DIGEST as string, "turn-7-call-9"),
    "workflow-run-digest-turn-7-call-9",
  );
  assert.equal(
    registry
      .testId(EXPORTED.TID_CHAT_WORKFLOW_RUN_DIGEST as string, "t")
      .startsWith(EXPORTED.TID_CHAT_WORKFLOW_RUN_DIGEST as string),
    true,
  );
  // 负例：基串里不留模板残留（模板字面量漏展开会让选择器永远匹配不上）。
  for (const value of VALUES) assert.doesNotMatch(value, /[$`{}<>\s]/, `${value} 含模板残留`);
});

test("两枚 artifact chip 刻意不同 id：不可相等，也不可互相前缀匹配", () => {
  const hub = EXPORTED.TID_WORKFLOW_ARTIFACT_CHIP as string;
  const chat = EXPORTED.TID_CHAT_WORKFLOW_ARTIFACT_CHIP as string;
  assert.equal(hub, "workflow-run-artifact-chip");
  assert.equal(chat, "workflow-notification-artifact-chip");
  assert.notEqual(hub, chat);
  assert.equal(hub.startsWith(`${chat}-`), false);
  assert.equal(chat.startsWith(`${hub}-`), false);
  // 基准：本族别处确实存在合法前缀关系，所以上面两条不是「本模块压根没有前缀」的空转。
  assert.equal(
    (EXPORTED.TID_WORKFLOW_DETAIL_TAB as string).startsWith(`${EXPORTED.TID_WORKFLOW_DETAIL}-`),
    true,
  );
});

test("家族闭包：本模块只装工作流一族，且与主登记表无重名无重值", () => {
  for (const value of VALUES) assert.match(value, FAMILY);
  assert.ok(VALUES.some((v) => v.startsWith("automations-")));
  assert.ok(VALUES.some((v) => v.startsWith("workflows-")));
  assert.ok(VALUES.some((v) => v.startsWith("workflow-")));

  const registryNames = new Set(Object.keys(registry as unknown as Record<string, unknown>));
  const registryValues = new Set(
    Object.values(registry as unknown as Record<string, unknown>).filter(
      (v): v is string => typeof v === "string",
    ),
  );
  // 反空转保险：两侧都非空，交集为空才算真的不重。
  assert.ok(registryNames.size > 300, `主登记表只读到 ${registryNames.size} 个导出`);
  assert.ok(registryValues.size > 300, `主登记表只读到 ${registryValues.size} 个取值`);
  assert.deepEqual(
    NAMES.filter((name) => registryNames.has(name)),
    [],
    "与主登记表重名：桶文件里 export * 会因歧义把该导出整个丢掉",
  );
  assert.deepEqual(
    VALUES.filter((value) => registryValues.has(value)),
    [],
    "与主登记表重值：e2e 选择器会同时命中两处",
  );
});
