import assert from "node:assert/strict";
import test from "node:test";

import {
  AUTOMATION_CREATE_LIMIT,
  AUTOMATION_CREATE_LIMIT_ERROR_CODE,
  isAutomationCreateLimitError,
  parseAutomationRunId,
} from "../src/automation-types.js";

/**
 * 定时任务领域类型模块 `automation-types.ts` 的运行时契约。
 *
 * 文件里绝大多数名字是纯类型（QuinAutomation / QuinAutomationRun / Create/UpdateParams 等），
 * 编译后不留值；真正可执行的只有两个常量与两个函数，consumer 覆盖 desktop host/scheduler、
 * CLI telemetry 和 UI 管理页：
 *
 * 1. `parseAutomationRunId` 是 runId 的唯一解析入口。解析过宽会把普通输入标成 schedule 触发
 *    或切出伪 scheduledAt；解析过窄会让历史跳转与 telemetry 关联丢失，所以两侧都要钉住。
 * 2. `isAutomationCreateLimitError` 决定创建上限错误能否被识别成可提示用户的原因。
 *
 * 断言只覆盖运行时能观察到的行为，类型声明本身不在范围内。
 */

const SCHEDULE_RUN_ID = "auto-1:1700000000000";
const MANUAL_RUN_ID = "auto-1:manual:9f1a4f2b";

test("运行时导出面只有四个值成员，其余导出都只是类型", async () => {
  const moduleNamespace = (await import("../src/automation-types.js")) as unknown as Record<
    string,
    unknown
  >;

  assert.deepEqual(Object.keys(moduleNamespace).sort(), [
    "AUTOMATION_CREATE_LIMIT",
    "AUTOMATION_CREATE_LIMIT_ERROR_CODE",
    "isAutomationCreateLimitError",
    "parseAutomationRunId",
  ]);

  for (const typeOnlyName of [
    "QuinAutomation",
    "QuinAutomationRun",
    "QuinAutomationRunIdParts",
    "QuinAutomationScheduleRule",
    "QuinAutomationIntervalUnit",
    "QuinAutomationCreateParams",
    "QuinAutomationUpdateParams",
    "QuinAutomationLifecycleStatus",
    "QuinAutomationDispatchStatus",
    "QuinAutomationRunDispatchStatus",
    "QuinAutomationRunOutcome",
    "QuinAutomationTrigger",
    "QuinAutomationLocationKind",
  ]) {
    assert.equal(
      Object.hasOwn(moduleNamespace, typeOnlyName),
      false,
      `「${typeOnlyName}」是纯类型导出，运行时不该出现同名值，消费者只能用 import type 引入`,
    );
  }
});

test("创建上限常量是 20，错误码是固定字面量且带常量名前缀", () => {
  assert.equal(AUTOMATION_CREATE_LIMIT, 20, "所有生命周期状态都计入同一条上限");
  assert.equal(Number.isInteger(AUTOMATION_CREATE_LIMIT), true);
  assert.equal(AUTOMATION_CREATE_LIMIT > 0, true);

  assert.equal(AUTOMATION_CREATE_LIMIT_ERROR_CODE, "AUTOMATION_CREATE_LIMIT_REACHED");
  assert.equal(
    AUTOMATION_CREATE_LIMIT_ERROR_CODE.startsWith("AUTOMATION_CREATE_LIMIT"),
    true,
    "错误码以常量名开头，才能与上限语义一起被识别",
  );
});

test("parseAutomationRunId 主路径：schedule 与 manual 两种声明格式都能还原", () => {
  assert.deepEqual(parseAutomationRunId(SCHEDULE_RUN_ID), {
    automationId: "auto-1",
    trigger: "schedule",
    scheduledAt: 1_700_000_000_000,
  });
  assert.deepEqual(parseAutomationRunId(MANUAL_RUN_ID), {
    automationId: "auto-1",
    trigger: "manual",
  });
});

test("解析结果按触发方式给字段：schedule 带 number 型 scheduledAt，manual 不带该字段", () => {
  const scheduled = parseAutomationRunId(SCHEDULE_RUN_ID);
  assert.equal(scheduled?.trigger, "schedule", "基准：schedule 样本先确认能通过");
  assert.equal(typeof scheduled?.scheduledAt, "number");
  assert.deepEqual(Object.keys(scheduled as object).sort(), [
    "automationId",
    "scheduledAt",
    "trigger",
  ]);

  const manual = parseAutomationRunId(MANUAL_RUN_ID);
  assert.equal(manual?.trigger, "manual", "基准：manual 样本先确认能通过");
  assert.equal(
    Object.hasOwn(manual as object, "scheduledAt"),
    false,
    "manual 触发没有理论触发时间，caller 用 scheduledAt !== undefined 判断是否回填",
  );
  assert.deepEqual(Object.keys(manual as object).sort(), ["automationId", "trigger"]);
});

test("parseAutomationRunId 每次返回新对象，不共享同一个解析结果", () => {
  const first = parseAutomationRunId(MANUAL_RUN_ID);
  const second = parseAutomationRunId(MANUAL_RUN_ID);
  assert.deepEqual(first, second, "基准：同输入结果结构一致");
  assert.notEqual(first, second, "复用同一对象会让下游改动互相污染");
});

