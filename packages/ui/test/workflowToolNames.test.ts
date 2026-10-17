import assert from "node:assert/strict";
import { test } from "vitest";
import {
  isAmendWorkflowToolCall,
  isCreateWorkflowToolCall,
  isEscalateToolCall,
  isEvalWorkflowSnippetToolCall,
  isGetWorkflowRunToolCall,
  isListModelsToolCall,
  isListSavedWorkflowsToolCall,
  isListWorkflowRunsToolCall,
  isResolveWorkflowQuestionToolCall,
  isResumeWorkflowRunToolCall,
  isSaveWorkflowToolCall,
} from "../src/lib/workflowToolNames.js";

/**
 * 工作流一族工具的按名识别。
 *
 * 这一层的契约只有两条：**归一化**（大小写与一切非 `[a-z0-9]` 字符被抹掉，所以
 * camelCase / snake_case / kebab-case / 空白分隔都是同一个 token）与**互斥**
 * （十一个判定器各认一个 token，不串台、不做前缀或子串匹配）。它排在 family 分流
 * 之前，任何一次误领都会把保存、列举或提问渲染成「创建工作流」卡。
 */

type Source = Parameters<typeof isSaveWorkflowToolCall>[0];

const predicates: ReadonlyArray<{
  name: string;
  matches: (source: Source) => boolean;
  wire: string;
}> = [
  { name: "isSaveWorkflowToolCall", matches: isSaveWorkflowToolCall, wire: "SaveWorkflow" },
  {
    name: "isListSavedWorkflowsToolCall",
    matches: isListSavedWorkflowsToolCall,
    wire: "ListSavedWorkflows",
  },
  { name: "isEscalateToolCall", matches: isEscalateToolCall, wire: "escalate" },
  {
    name: "isResolveWorkflowQuestionToolCall",
    matches: isResolveWorkflowQuestionToolCall,
    wire: "ResolveWorkflowQuestion",
  },
  { name: "isGetWorkflowRunToolCall", matches: isGetWorkflowRunToolCall, wire: "GetWorkflowRun" },
  {
    name: "isListWorkflowRunsToolCall",
    matches: isListWorkflowRunsToolCall,
    wire: "ListWorkflowRuns",
  },
  {
    name: "isEvalWorkflowSnippetToolCall",
    matches: isEvalWorkflowSnippetToolCall,
    wire: "EvalWorkflowSnippet",
  },
  {
    name: "isResumeWorkflowRunToolCall",
    matches: isResumeWorkflowRunToolCall,
    wire: "ResumeWorkflowRun",
  },
  { name: "isListModelsToolCall", matches: isListModelsToolCall, wire: "ListModels" },
  { name: "isCreateWorkflowToolCall", matches: isCreateWorkflowToolCall, wire: "CreateWorkflow" },
  { name: "isAmendWorkflowToolCall", matches: isAmendWorkflowToolCall, wire: "AmendWorkflow" },
];

/** 同一个工具名的几种 wire 写法，归一化后必须相等。 */
function nameForms(wire: string): string[] {
  const snake = wire.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
  return [wire, snake, wire.toUpperCase(), snake.replace(/_/g, "-")];
}

function matchedNames(source: Source): string[] {
  return predicates.filter((entry) => entry.matches(source)).map((entry) => entry.name);
}

test("主路径：每个判定器都认出自己的工具名，大小写与分隔符写法都算同一个名字", () => {
  for (const entry of predicates) {
    for (const form of nameForms(entry.wire)) {
      assert.equal(entry.matches({ toolName: form }), true, `${entry.name} 应认出 ${form}`);
    }
  }
});

test("判定器互不串台：一个工具名在整张表里只命中一个判定器", () => {
  for (const owner of predicates) {
    for (const form of nameForms(owner.wire)) {
      // 正向基准：自己那一格必须命中，其余十格必须为 false
      assert.deepEqual(
        matchedNames({ toolName: form }),
        [owner.name],
        `${form} 只该命中 ${owner.name}`,
      );
      assert.deepEqual(
        matchedNames({ raw: { tool_name: form } }),
        [owner.name],
        `${form} 只该命中 ${owner.name}`,
      );
    }
  }
});

test("名字落在 toolName、kind、title 或 raw 的三个键上都能被认出", () => {
  // 合法基准：同一形状里逐个字段单独给名字
  assert.equal(isSaveWorkflowToolCall({ toolName: "save_workflow" }), true);
  assert.equal(isSaveWorkflowToolCall({ kind: "save_workflow" }), true);
  assert.equal(isSaveWorkflowToolCall({ title: "save workflow" }), true);
  assert.equal(isSaveWorkflowToolCall({ raw: { toolName: "SaveWorkflow" } }), true);
  assert.equal(isSaveWorkflowToolCall({ raw: { tool_name: "save_workflow" } }), true);
  assert.equal(isSaveWorkflowToolCall({ raw: { name: "SaveWorkflow" } }), true);
  // raw 里名字落在它不认的键、或更深一层，都不算
  assert.equal(isSaveWorkflowToolCall({ raw: { display_name: "SaveWorkflow" } }), false);
  assert.equal(isSaveWorkflowToolCall({ raw: { arguments: { toolName: "SaveWorkflow" } } }), false);
  // raw 不是普通对象（数组、字符串、null、函数）时整个不读
  assert.equal(isSaveWorkflowToolCall({ raw: ["SaveWorkflow"] }), false);
  assert.equal(isSaveWorkflowToolCall({ raw: "SaveWorkflow" }), false);
  assert.equal(isSaveWorkflowToolCall({ raw: null }), false);
  assert.equal(isSaveWorkflowToolCall({ raw: () => "SaveWorkflow" }), false);
});

