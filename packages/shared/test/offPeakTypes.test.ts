import assert from "node:assert/strict";
import test from "node:test";

import {
  OFF_PEAK_PROVIDER_IDS,
  OFF_PEAK_TERMINAL_STATUSES,
  OFF_PEAK_TICKET_EXPIRED_MARKER,
  isOffPeakTerminalStatus,
  isOffPeakTicketExpiredError,
  resolveOffPeakProviderId,
} from "../src/off-peak-types.js";

/**
 * 闲时任务领域类型模块（`off-peak-types.ts`）上真正有运行时行为的契约。
 *
 * 文件里绝大多数名字是纯类型（`QuinOffPeakTaskStatus`/`QuinOffPeakTask`/两个判别联合等），
 * 编译后不留值；能被执行的部分只有三类：
 *
 * 1. **终态判定**（`OFF_PEAK_TERMINAL_STATUSES` + `isOffPeakTerminalStatus`）：状态机「终态不可逆出」
 *    的唯一判据，判错会让任务被重新拉回派发管道，或让迟到回写覆盖用户已取消的行。
 * 2. **provider id 解析**（`OFF_PEAK_PROVIDER_IDS` + `resolveOffPeakProviderId`）：Provider 与账号 Family
 *    同身份，映射错了就是跨 Family 静默迁移到别人的额度上。
 * 3. **票据过期标记**（`OFF_PEAK_TICKET_EXPIRED_MARKER` + `isOffPeakTicketExpiredError`）：跨进程只能靠
 *    错误文本传递，标记值与大小写敏感性同时决定 host 是「重取号续跑」还是「落 failed」，改动即断链。
 *
 * 断言只覆盖上述运行时行为，类型声明本身（字段可选性、联合成员）不在断言范围内。
 */

/** 适配层实际落到 turn 错误文本里的形状：`标记 + ": " + 上游原文`（见 quin-cli offpeak-retry.ts）。 */
const TICKET_EXPIRED_MESSAGE = `${OFF_PEAK_TICKET_EXPIRED_MARKER}: up peak ticket is invalid or expired`;

/** 上游 3102 的原始文案（不含标记）：Host 只认标记，认不出原文。 */
const UPSTREAM_3102_TEXT = "up peak ticket is invalid or expired";

/** 宽化入参：类型上不该出现的取值，运行时也必须给出确定答案而不是抛。 */
function checkTerminal(value: unknown): boolean {
  return isOffPeakTerminalStatus(value as Parameters<typeof isOffPeakTerminalStatus>[0]);
}

/** 宽化 Family 入参：验证解析函数在运行时不校验键。 */
function resolveUnknownFamily(value: unknown): string | undefined {
  return resolveOffPeakProviderId(value as Parameters<typeof resolveOffPeakProviderId>[0]);
}

test("运行时导出面只有七个值成员，领域类型与判别联合都只是类型", async () => {
  const moduleNamespace = (await import("../src/off-peak-types.js")) as unknown as Record<
    string,
    unknown
  >;

  assert.deepEqual(Object.keys(moduleNamespace).sort(), [
    "OFF_PEAK_PROVIDER_IDS",
    "OFF_PEAK_TERMINAL_STATUSES",
    "OFF_PEAK_TICKET_EXPIRED_MARKER",
    "isOffPeakTerminalStatus",
    "isOffPeakTicketExpiredCode",
    "isOffPeakTicketExpiredError",
    "resolveOffPeakProviderId",
  ]);

  for (const typeOnlyName of [
    "QuinOffPeakTaskStatus",
    "QuinOffPeakTask",
    "QuinOffPeakTaskCreateParams",
    "OffPeakCodingPlanKind",
    "OffPeakCodingPlanSupport",
    "OffPeakCodingPlanUnsupportedReason",
    "OffPeakTakeNumberAvailability",
    "OffPeakTaskTicketInitialState",
    "OffPeakTaskCreateFailureStage",
    "OffPeakTaskCreateErrorCategory",
    "OffPeakTaskCreateResult",
  ]) {
    assert.equal(
      Object.hasOwn(moduleNamespace, typeOnlyName),
      false,
      `「${typeOnlyName}」是纯类型导出，运行时不该出现同名值，消费者只能用 import type 引入`,
    );
  }
});

