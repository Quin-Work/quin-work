import assert from "node:assert/strict";
import test from "node:test";

import type { FeedbackTicketModule } from "../src/feedback.js";
import {
  DEFAULT_FEEDBACK_TICKET_FRAMEWORK,
  FEEDBACK_FRAMEWORK_NONE,
  FEEDBACK_TICKET_FRAMEWORK_OPTIONS,
  FEEDBACK_TICKET_FRAMEWORKS,
  FEEDBACK_TICKET_MODULES,
  FEEDBACK_TICKET_SEVERITIES,
  FEEDBACK_TICKET_TYPES,
} from "../src/feedback.js";
import * as feedbackModule from "../src/feedback.js";

/**
 * 反馈工单共享协议 `packages/shared/src/feedback.ts` 里真正有运行时行为的契约。
 *
 * 文件几乎全是纯类型（`FeedbackTicketDetail`/`FeedbackListResult` 等编译后不留值），
 * 能被执行的部分只有七个常量：三张选项表（模块 / 类型 / 严重度）、框架标识与
 * 框架下拉列表。这些常量的特殊之处在于**取值就是后端工单字段的字面值**：
 *
 * 1. **下拉取值即入参**：模块串、类型串、严重度串会原样写进创建工单请求，
 *    改一个字符就等于换了后端字段值（历史工单统计会对不上），所以整张表逐个写死。
 * 2. **Radix Select 不接受空字符串 value**：『未指定』只能靠 `none` sentinel 表达，
 *    sentinel 必须只出现在含未指定项的管理端列表里，不能混进提交用的框架可选项。
 * 3. **重复项会撞 React key**：每张表的 value / label 都要唯一。
 *
 * 断言只看导出常量本身（取值、顺序、去重、唯一 sentinel），不涉及类型声明。
 */

/** 模块清单是用户可见顺序，也是后端字段值全集；按源码顺序逐个写死。 */
const EXPECTED_MODULES = [
  "Plugin / MCP",
  "Agent任务执行失败",
  "模型配置 / API Key",
  "模型调用报错",
  "权限 / 配置保存",
  "SSH连接失败",
  "WSL连接失败",
  "UI布局 / 交互",
  "模型响应慢 / 额度",
  "崩溃 / Internal Error",
  "文档 / 使用咨询",
  "其它",
] as const satisfies readonly FeedbackTicketModule[];

/** 类型选项：value 是后端入参，label 是中文展示文案。 */
const EXPECTED_TYPES = [
  { value: "bug", label: "Bug 反馈" },
  { value: "usage", label: "使用问题" },
  { value: "feature", label: "功能建议" },
  { value: "performance", label: "性能问题" },
] as const;

test("运行时导出面：七个常量是模块全部运行值，纯类型导出不落地", () => {
  assert.deepEqual(Object.keys(feedbackModule).sort(), [
    "DEFAULT_FEEDBACK_TICKET_FRAMEWORK",
    "FEEDBACK_FRAMEWORK_NONE",
    "FEEDBACK_TICKET_FRAMEWORKS",
    "FEEDBACK_TICKET_FRAMEWORK_OPTIONS",
    "FEEDBACK_TICKET_MODULES",
    "FEEDBACK_TICKET_SEVERITIES",
    "FEEDBACK_TICKET_TYPES",
  ]);

  // interface / type alias 编译后不留值；消费者只能用 import type 引入。
  for (const typeOnlyName of [
    "FeedbackTicketDetail",
    "FeedbackTicketSummary",
    "CreateFeedbackTicketInput",
    "FeedbackTicketModule",
    "FeedbackTicketStatus",
    "FeedbackDeviceInfo",
  ]) {
    assert.equal(
      Object.hasOwn(feedbackModule, typeOnlyName),
      false,
      `「${typeOnlyName}」是纯类型导出，运行时不该出现同名值`,
    );
  }

  assert.equal("default" in feedbackModule, false);
  assert.equal(typeof FEEDBACK_FRAMEWORK_NONE, "string");
  for (const table of [
    FEEDBACK_TICKET_MODULES,
    FEEDBACK_TICKET_TYPES,
    FEEDBACK_TICKET_SEVERITIES,
    FEEDBACK_TICKET_FRAMEWORK_OPTIONS,
    FEEDBACK_TICKET_FRAMEWORKS,
  ]) {
    assert.equal(Array.isArray(table), true);
  }
});