test("边界：空值、纯分隔符与非字符串一律不命中", () => {
  // 合法基准：同形状的非空字符串能命中
  assert.equal(isSaveWorkflowToolCall({ toolName: "SaveWorkflow" }), true);
  assert.equal(isEscalateToolCall({ kind: "escalate" }), true);
  // 空串、只有分隔符、字段全缺、显式 null
  assert.equal(isSaveWorkflowToolCall({ toolName: "" }), false);
  assert.equal(isSaveWorkflowToolCall({ toolName: "   " }), false);
  assert.equal(isSaveWorkflowToolCall({ toolName: "_-_._-_" }), false);
  assert.equal(isSaveWorkflowToolCall({}), false);
  assert.equal(
    isSaveWorkflowToolCall({ toolName: null, kind: null, title: null, raw: null }),
    false,
  );
  assert.deepEqual(matchedNames({}), []);
  // 值不是字符串时不参与归一化，也就永不命中
  assert.equal(isSaveWorkflowToolCall({ toolName: 42 } as unknown as Source), false);
  assert.equal(
    isSaveWorkflowToolCall({ toolName: { toString: () => "SaveWorkflow" } } as unknown as Source),
    false,
  );
});

test("边界：名字外侧多一个词元就判不中，分隔符本身不算词元", () => {
  // 合法基准：各种分隔符都只是被抹掉
  for (const form of [
    "SaveWorkflow",
    "save_workflow",
    "save-workflow",
    "save.workflow",
    "save workflow",
    "save\tworkflow",
  ]) {
    assert.equal(isSaveWorkflowToolCall({ toolName: form }), true, form);
  }
  assert.equal(isResumeWorkflowRunToolCall({ title: "resume\nworkflow\nrun" }), true);
  // 前后多一个词元、中间少一个词元，都不是同一个名字
  assert.equal(isSaveWorkflowToolCall({ toolName: "SaveWorkflowBeta" }), false);
  assert.equal(isSaveWorkflowToolCall({ toolName: "xSaveWorkflow" }), false);
  assert.equal(isSaveWorkflowToolCall({ toolName: "SaveFlow" }), false);
  assert.equal(isEscalateToolCall({ toolName: "escalate_to_human" }), false);
  assert.equal(isResumeWorkflowRunToolCall({ title: "Resume workflow run now" }), false);
  assert.equal(isResumeWorkflowRunToolCall({ title: "Resume run" }), false);
});

test("非 ASCII 文本不算工具名：中文标题与全角字母都归一成空串", () => {
  // 合法基准：ASCII 标题能被认出
  assert.equal(isEscalateToolCall({ title: "escalate" }), true);
  assert.equal(isSaveWorkflowToolCall({ title: "Save workflow" }), true);
  // 中文标题被抹成空串，不命中任何判定器
  assert.equal(isSaveWorkflowToolCall({ title: "保存工作流" }), false);
  assert.equal(isEscalateToolCall({ title: "升级到人工" }), false);
  assert.deepEqual(
    matchedNames({ toolName: "保存工作流", kind: "workflow", title: "保存工作流" }),
    [],
  );
  // 全角字母过不了只留 [a-z0-9] 的化简
  assert.equal(isSaveWorkflowToolCall({ toolName: "ＳaveWorkflow" }), false);
});

test("workflow family 的兜底形状不会被误领，带工具名时才精确领走", () => {
  // family 兜底卡只有 kind 与中文标题，任何判定器都不该认领
  assert.deepEqual(matchedNames({ kind: "workflow" }), []);
  assert.deepEqual(matchedNames({ kind: "workflow", title: "创建工作流" }), []);
  assert.deepEqual(matchedNames({ kind: "workflow", title: "修订工作流" }), []);
  // 同一形状里给出工具名，就精确领走那一个
  assert.deepEqual(matchedNames({ kind: "workflow", toolName: "save_workflow" }), [
    "isSaveWorkflowToolCall",
  ]);
  assert.deepEqual(matchedNames({ kind: "workflow", raw: { name: "GetWorkflowRun" } }), [
    "isGetWorkflowRunToolCall",
  ]);
  // title 路线对英文散文是敞开的：空白会被当成分隔符抹掉，所以英文创建卡标题
  // 也会被创建判定领走（卡片标题目前是中文，暂未暴露）
  assert.equal(isCreateWorkflowToolCall({ kind: "workflow", title: "Create workflow" }), true);
  assert.equal(isCreateWorkflowToolCall({ kind: "workflow", title: "Create workflows" }), false);
});
