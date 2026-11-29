import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  GLM_QUOTA_BANNER_BUSINESS_CODES,
  START_PLAN_BUSY_AUTO_RETRY_EXHAUSTED_MESSAGE,
  SUSPICIOUS_EMPTY_MODEL_RESULT_MESSAGE,
  getProviderBusinessErrorMessageId,
  getProviderBusinessErrorUiAction,
  isProviderBusinessErrorCode,
  isSuspiciousEmptyModelResultMessage,
  resolveGlmQuotaBannerBusinessCode,
  resolveOffPeakTicketExpiredBusinessCode,
  resolveStartPlanConcurrentLimitBannerReason,
  resolveStartPlanConcurrentLimitBusinessCode,
  resolveStartPlanQuotaExhaustedBusinessCode,
} from "../src/lib/providerBusinessError.js";

/**
 * 业务错误码决策表（ChatErrorBanner 的输入侧契约）。
 *
 * 这个模块决定三件事：横幅显示哪条文案、给用户哪个恢复动作、旧链路只有包装码时能不能
 * 反推出真实业务码。三者都靠字符串匹配，边界很容易被无声改坏——匹配放宽会误伤其他
 * provider 的同名错误，匹配收紧则横幅把上游原文怼给用户。所以这里钉的是匹配口径本身：
 * 白名单精确相等（不 trim）、数值码优先于文案兜底、包装码白名单是兜底的前提。
 */

const PROVIDER_BUSINESS_CODES = [
  "1006",
  "1005",
  "3006",
  "3001",
  "3007",
  "3008",
  "3009",
  "3010",
  "3002",
  "3102",
  "2007",
  "429",
] as const;

test("白名单是精确相等：12 个业务码命中，GLM 额度码与其他码不命中", () => {
  for (const code of PROVIDER_BUSINESS_CODES) {
    assert.equal(isProviderBusinessErrorCode(code), true, code);
  }
  for (const code of ["1308", "1312", "1321", "3005", "0", "1005.0"]) {
    assert.equal(isProviderBusinessErrorCode(code), false, code);
  }
});

test("白名单不做 trim 与前后缀容错：空值、空白填充、带尾字符一律不命中", () => {
  assert.equal(isProviderBusinessErrorCode("1005"), true);
  assert.equal(isProviderBusinessErrorCode(undefined), false);
  assert.equal(isProviderBusinessErrorCode(""), false);
  assert.equal(isProviderBusinessErrorCode(" 1005 "), false);
  assert.equal(isProviderBusinessErrorCode("1005 "), false);
  assert.equal(isProviderBusinessErrorCode("1005\n"), false);
  assert.equal(isProviderBusinessErrorCode("429x"), false);
});

test("消息 id 逐码可推导：白名单码一律映射到 quin.error.providerBusiness.<code>，其余为 undefined", () => {
  for (const code of PROVIDER_BUSINESS_CODES) {
    assert.equal(
      getProviderBusinessErrorMessageId(code),
      `quin.error.providerBusiness.${code}`,
      code,
    );
  }
  assert.equal(getProviderBusinessErrorMessageId("1312"), undefined);
  assert.equal(getProviderBusinessErrorMessageId(" 1005 "), undefined);
  assert.equal(getProviderBusinessErrorMessageId(""), undefined);
  assert.equal(getProviderBusinessErrorMessageId(undefined), undefined);
});

test("每个消息 id 在 zh-CN 与 en-US 语言包里都有文案：缺 key 时横幅会露出裸 key", () => {
  const zhCn = readFileSync(new URL("../src/i18n/locales/zh-CN.ts", import.meta.url), "utf8");
  const enUs = readFileSync(new URL("../src/i18n/locales/en-US.ts", import.meta.url), "utf8");
  // 请求安全校验（3007）的文案由 request-security-edition 提供，locales 里以 spread 合入，
  // 所以字面量检查要把那份来源一起算进来。
  const securityMessages = readFileSync(
    new URL("../src/request-security-edition/messages.ts", import.meta.url),
    "utf8",
  );
  for (const code of PROVIDER_BUSINESS_CODES) {
    const key = `"quin.error.providerBusiness.${code}"`;
    assert.equal(
      zhCn.includes(key) || securityMessages.includes(key),
      true,
      `zh-CN 缺少 ${key}`,
    );
    assert.equal(
      enUs.includes(key) || securityMessages.includes(key),
      true,
      `en-US 缺少 ${key}`,
    );
  }
});

test("恢复动作表：可恢复的码各给一个动作，3001/3007/3102 明确无动作", () => {
  const expected: Record<string, string | null> = {
    "1006": "login",
    "1005": "refresh-quota",
    "3006": "switch-model",
    "3008": "upgrade",
    "3009": "upgrade",
    "3010": "upgrade",
    "3002": "retry-later",
    "2007": "retry-later",
    "429": "retry-later",
    "3001": null,
    "3007": null,
    "3102": null,
  };
  for (const [code, action] of Object.entries(expected)) {
    assert.equal(getProviderBusinessErrorUiAction(code), action, code);
  }
});

