import assert from "node:assert/strict";
import test from "node:test";
import {
  formatWorkflowArgValue,
  isPlainRecord,
  isWorkflowAmendPredecessorLive,
  readWorkflowAmendPredecessor,
  readWorkflowAmendScriptInherited,
  readWorkflowAmendTarget,
  readWorkflowCardKeptScript,
  readWorkflowKindMessageId,
  readWorkflowMaxConcurrency,
  readWorkflowName,
  readWorkflowPrelaunchKindMessageId,
  readWorkflowSaved,
  readWorkflowScript,
  readWorkflowSubagentModel,
} from "../src/ToolCallBlocks/renderers/createWorkflowInput.js";

/**
 * CreateWorkflow / AmendWorkflow 入参读取规则（聊天卡片与运行确认窗共用同一份）。
 *
 * 这个文件是「一处定义、三处消费」的那一处，所以断言盯的是**读取规则的不变量**：
 * 1. 相位词表：running 的相位只认 raw 上原样的 v4 状态，缺席或陌生一律落到通用词，不猜；
 * 2. 两种「不存在」必须分开——`name` 裁空白后为空算缺席，`script` 只判空串、原文不裁
 *    （脚本里的缩进是内容）；`saved.name` 读不出时整条来源缺席，但 `args` 只能是对象；
 * 3. 越界输入只降级不抛错：非记录（数组、null、字符串）在每条读取规则里都走缺席分支。
 *
 * 负例旁边都摆了一条同结构的合法输入，避免负例因为别的原因假通过。
 */

function phase(
  overrides: Partial<{
    compileErrors: boolean;
    failed: boolean;
    writing: boolean;
    revising: boolean;
  }> = {},
): { compileErrors: boolean; failed: boolean; writing: boolean; revising: boolean } {
  return { compileErrors: false, failed: false, writing: false, revising: false, ...overrides };
}

test("记录判定：普通对象才算记录，数组、null 与基本类型都不算", () => {
  assert.equal(isPlainRecord({ saved: { name: "n" } }), true);
  assert.equal(isPlainRecord({}), true);
  assert.equal(isPlainRecord([]), false);
  assert.equal(isPlainRecord(null), false);
  assert.equal(isPlainRecord("{}"), false);
});

test("工作流名：裁掉两端空白后返回，空白名或缺席都读不出", () => {
  assert.equal(readWorkflowName({ name: "  nightly-audit  " }), "nightly-audit");
  assert.equal(readWorkflowName({ name: "nightly-audit" }), "nightly-audit");
  assert.equal(readWorkflowName({ name: "   " }), undefined);
  assert.equal(readWorkflowName({ name: 7 }), undefined);
  assert.equal(readWorkflowName({}), undefined);
});

test("工作流脚本：只判空串，脚本原文原样返回不裁空白", () => {
  const script = "export default {\n  name: 'x',\n};\n";
  assert.equal(readWorkflowScript({ script }), script);
  assert.equal(readWorkflowScript({ script: "  " }), "  ");
  assert.equal(readWorkflowScript({ script: "" }), undefined);
  assert.equal(readWorkflowScript({}), undefined);
});

test("进行中的种类词：不在跑说已跑，跑起来按 v4 状态分成编写中与待确认", () => {
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "inputStreaming" }, false),
    "chat.toolCall.workflow.ran",
  );
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "inputStreaming" }, true),
    "chat.toolCall.workflow.writing",
  );
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "pendingApproval" }, true),
    "chat.toolCall.workflow.awaitingConfirmation",
  );
  assert.equal(readWorkflowKindMessageId({}, true), "chat.toolCall.workflow.running");
});

test("进行中的种类词：陌生或缺失的 v4 状态落到通用运行中，不猜相位", () => {
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "inputStreaming" }, true),
    "chat.toolCall.workflow.writing",
  );
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "completed" }, true),
    "chat.toolCall.workflow.running",
  );
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "inputstreaming" }, true),
    "chat.toolCall.workflow.running",
  );
  assert.equal(readWorkflowKindMessageId("inputStreaming", true), "chat.toolCall.workflow.running");
  assert.equal(readWorkflowKindMessageId(null, true), "chat.toolCall.workflow.running");
});

test("修订词汇：除校验中外整套换成 amend 词，校验沿用创建词", () => {
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "pendingApproval" }, true, false),
    "chat.toolCall.workflow.awaitingConfirmation",
  );
  assert.equal(readWorkflowKindMessageId({}, false, true), "chat.toolCall.workflow.amend.ran");
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "inputStreaming" }, true, true),
    "chat.toolCall.workflow.amend.writing",
  );
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "pendingApproval" }, true, true),
    "chat.toolCall.workflow.amend.awaitingConfirmation",
  );
  assert.equal(
    readWorkflowKindMessageId({ v4Status: "running" }, true, true),
    "chat.toolCall.workflow.running",
  );
});