test("manual 段只认小写 manual: 前缀，后缀只判非空不校验 uuid 格式", () => {
  assert.equal(
    parseAutomationRunId(MANUAL_RUN_ID)?.trigger,
    "manual",
    "基准：合法 manual 样本先确认能通过",
  );

  assert.equal(parseAutomationRunId("auto-1:manual:x")?.trigger, "manual", "单字符后缀已满足非空");
  assert.equal(
    parseAutomationRunId("auto-1:manual:MANUAL:x")?.trigger,
    "manual",
    "后缀内容不校验格式，含冒号也照样算 manual",
  );
  assert.deepEqual(parseAutomationRunId("auto-1:manual:MANUAL:x"), {
    automationId: "auto-1",
    trigger: "manual",
  });

  assert.equal(parseAutomationRunId("auto-1:Manual:9f1a"), null, "前缀大小写敏感");
  assert.equal(parseAutomationRunId("auto-1:MANUAL:9f1a"), null);
  assert.equal(parseAutomationRunId("auto-1:manual:"), null, "空后缀不能算 manual");
  assert.equal(
    parseAutomationRunId("auto-1:manual"),
    null,
    "少了末尾冒号既不是 manual 也不是时间戳",
  );
});

test("automationId 只按第一个冒号切分，id 内含冒号就整体解析失败", () => {
  assert.deepEqual(
    parseAutomationRunId("a:manual:x"),
    { automationId: "a", trigger: "manual" },
    "基准：单冒号 automationId 先确认能通过",
  );

  assert.equal(
    parseAutomationRunId("a:b:manual:x"),
    null,
    "切分后余段变成 b:manual:x，两种格式都不匹配",
  );
  assert.equal(parseAutomationRunId("a:b:1700000000000"), null);
  assert.equal(
    parseAutomationRunId("auto-1:1700000000000:extra"),
    null,
    "多余段整体进数值解析，解析失败而不是截断出可用时间",
  );
});

test("负例：缺冒号、空段、空串都返回 null 而不是抛错", () => {
  assert.equal(
    parseAutomationRunId(SCHEDULE_RUN_ID)?.automationId,
    "auto-1",
    "基准：合法 runId 先确认能通过",
  );

  assert.equal(parseAutomationRunId(""), null);
  assert.equal(parseAutomationRunId("auto-1"), null, "没有冒号的裸 id 不是 runId");
  assert.equal(parseAutomationRunId(":"), null);
  assert.equal(parseAutomationRunId(":manual:x"), null, "空 automationId 段被首个冒号位置检查挡掉");
  assert.equal(parseAutomationRunId(":1700000000000"), null);
  assert.equal(
    parseAutomationRunId("auto-1:"),
    null,
    "空时间戳段被 Number(空串)=0 撞上正整数门槛挡掉",
  );
  assert.equal(parseAutomationRunId("auto-1:abc"), null);
  assert.equal(parseAutomationRunId("auto-1:NaN"), null);
});

test("schedule 时间戳要求正的 safe integer：0、负数、小数与越界都拒绝", () => {
  assert.equal(
    parseAutomationRunId(SCHEDULE_RUN_ID)?.scheduledAt,
    1_700_000_000_000,
    "基准：正常毫秒时间戳先确认能通过",
  );

  assert.equal(
    parseAutomationRunId("auto-1:1")?.scheduledAt,
    1,
    "格式层只看数值合法性，不判断是否近似未来",
  );
  assert.equal(
    parseAutomationRunId(`auto-1:${Number.MAX_SAFE_INTEGER}`)?.scheduledAt,
    Number.MAX_SAFE_INTEGER,
    "上限边界本身可用",
  );

  assert.equal(parseAutomationRunId("auto-1:0"), null, "0 既不是合法触发时间也用来表示缺省");
  assert.equal(parseAutomationRunId("auto-1:-0"), null);
  assert.equal(parseAutomationRunId("auto-1:-1"), null);
  assert.equal(parseAutomationRunId("auto-1:1.5"), null, "小数会被截断出伪时间，必须拒绝");
  assert.equal(
    parseAutomationRunId(`auto-1:${Number.MAX_SAFE_INTEGER + 1}`),
    null,
    "超出 safe integer 时精度已丢失，不能回填",
  );
  assert.equal(parseAutomationRunId("auto-1:Infinity"), null);
  assert.equal(parseAutomationRunId("auto-1:1e309"), null);
});