test("未收录码的恢复动作为 null：与收录但无动作同值，只能靠消息 id 区分", () => {
  assert.equal(getProviderBusinessErrorUiAction("1312"), null);
  assert.equal(getProviderBusinessErrorUiAction(" 1005 "), null);
  assert.equal(getProviderBusinessErrorUiAction(""), null);
  assert.equal(getProviderBusinessErrorUiAction(undefined), null);
  // 收录但无动作的码同样返回 null，这正是上面「靠消息 id 区分」的依据。
  assert.equal(getProviderBusinessErrorUiAction("3102"), null);
  assert.notEqual(getProviderBusinessErrorMessageId("3102"), undefined);
});

test("Start Plan 配额耗尽：外层 1005 直接命中，文案无关紧要", () => {
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("1005", undefined), "1005");
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("1005", ""), "1005");
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("1005", "totally unrelated"), "1005");
});

test("配额耗尽兜底：包装码 + 配额文案的全部组合都还原成 1005", () => {
  const wrapperCodes = ["PROVIDER_BUSINESS_ERROR", "SEND_FAILED", "unknown_error"];
  const messages = ["exceed limit", "exceed quota limit", "quota exceeded"];
  for (const code of wrapperCodes) {
    for (const message of messages) {
      assert.equal(
        resolveStartPlanQuotaExhaustedBusinessCode(code, message),
        "1005",
        `${code} / ${message}`,
      );
    }
  }
  // 无外层码时同样兜底；外层码两侧空白会被 trim 后参与判定。
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode(undefined, "quota exceeded"), "1005");
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("", "exceed limit"), "1005");
  assert.equal(
    resolveStartPlanQuotaExhaustedBusinessCode(" unknown_error ", "exceed limit"),
    "1005",
  );
});

test("配额兜底不越界：非包装码 + 配额文案不判 1005（MODEL_RATE_LIMITED 只属于并发包装集）", () => {
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("unknown_error", "exceed limit"), "1005");
  for (const code of ["unknown", "1006", "3008", "3102", "MODEL_RATE_LIMITED", "1005 "]) {
    assert.equal(resolveStartPlanQuotaExhaustedBusinessCode(code, "exceed limit"), undefined, code);
  }
});

test("配额关键词是连续子串且大小写不敏感：内部多余空白即漏判", () => {
  assert.equal(
    resolveStartPlanQuotaExhaustedBusinessCode("unknown_error", "EXCEED QUOTA LIMIT AT 10:00"),
    "1005",
  );
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode(undefined, "  exceed limit  "), "1005");
  assert.equal(
    resolveStartPlanQuotaExhaustedBusinessCode("SEND_FAILED", "quota  exceeded"),
    undefined,
  );
  assert.equal(
    resolveStartPlanQuotaExhaustedBusinessCode("SEND_FAILED", "  quota   exceeded  "),
    undefined,
  );
  assert.equal(
    resolveStartPlanQuotaExhaustedBusinessCode("PROVIDER_BUSINESS_ERROR", "Exceeded quota limit"),
    undefined,
  );
});

test("配额兜底要求文案非空：空文案与未定义文案都不成立", () => {
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("unknown_error", ""), undefined);
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("unknown_error", undefined), undefined);
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("unknown_error", "   "), undefined);
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode(undefined, "no quota here"), undefined);
});

test("并发限制：3008/3009/3010 直接命中，数值码优先于并发文案", () => {
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("3008", undefined), "3008");
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("3009", undefined), "3009");
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("3010", undefined), "3010");
  assert.equal(
    resolveStartPlanConcurrentLimitBusinessCode("3010", "not concurrent at all"),
    "3010",
  );
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("3008", "model concurrency"), "3008");
});

test("并发兜底分流：模型级文案归 3009，系统级归 3008（不把模型级降级成阻断型 3008）", () => {
  const wrapperCodes = [
    "PROVIDER_BUSINESS_ERROR",
    "SEND_FAILED",
    "unknown_error",
    "MODEL_RATE_LIMITED",
  ];
  for (const code of wrapperCodes) {
    assert.equal(
      resolveStartPlanConcurrentLimitBusinessCode(code, "model concurrency limit exceeded"),
      "3009",
      code,
    );
    assert.equal(
      resolveStartPlanConcurrentLimitBusinessCode(code, "concurrency limit exceeded"),
      "3008",
      code,
    );
  }
  for (const message of [
    "模型并发上限",
    "MODEL并发",
    "concurrency in model",
    "models concurrency",
  ]) {
    assert.equal(
      resolveStartPlanConcurrentLimitBusinessCode("unknown_error", message),
      "3009",
      message,
    );
  }
  // 只要正文里出现 model（大小写不敏感）就算模型级，MODEL 大写的报文同样归 3009。
  assert.equal(
    resolveStartPlanConcurrentLimitBusinessCode(undefined, "MODEL CONCURRENCY LIMIT EXCEEDED"),
    "3009",
  );
  for (const message of ["并发上限", "concurrency", "CONCURRENCY LIMIT EXCEEDED"]) {
    assert.equal(resolveStartPlanConcurrentLimitBusinessCode(undefined, message), "3008", message);
  }
});