test("启动前的种类词：编不过盖过失败，失败盖过编写，编写盖过待确认", () => {
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase(), false),
    "chat.toolCall.workflow.awaitingConfirmation",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(
      phase({ compileErrors: true, failed: true, writing: true, revising: true }),
      false,
    ),
    "chat.toolCall.workflow.draft",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ failed: true, writing: true }), false),
    "chat.toolCall.workflow.ran",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ writing: true }), false),
    "chat.toolCall.workflow.writing",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ writing: true, revising: true }), false),
    "chat.toolCall.workflow.revising",
  );
});

test("启动前的种类词：光有修改标记而没有在编写时回到待确认", () => {
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ writing: true, revising: true }), false),
    "chat.toolCall.workflow.revising",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ revising: true }), false),
    "chat.toolCall.workflow.awaitingConfirmation",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ compileErrors: false, failed: false }), false),
    "chat.toolCall.workflow.awaitingConfirmation",
  );
});

test("启动前的种类词：修订用同一套相位，只是换 amend 词", () => {
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ compileErrors: true }), true),
    "chat.toolCall.workflow.amend.draft",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ writing: true, revising: true }), true),
    "chat.toolCall.workflow.amend.revising",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase({ writing: true }), true),
    "chat.toolCall.workflow.amend.writing",
  );
  assert.equal(
    readWorkflowPrelaunchKindMessageId(phase(), true),
    "chat.toolCall.workflow.amend.awaitingConfirmation",
  );
});

test("修订目标 run_id：裁掉空白后返回，非字符串或空白读不出", () => {
  assert.equal(readWorkflowAmendTarget({ run_id: "  run-7f  " }), "run-7f");
  assert.equal(readWorkflowAmendTarget({ run_id: "run-7f" }), "run-7f");
  assert.equal(readWorkflowAmendTarget({ run_id: "   " }), undefined);
  assert.equal(readWorkflowAmendTarget({ run_id: 7 }), undefined);
  assert.equal(readWorkflowAmendTarget({ script: "export default {};" }), undefined);
});

test("前驱事实块：只有 status 与 name 两个字段，读不出时字段为 undefined 而不是整块缺席", () => {
  assert.deepEqual(
    readWorkflowAmendPredecessor({ predecessor: { status: " running ", name: " nightly " } }),
    { status: "running", name: "nightly" },
  );
  assert.deepEqual(
    readWorkflowAmendPredecessor({
      predecessor: { status: "running", name: "nightly", owned_by_this_session: true },
    }),
    { status: "running", name: "nightly" },
  );
  const bare = readWorkflowAmendPredecessor({ predecessor: {} });
  assert.deepEqual(bare, { status: undefined, name: undefined });
  assert.equal(bare !== undefined && "status" in bare, true);
  assert.equal(readWorkflowAmendPredecessor({ predecessor: [] }), undefined);
  assert.equal(readWorkflowAmendPredecessor({}), undefined);
});

test("前驱仍在飞：running 与 pending 为真，其余状态与缺席都为假", () => {
  assert.equal(
    isWorkflowAmendPredecessorLive(
      readWorkflowAmendPredecessor({ predecessor: { status: "running", name: "nightly" } }),
    ),
    true,
  );
  assert.equal(isWorkflowAmendPredecessorLive({ status: "pending", name: undefined }), true);
  assert.equal(isWorkflowAmendPredecessorLive({ status: "completed", name: undefined }), false);
  assert.equal(isWorkflowAmendPredecessorLive({ status: "Running", name: undefined }), false);
  assert.equal(isWorkflowAmendPredecessorLive(undefined), false);
});

test("并发上限：只认正整数，0 与非整数与字符串都不算上限", () => {
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: 4 }), 4);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: 1 }), 1);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: 0 }), undefined);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: -2 }), undefined);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: 2.5 }), undefined);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: "4" }), undefined);
});

test("并发上限：null 就是没上限，大值原样通过（UI 不重做 clamp）", () => {
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: 4 }), 4);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: null }), undefined);
  assert.equal(readWorkflowMaxConcurrency({ max_concurrency: 1e9 }), 1e9);
  assert.equal(readWorkflowMaxConcurrency({}), undefined);
});

test("子代理模型：非空字符串裁空白后返回，null 与空白读不出", () => {
  assert.equal(
    readWorkflowSubagentModel({ subagent_model: " anthropic/claude-sonnet-4 " }),
    "anthropic/claude-sonnet-4",
  );
  assert.equal(
    readWorkflowSubagentModel({ subagent_model: "provider/model[low]" }),
    "provider/model[low]",
  );
  assert.equal(readWorkflowSubagentModel({ subagent_model: "  " }), undefined);
  assert.equal(readWorkflowSubagentModel({ subagent_model: null }), undefined);
  assert.equal(readWorkflowSubagentModel({ subagent_model: 4 }), undefined);
});