test("模块清单：十二个后端字段值按用户可见顺序固定，无重复、无空白变形", () => {
  // 基准：清单里已知的一个合法模块先确认能被自身收录，后面的排除断言才有意义。
  assert.equal(FEEDBACK_TICKET_MODULES.includes("其它"), true);
  assert.equal(FEEDBACK_TICKET_MODULES.includes("崩溃 / Internal Error"), true);

  assert.deepEqual(FEEDBACK_TICKET_MODULES, EXPECTED_MODULES);
  assert.equal(FEEDBACK_TICKET_MODULES.length, 12);
  assert.equal(new Set(FEEDBACK_TICKET_MODULES).size, 12, "模块串重复会让下拉出现两个同值项");

  // 模块串是原样传给后端的字段值，带首尾空白的变体在统计侧就是另一个模块。
  assert.deepEqual(
    FEEDBACK_TICKET_MODULES.filter((moduleName) => moduleName !== moduleName.trim()),
    [],
    "模块串不允许带首尾空白",
  );
});

test("类型与严重度选项：取值即后端入参，label 是中文展示，顺序按优先级从高到低", () => {
  assert.equal(
    FEEDBACK_TICKET_TYPES.some((option) => option.value === "bug"),
    true,
  );

  assert.deepEqual(FEEDBACK_TICKET_TYPES, EXPECTED_TYPES);
  assert.equal(FEEDBACK_TICKET_TYPES.length, 4);

  for (const option of FEEDBACK_TICKET_TYPES) {
    assert.equal(option.value.trim(), option.value, `类型 ${option.value} 不该带空白`);
    assert.equal(option.value.length > 0, true, "类型取值不能为空串");
    assert.equal(option.label.trim(), option.label, `类型 ${option.value} 的 label 不该带空白`);
    assert.equal(option.label.length > 0, true, `类型 ${option.value} 必须有人可读的 label`);
  }
  assert.equal(
    new Set(FEEDBACK_TICKET_TYPES.map((option) => option.value)).size,
    FEEDBACK_TICKET_TYPES.length,
    "类型取值重复会让两个选项写进同一个后端字段",
  );
  assert.equal(
    new Set(FEEDBACK_TICKET_TYPES.map((option) => option.label)).size,
    FEEDBACK_TICKET_TYPES.length,
  );

  assert.equal(FEEDBACK_TICKET_SEVERITIES.includes("P2-中"), true, "基准：P2-中 是合法严重度");

  assert.deepEqual(FEEDBACK_TICKET_SEVERITIES, ["P1-高", "P2-中", "P3-低"]);
  assert.equal(FEEDBACK_TICKET_SEVERITIES.length, 3);
  assert.equal(new Set(FEEDBACK_TICKET_SEVERITIES).size, 3);

  // 等级号必须与展示顺序一致：第 n 项以 Pn- 开头，否则下拉顺序会和严重程度脱钩。
  FEEDBACK_TICKET_SEVERITIES.forEach((severity, index) => {
    assert.equal(severity.startsWith(`P${index + 1}-`), true, `${severity} 的等级号与顺序不符`);
  });
});