test("并发兜底不越界：非包装码或没有并发关键词都不判并发错误", () => {
  assert.equal(
    resolveStartPlanConcurrentLimitBusinessCode("unknown_error", "model concurrency"),
    "3009",
  );
  for (const code of ["unknown", "1005", "1006", "3102", "3010 "]) {
    assert.equal(
      resolveStartPlanConcurrentLimitBusinessCode(code, "model concurrency limit"),
      undefined,
      code,
    );
  }
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("unknown_error", "模型已满"), undefined);
  assert.equal(
    resolveStartPlanConcurrentLimitBusinessCode("unknown_error", "model limit"),
    undefined,
  );
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("unknown_error", undefined), undefined);
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("unknown_error", "   "), undefined);
});

test("并发兜底把空外层码视为无码：空字符串与两侧空白同样走兜底", () => {
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("", "model concurrency"), "3009");
  assert.equal(
    resolveStartPlanConcurrentLimitBusinessCode(" unknown_error ", "model concurrency"),
    "3009",
  );
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode(undefined, "并发"), "3008");
});

test("恢复横幅原因有且只有两种取值：精确等于重试耗尽文案才是 retry-exhausted-busy", () => {
  assert.equal(
    resolveStartPlanConcurrentLimitBannerReason(START_PLAN_BUSY_AUTO_RETRY_EXHAUSTED_MESSAGE),
    "retry-exhausted-busy",
  );
  assert.equal(
    resolveStartPlanConcurrentLimitBannerReason(
      `\t${START_PLAN_BUSY_AUTO_RETRY_EXHAUSTED_MESSAGE}\n`,
    ),
    "retry-exhausted-busy",
  );
  assert.equal(resolveStartPlanConcurrentLimitBannerReason(""), "initial-busy");
  assert.equal(resolveStartPlanConcurrentLimitBannerReason("   "), "initial-busy");
  assert.equal(resolveStartPlanConcurrentLimitBannerReason(undefined), "initial-busy");
  assert.equal(resolveStartPlanConcurrentLimitBannerReason("其他未知文案"), "initial-busy");
  // 大小写与尾部追加都会破坏精确相等，退回默认值。
  assert.equal(
    resolveStartPlanConcurrentLimitBannerReason(
      START_PLAN_BUSY_AUTO_RETRY_EXHAUSTED_MESSAGE.toLowerCase(),
    ),
    "initial-busy",
  );
  assert.equal(
    resolveStartPlanConcurrentLimitBannerReason(`${START_PLAN_BUSY_AUTO_RETRY_EXHAUSTED_MESSAGE}.`),
    "initial-busy",
  );
});

test("GLM 额度码：数组内每个码自映射，1312 留空且区间外码不命中", () => {
  assert.deepEqual(
    [...GLM_QUOTA_BANNER_BUSINESS_CODES],
    [
      "1308",
      "1309",
      "1310",
      "1311",
      "1313",
      "1314",
      "1315",
      "1316",
      "1317",
      "1318",
      "1319",
      "1320",
      "1321",
    ],
  );
  for (const code of GLM_QUOTA_BANNER_BUSINESS_CODES) {
    assert.equal(resolveGlmQuotaBannerBusinessCode(code), code, code);
  }
  assert.equal(resolveGlmQuotaBannerBusinessCode("1312"), undefined);
  assert.equal(resolveGlmQuotaBannerBusinessCode("1307"), undefined);
  assert.equal(resolveGlmQuotaBannerBusinessCode("1322"), undefined);
  assert.equal(resolveGlmQuotaBannerBusinessCode("1311x"), undefined);
});

test("GLM 额度码会 trim 两侧空白：与业务码白名单的精确口径不同", () => {
  assert.equal(resolveGlmQuotaBannerBusinessCode(" 1308 "), "1308");
  assert.equal(resolveGlmQuotaBannerBusinessCode("1321 "), "1321");
  assert.equal(resolveGlmQuotaBannerBusinessCode("1308\n"), "1308");
  assert.equal(resolveGlmQuotaBannerBusinessCode(""), undefined);
  assert.equal(resolveGlmQuotaBannerBusinessCode("   "), undefined);
  assert.equal(resolveGlmQuotaBannerBusinessCode(undefined), undefined);
});