test("终态集合固化三个不可逆终态，集合内每个成员判定都为 true", () => {
  assert.deepEqual([...OFF_PEAK_TERMINAL_STATUSES], ["completed", "failed", "cancelled"]);

  for (const status of OFF_PEAK_TERMINAL_STATUSES) {
    assert.equal(
      isOffPeakTerminalStatus(status),
      true,
      `「${status}」在终态集合里，判定必须为 true`,
    );
  }
  assert.equal(
    typeof isOffPeakTerminalStatus("completed"),
    "boolean",
    "调用方直接 if，必须是严格布尔",
  );
});

test("三个非终态与服务端票据轴的状态名都不算终态", () => {
  assert.equal(
    isOffPeakTerminalStatus("completed"),
    true,
    "基准：同结构的合法终态样本先确认能通过",
  );

  for (const status of ["queued", "paused", "running"] as const) {
    assert.equal(
      isOffPeakTerminalStatus(status),
      false,
      `「${status}」是客户端执行态的非终态，判成终态会让任务提前停止派发`,
    );
  }

  // 服务端准入轴是 queued/ready/active/expired/settled/not_found，与客户端执行态是两条轴。
  // 「expired」「settled」只是票据态：票据废票后任务本身仍在续跑，不能被当成不可逆终态。
  for (const ticketState of ["ready", "active", "expired", "settled", "not_found"]) {
    assert.equal(checkTerminal(ticketState), false, `服务端票据态「${ticketState}」不是客户端终态`);
  }
});

test("终态判定是精确成员匹配：不做大小写或空白归一化，非字符串一律 false 不抛", () => {
  assert.equal(
    isOffPeakTerminalStatus("cancelled"),
    true,
    "基准：同结构的合法终态样本先确认能通过",
  );

  for (const variant of ["Completed", "COMPLETED", "completed ", " completed", "cancelledx"]) {
    assert.equal(
      checkTerminal(variant),
      false,
      `「${variant}」不是精确终态字面值，持久层脏值不能被宽容成终态`,
    );
  }

  for (const notAString of [undefined, null, 0, false, {}, ["completed"]]) {
    assert.equal(
      checkTerminal(notAString),
      false,
      "终态判定是数组成员匹配，非字符串入参不得抛异常（跨进程读回脏值时不许炸）",
    );
  }
});

test("两个 provider id 是固定字面值，按 Family 一一解析且互不相等", () => {
  assert.deepEqual(
    { ...OFF_PEAK_PROVIDER_IDS },
    {
      zai: "account:zai-offpeak-idle-plan",
      bigmodel: "account:bigmodel-offpeak-idle-plan",
    },
  );
  assert.deepEqual(Object.keys(OFF_PEAK_PROVIDER_IDS).sort(), ["bigmodel", "zai"]);

  assert.equal(resolveOffPeakProviderId("zai"), OFF_PEAK_PROVIDER_IDS.zai);
  assert.equal(resolveOffPeakProviderId("bigmodel"), OFF_PEAK_PROVIDER_IDS.bigmodel);

  // UI 侧用 Object.values 建集合识别闲时选择，两个 Family 的值必须唯一，否则会串 Family。
  assert.equal(new Set(Object.values(OFF_PEAK_PROVIDER_IDS)).size, 2);
  for (const providerId of Object.values(OFF_PEAK_PROVIDER_IDS)) {
    assert.equal(
      providerId.startsWith("account:"),
      true,
      "闲时 Provider 是账号级 provider id，不是 URL",
    );
    assert.equal(providerId.includes("offpeak"), true);
  }
});

test("provider id 只按 Family 区分：Team Plan 不单独占一条 id，未登记的 Family 解析为 undefined", () => {
  assert.equal(
    resolveOffPeakProviderId("zai"),
    "account:zai-offpeak-idle-plan",
    "基准：同结构的合法 Family 先确认能通过",
  );

  // zai-team / bigmodel-team 是 Coding Plan kind 维度，Family 仍是 zai / bigmodel。
  assert.equal(Object.hasOwn(OFF_PEAK_PROVIDER_IDS, "zai-team"), false);
  assert.equal(Object.hasOwn(OFF_PEAK_PROVIDER_IDS, "bigmodel-team"), false);
  assert.equal(resolveUnknownFamily("zai-team"), undefined, "解析函数在运行时不校验键");
  assert.equal(resolveUnknownFamily("unknown"), undefined);
});