test("时间戳段走宽松数值字面量，比声明的十进制格式更宽", () => {
  assert.equal(
    parseAutomationRunId("auto-1:1700000000000")?.scheduledAt,
    1_700_000_000_000,
    "基准：十进制样本先确认能通过",
  );

  // 声明格式是十进制的 automationId:scheduledAt，实现按 Number() 解析，下列写法同样通过。
  assert.equal(parseAutomationRunId("auto-1:0x10")?.scheduledAt, 16);
  assert.equal(parseAutomationRunId("auto-1:0b101")?.scheduledAt, 5);
  assert.equal(parseAutomationRunId("auto-1:1e3")?.scheduledAt, 1000);
  assert.equal(parseAutomationRunId("auto-1:+1700000000000")?.scheduledAt, 1_700_000_000_000);
  assert.equal(parseAutomationRunId("auto-1: 1700000000000 ")?.scheduledAt, 1_700_000_000_000);
  assert.equal(
    parseAutomationRunId("auto-1:00012")?.scheduledAt,
    12,
    "前导零按十进制读，不退化成八进制",
  );
  assert.equal(parseAutomationRunId("auto-1:1_000"), null, "数字分隔符不被接受");
});

test("automationId 段不做 trim：空白也算字符，只有完全空段被拒", () => {
  assert.equal(
    parseAutomationRunId(SCHEDULE_RUN_ID)?.automationId,
    "auto-1",
    "基准：常规 id 先确认能通过",
  );

  assert.equal(
    parseAutomationRunId(" auto-1:1700000000000")?.automationId,
    " auto-1",
    "id 原样返回，不 trim，caller 的全等比较能挡住不匹配的关联",
  );
  assert.equal(parseAutomationRunId("auto-1 :manual:x")?.automationId, "auto-1 ");
  assert.equal(
    parseAutomationRunId("  :42")?.automationId,
    "  ",
    "纯空白段长度大于 0，因此被当成合法 id 通过",
  );
});

test("isAutomationCreateLimitError 主路径：字符串或 Error 消息含错误码都命中", () => {
  assert.equal(
    isAutomationCreateLimitError(AUTOMATION_CREATE_LIMIT_ERROR_CODE),
    true,
    "基准：错误码本身先确认能通过",
  );
  assert.equal(
    isAutomationCreateLimitError(`创建定时任务失败：${AUTOMATION_CREATE_LIMIT_ERROR_CODE}`),
    true,
    "码嵌在文案里也算命中",
  );
  assert.equal(isAutomationCreateLimitError(new Error(AUTOMATION_CREATE_LIMIT_ERROR_CODE)), true);
  assert.equal(
    isAutomationCreateLimitError(
      new Error(`limit reached (${AUTOMATION_CREATE_LIMIT_ERROR_CODE})`),
    ),
    true,
  );

  class LimitReachedError extends Error {}
  assert.equal(
    isAutomationCreateLimitError(new LimitReachedError(AUTOMATION_CREATE_LIMIT_ERROR_CODE)),
    true,
    "Error 子类按同一个 message 规则命中",
  );
  assert.equal(typeof isAutomationCreateLimitError(AUTOMATION_CREATE_LIMIT_ERROR_CODE), "boolean");
});

test("负例：只认字符串与 Error 实例，鸭子类型的 message 字段不算命中", () => {
  assert.equal(
    isAutomationCreateLimitError(new Error(AUTOMATION_CREATE_LIMIT_ERROR_CODE)),
    true,
    "基准：同结构的合法输入先确认能通过",
  );

  assert.equal(
    isAutomationCreateLimitError({ message: AUTOMATION_CREATE_LIMIT_ERROR_CODE }),
    false,
    "普通对象即使字段名叫 message 也走不到判定，跨进程还原的错误要用 Error 包一层",
  );
  assert.equal(
    isAutomationCreateLimitError({ message: AUTOMATION_CREATE_LIMIT_ERROR_CODE, name: "Error" }),
    false,
  );
  assert.equal(isAutomationCreateLimitError({ cause: AUTOMATION_CREATE_LIMIT_ERROR_CODE }), false);
  assert.equal(
    isAutomationCreateLimitError(
      Object.assign(new Error("普通失败"), { name: AUTOMATION_CREATE_LIMIT_ERROR_CODE }),
    ),
    false,
    "只匹配 message，name 里的码不算",
  );
  assert.equal(
    isAutomationCreateLimitError(AUTOMATION_CREATE_LIMIT_ERROR_CODE.toLowerCase()),
    false,
    "子串匹配大小写敏感",
  );
  assert.equal(
    isAutomationCreateLimitError("AUTOMATION_CREATE_LIMIT"),
    false,
    "前缀同名但少了后缀，不能算上限命中",
  );
});

test("负例：任意非字符串非 Error 入参都返回 false 且不抛错", () => {
  assert.equal(
    isAutomationCreateLimitError(AUTOMATION_CREATE_LIMIT_ERROR_CODE),
    true,
    "基准：合法入参先确认能通过",
  );

  for (const sample of [
    "",
    " ",
    new TypeError("nope"),
    new Error(""),
    null,
    undefined,
    0,
    20,
    {},
    [],
    () => AUTOMATION_CREATE_LIMIT_ERROR_CODE,
    Symbol("AUTOMATION_CREATE_LIMIT_REACHED"),
  ]) {
    assert.equal(
      isAutomationCreateLimitError(sample),
      false,
      `入参 ${String(sample)} 不算上限命中，也不能让判定抛错`,
    );
  }
});