test("框架 sentinel：未指定用 none 占位而非空串，默认框架是 quin-agent 且只出现在提交项里", () => {
  // 基准：默认框架本身是合法可选值。
  assert.equal(
    FEEDBACK_TICKET_FRAMEWORK_OPTIONS.some(
      (option) => option.value === DEFAULT_FEEDBACK_TICKET_FRAMEWORK,
    ),
    true,
  );

  assert.equal(FEEDBACK_FRAMEWORK_NONE, "none");
  assert.notEqual(
    FEEDBACK_FRAMEWORK_NONE,
    "",
    "Radix Select 会因空串 value 抛错，必须用非空 sentinel",
  );
  assert.equal(FEEDBACK_FRAMEWORK_NONE.trim(), FEEDBACK_FRAMEWORK_NONE);

  assert.deepEqual(FEEDBACK_TICKET_FRAMEWORK_OPTIONS, [
    { value: "quin-agent", label: "Quin Agent" },
  ]);
  assert.deepEqual(FEEDBACK_TICKET_FRAMEWORKS, [
    { value: "none", label: "未指定" },
    { value: "quin-agent", label: "Quin Agent" },
  ]);

  assert.equal(DEFAULT_FEEDBACK_TICKET_FRAMEWORK, "quin-agent");
  assert.equal(FEEDBACK_TICKET_FRAMEWORK_OPTIONS[0]?.value, DEFAULT_FEEDBACK_TICKET_FRAMEWORK);

  // 管理端列表 = sentinel 置顶 + 提交用列表；顺序固定，且只多出「未指定」这一项。
  assert.deepEqual(
    FEEDBACK_TICKET_FRAMEWORKS.map((option) => option.value),
    [FEEDBACK_FRAMEWORK_NONE, ...FEEDBACK_TICKET_FRAMEWORK_OPTIONS.map((option) => option.value)],
  );
  assert.equal(FEEDBACK_TICKET_FRAMEWORKS.length, FEEDBACK_TICKET_FRAMEWORK_OPTIONS.length + 1);

  // 负例：sentinel 不是真实框架，不能混进提交用的可选项，否则工单会带上 none 这个框架值。
  assert.equal(
    FEEDBACK_TICKET_FRAMEWORK_OPTIONS.some((option) => option.value === FEEDBACK_FRAMEWORK_NONE),
    false,
  );
  assert.equal(
    FEEDBACK_TICKET_FRAMEWORKS.filter((option) => option.value === FEEDBACK_FRAMEWORK_NONE).length,
    1,
    "「未指定」在管理端列表里必须恰好一项",
  );
});

test("取值严格相等：空白、大小写与近似串都不算合法选项，且没有空串或纯空白选项", () => {
  const moduleValues = [...FEEDBACK_TICKET_MODULES];
  const typeValues = FEEDBACK_TICKET_TYPES.map((option) => option.value);
  const severityValues = [...FEEDBACK_TICKET_SEVERITIES];
  const frameworkValues = FEEDBACK_TICKET_FRAMEWORKS.map((option) => option.value);

  // 基准：各表自身的取值先确认是「合法成员」判定为真，下面的负例才说明问题。
  assert.equal(moduleValues.includes("Plugin / MCP"), true);
  assert.equal(typeValues.includes("feature"), true);
  assert.equal(severityValues.includes("P3-低"), true);
  assert.equal(frameworkValues.includes("quin-agent"), true);

  // 空串 / 纯空白一律不能作为选项值：前者会让 Radix Select 抛错，后者会变成隐形的第四种严重度。
  for (const values of [moduleValues, typeValues, severityValues, frameworkValues]) {
    assert.equal(values.includes(""), false);
    assert.equal(
      values.some((value) => value.trim().length === 0),
      false,
    );
  }

  for (const rejected of [
    "",
    " ",
    " 其它",
    "其它 ",
    "其它\u0000",
    "plugin / mcp",
    "Plugin / MCP".toLowerCase(),
    "Plugin/MCP",
    "UI",
    "bogus",
  ]) {
    assert.equal(
      moduleValues.includes(rejected),
      false,
      `${JSON.stringify(rejected)} 不是模块字段的合法取值`,
    );
  }

  for (const rejected of ["Bug", "BUG", "bug ", " usage", "issue", "other"]) {
    assert.equal(
      typeValues.includes(rejected),
      false,
      `${JSON.stringify(rejected)} 不是合法类型取值`,
    );
  }

  for (const rejected of ["P1", "P1-高 ", "p1-高", "P4-低", "P1-high", "高"]) {
    assert.equal(
      severityValues.includes(rejected),
      false,
      `${JSON.stringify(rejected)} 不是合法严重度取值`,
    );
  }

  for (const rejected of ["", "quin_agent", "Quin Agent", "QUIN-AGENT", "quin-agent "]) {
    assert.equal(
      frameworkValues.includes(rejected),
      false,
      `${JSON.stringify(rejected)} 不是合法框架取值`,
    );
  }
});