test("GLM 额度码与提供方业务码互不相交：升级入口不会被业务码横幅盖住", () => {
  for (const code of GLM_QUOTA_BANNER_BUSINESS_CODES) {
    assert.equal(isProviderBusinessErrorCode(code), false, code);
    assert.equal(getProviderBusinessErrorMessageId(code), undefined, code);
    assert.equal(getProviderBusinessErrorUiAction(code), null, code);
  }
});

test("闲时票据：3102 带两侧空白仍命中，且不依赖文案", () => {
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("3102", undefined), "3102");
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("3102", ""), "3102");
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("3102", "whatever"), "3102");
  assert.equal(resolveOffPeakTicketExpiredBusinessCode(" 3102 ", undefined), "3102");
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("3102 ", undefined), "3102");
});

test("闲时票据兜底靠稳定标记：任意外层码 + 含 off-peak-ticket-expired 的原文都归 3102", () => {
  const marker = "off-peak-ticket-expired";
  assert.equal(resolveOffPeakTicketExpiredBusinessCode(undefined, marker), "3102");
  assert.equal(
    resolveOffPeakTicketExpiredBusinessCode(undefined, `${marker}: upstream raw text`),
    "3102",
  );
  assert.equal(
    resolveOffPeakTicketExpiredBusinessCode(undefined, `prefix ${marker} suffix`),
    "3102",
  );
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("PROVIDER_BUSINESS_ERROR", marker), "3102");
  // 外层码即使不认识，标记仍然优先。
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("9999", marker), "3102");
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("1005", `${marker}: x`), "3102");
});

test("闲时票据兜底不吃上游原文：没有稳定标记（含大小写变体）就不命中", () => {
  assert.equal(
    resolveOffPeakTicketExpiredBusinessCode(
      "PROVIDER_BUSINESS_ERROR",
      "off peak ticket is invaliad or expired",
    ),
    undefined,
  );
  assert.equal(
    resolveOffPeakTicketExpiredBusinessCode("9999", "OFF-PEAK-TICKET-EXPIRED: x"),
    undefined,
  );
  assert.equal(resolveOffPeakTicketExpiredBusinessCode(undefined, "ticket expired"), undefined);
  assert.equal(resolveOffPeakTicketExpiredBusinessCode(undefined, undefined), undefined);
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("", undefined), undefined);
  assert.equal(resolveOffPeakTicketExpiredBusinessCode("3006", "model unavailable"), undefined);
});

test("空模型结果文案：常量自洽，前后缀包裹的文案同样命中", () => {
  assert.equal(isSuspiciousEmptyModelResultMessage(SUSPICIOUS_EMPTY_MODEL_RESULT_MESSAGE), true);
  assert.equal(
    isSuspiciousEmptyModelResultMessage(`prefix ${SUSPICIOUS_EMPTY_MODEL_RESULT_MESSAGE} suffix`),
    true,
  );
  assert.equal(isSuspiciousEmptyModelResultMessage("Model returned no text"), true);
  assert.equal(isSuspiciousEmptyModelResultMessage("Model returned no text."), true);
});

test("空模型结果文案大小写敏感且要求非空：小写变体与空值都不命中", () => {
  assert.equal(isSuspiciousEmptyModelResultMessage("Model returned no text"), true);
  assert.equal(isSuspiciousEmptyModelResultMessage("model returned no text"), false);
  assert.equal(isSuspiciousEmptyModelResultMessage("model returned no TEXT"), false);
  assert.equal(isSuspiciousEmptyModelResultMessage("Model returned no"), false);
  assert.equal(isSuspiciousEmptyModelResultMessage(""), false);
  assert.equal(isSuspiciousEmptyModelResultMessage("   "), false);
  assert.equal(isSuspiciousEmptyModelResultMessage(undefined), false);
});

test("数值码分支要求完全相等：带空白的 1005 / 3010 不被识别（当前实现口径）", () => {
  // 合法基准：不带空白的同结构输入能通过。
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode("1005", undefined), "1005");
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode("3010", undefined), "3010");
  // 数值码两侧空白：既不满足数值分支的相等判定，trim 后的码也不在包装码集合里，只能落空。
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode(" 1005 ", undefined), undefined);
  assert.equal(resolveStartPlanQuotaExhaustedBusinessCode(" 1005 ", "exceed limit"), undefined);
  assert.equal(resolveStartPlanConcurrentLimitBusinessCode(" 3010 ", undefined), undefined);
  assert.equal(
    resolveStartPlanConcurrentLimitBusinessCode(" 3010 ", "model concurrency"),
    undefined,
  );
});