test("沿用脚本：前驱明确标了 script_inherited 就算沿用，哪怕入参里带着脚本", () => {
  assert.equal(
    readWorkflowAmendScriptInherited({ predecessor: { script_inherited: true }, script: "s" }),
    true,
  );
  assert.equal(readWorkflowAmendScriptInherited({ predecessor: { script_inherited: true } }), true);
  assert.equal(
    readWorkflowAmendScriptInherited({
      predecessor: { script_inherited: "true" },
      script: "s",
    }),
    false,
  );
});

test("沿用脚本：脚本与路径两个来源都没有才算省略，只缺 script 不算", () => {
  const script = "export default { name: 'x' };";
  assert.equal(readWorkflowAmendScriptInherited({ run_id: "run-7f", script }), false);
  assert.equal(
    readWorkflowAmendScriptInherited({ run_id: "run-7f", path: "workflows/nightly.ts" }),
    false,
  );
  assert.equal(readWorkflowAmendScriptInherited({ run_id: "run-7f" }), true);
});

test("沿用脚本：空串的脚本与路径都算缺席，非记录入参一律不算沿用", () => {
  assert.equal(readWorkflowAmendScriptInherited({ run_id: "run-7f" }), true);
  assert.equal(readWorkflowAmendScriptInherited({ path: "workflows/nightly.ts" }), false);
  assert.equal(readWorkflowAmendScriptInherited({ script: "", path: "   " }), true);
  assert.equal(readWorkflowAmendScriptInherited(null), false);
  assert.equal(readWorkflowAmendScriptInherited("{}"), false);
});

test("聊天卡判定：入参被裁剪成预览时不说沿用，未裁剪时沿用同一份规则", () => {
  assert.equal(readWorkflowCardKeptScript({ input: { run_id: "run-7f" } }), true);
  assert.equal(
    readWorkflowCardKeptScript({
      input: { run_id: "run-7f" },
      snapshotRefs: [{ field: "display" }],
    }),
    true,
  );
  assert.equal(
    readWorkflowCardKeptScript({
      input: { run_id: "run-7f" },
      snapshotRefs: [{ field: "input" }],
    }),
    false,
  );
  assert.equal(
    readWorkflowCardKeptScript({ input: { run_id: "run-7f", path: "workflows/nightly.ts" } }),
    false,
  );
});

test("saved 来源：名字是身份，名字读不出就当没有这条来源", () => {
  assert.deepEqual(
    readWorkflowSaved({
      saved: {
        name: " nightly ",
        args: { window: "7d" },
        path: " workflows/nightly.ts ",
        scope: "user",
      },
    }),
    {
      name: "nightly",
      path: "workflows/nightly.ts",
      scope: "user",
      args: { window: "7d" },
    },
  );
  assert.equal(
    readWorkflowSaved({ saved: { name: "   ", path: "workflows/nightly.ts" } }),
    undefined,
  );
  assert.equal(readWorkflowSaved({ saved: { path: "workflows/nightly.ts" } }), undefined);
  assert.equal(readWorkflowSaved({ saved: [] }), undefined);
  assert.equal(readWorkflowSaved({}), undefined);
});

test("saved 来源：args 缺席或形状不符时是空对象，绝不是 undefined", () => {
  assert.deepEqual(readWorkflowSaved({ saved: { name: "nightly" } }), {
    name: "nightly",
    path: undefined,
    scope: undefined,
    args: {},
  });
  assert.deepEqual(readWorkflowSaved({ saved: { name: "nightly", args: [{ a: 1 }] } })?.args, {});
  const nullArgs = readWorkflowSaved({ saved: { name: "nightly", args: null } });
  assert.deepEqual(nullArgs?.args, {});
  assert.equal(nullArgs?.args === undefined, false);
});

test("实参展示：字符串原样，数字与布尔与空值走 JSON", () => {
  assert.equal(formatWorkflowArgValue("2026-09"), "2026-09");
  assert.equal(formatWorkflowArgValue(4), "4");
  assert.equal(formatWorkflowArgValue(false), "false");
  assert.equal(formatWorkflowArgValue(null), "null");
  assert.equal(formatWorkflowArgValue(undefined), "undefined");
  assert.equal(formatWorkflowArgValue({ b: 1, a: 2 }), '{"b":1,"a":2}');
});

test("实参展示：不可序列化的值不让读取崩掉", () => {
  assert.equal(formatWorkflowArgValue({ a: 1 }), '{"a":1}');
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  assert.equal(formatWorkflowArgValue(cyclic), "[object Object]");
});