test("票据过期标记是与 CLI 适配层同值的稳定字面值，不含大小写或空白变体", () => {
  assert.equal(OFF_PEAK_TICKET_EXPIRED_MARKER, "off-peak-ticket-expired");

  // 匹配用 includes 且区分大小写，标记本身必须已是全小写、无空白的单一 token，
  // 任何形态变化都会让 host 与 renderer 两侧同时认不出（跨包只靠文本，没有版本协商）。
  assert.match(OFF_PEAK_TICKET_EXPIRED_MARKER, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.equal(OFF_PEAK_TICKET_EXPIRED_MARKER, OFF_PEAK_TICKET_EXPIRED_MARKER.toLowerCase());
  assert.equal(OFF_PEAK_TICKET_EXPIRED_MARKER.trim(), OFF_PEAK_TICKET_EXPIRED_MARKER);
});

test("票据过期判定主路径：裸标记与适配层拼接的标记加原文形态都被认定", () => {
  assert.equal(
    isOffPeakTicketExpiredError(OFF_PEAK_TICKET_EXPIRED_MARKER),
    true,
    "基准：裸标记先确认能通过",
  );
  assert.equal(isOffPeakTicketExpiredError(TICKET_EXPIRED_MESSAGE), true);

  const fullTurnError = `Error: ${TICKET_EXPIRED_MESSAGE}\n    at run (file:///agent/quin.cjs:1:1)`;
  assert.equal(
    isOffPeakTicketExpiredError(fullTurnError),
    true,
    "标记嵌在整段 turn 错误文本中间也要认，位置不敏感",
  );
  assert.equal(isOffPeakTicketExpiredError(`预处理失败: ${TICKET_EXPIRED_MESSAGE}`), true);
  assert.equal(
    typeof isOffPeakTicketExpiredError(TICKET_EXPIRED_MESSAGE),
    "boolean",
    "调用方直接 if，不能返回 undefined 或原字符串",
  );
});

test("票据过期判定的负例：上游原文、大小写与分隔符变体、空值都不算过期", () => {
  assert.equal(
    isOffPeakTicketExpiredError(TICKET_EXPIRED_MESSAGE),
    true,
    "基准：同结构的合法样本先确认能通过",
  );

  assert.equal(
    isOffPeakTicketExpiredError(UPSTREAM_3102_TEXT),
    false,
    "上游 3102 原文不含标记，Host 不解析上游文案：没有标记就走普通失败",
  );
  assert.equal(isOffPeakTicketExpiredError(OFF_PEAK_TICKET_EXPIRED_MARKER.toUpperCase()), false);
  assert.equal(isOffPeakTicketExpiredError("off-peak-ticket-expire"), false);
  assert.equal(isOffPeakTicketExpiredError("offpeak-ticket-expired"), false);
  assert.equal(isOffPeakTicketExpiredError("off_peak_ticket_expired"), false);
  assert.equal(isOffPeakTicketExpiredError("off peak ticket expired"), false);
  assert.equal(isOffPeakTicketExpiredError(""), false, "空串=没有错误文本");
  assert.equal(isOffPeakTicketExpiredError(undefined), false, "未传错误文本不能当成过期");
  assert.equal(
    isOffPeakTicketExpiredError(null as unknown as string),
    false,
    "持久层读回 NULL 的错误列不能当成过期",
  );
});

test("票据过期判定不兜底非字符串：数字业务码直接传进来会抛 TypeError", () => {
  assert.equal(isOffPeakTicketExpiredError(undefined), false, "基准：缺省错误文本是合法入参");

  assert.throws(
    () => isOffPeakTicketExpiredError(3102 as unknown as string),
    TypeError,
    "函数只对 nullish 短路，不做类型归一化；调用方必须自己 String() 转换后再判",
  );
});
