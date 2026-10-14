import assert from "node:assert/strict";
import test from "node:test";
import {
  onboardingRecordEntrySchema,
  onboardingRecordFileSchema,
} from "../src/onboardingRecord.js";

/**
 * 引导记录（FR-3.6 / FR-18.M7 的首次运行询问结果落盘）。
 *
 * 这个文件是**已存在用户盘上的**（`~/.luan/v2/onboarding-record.json`），
 * 所以最关键的不变量是**向后兼容**：新加的字段必须是可选的，
 * 否则旧文件整份校验失败 → 老用户被重新推进引导流程。
 * 这一条比"新字段能写进去"重要得多，所以它排在第一个用例。
 */

function legacyEntry(overrides: Record<string, unknown> = {}) {
  return {
    completedAt: "2026-01-02T03:04:05.000Z",
    interfaceMode: "office",
    memoryEnabled: true,
    occupation: "developer",
    proactiveSuggestionsEnabled: false,
    uploadState: "pending",
    userId: null,
    ...overrides,
  };
}

test("向后兼容：没有 telemetryEnabled 的旧记录仍然合法（不能让老用户重进引导）", () => {
  const parsed = onboardingRecordEntrySchema.safeParse(legacyEntry());
  assert.equal(parsed.success, true);
  // 缺省即"没问过"，与 null（问了但被跳过）不是一回事。
  assert.equal(parsed.success ? parsed.data.telemetryEnabled : "x", undefined);
});

test("旧文件整份仍可解析（entries 数组里的旧条目不会被拦下）", () => {
  const parsed = onboardingRecordFileSchema.safeParse({
    deviceMid: "device-1",
    entries: [legacyEntry(), legacyEntry({ userId: "u1" })],
    version: 1,
  });
  assert.equal(parsed.success, true);
});

test("新字段三态各自的意义都成立：true / false / null", () => {
  for (const value of [true, false, null]) {
    const parsed = onboardingRecordEntrySchema.safeParse(legacyEntry({ telemetryEnabled: value }));
    assert.equal(parsed.success, true, String(value));
    assert.equal(parsed.success ? parsed.data.telemetryEnabled : "x", value);
  }
});

test("负例：telemetryEnabled 只接受布尔或 null（字符串与数字都不是合法答案）", () => {
  for (const bad of ["true", 1, {}, []]) {
    assert.equal(
      onboardingRecordEntrySchema.safeParse(legacyEntry({ telemetryEnabled: bad })).success,
      false,
      JSON.stringify(bad),
    );
  }
});

test("现有字段的约束没被这次改动放松（记忆/建议仍是必填可空）", () => {
  const { memoryEnabled: _m, ...withoutMemory } = legacyEntry();
  assert.equal(onboardingRecordEntrySchema.safeParse(withoutMemory).success, false);
  const { proactiveSuggestionsEnabled: _p, ...withoutSuggestions } = legacyEntry();
  assert.equal(onboardingRecordEntrySchema.safeParse(withoutSuggestions).success, false);
  // null 是合法值（表示该页被跳过），不是"缺失"。
  assert.equal(
    onboardingRecordEntrySchema.safeParse(
      legacyEntry({ memoryEnabled: null, proactiveSuggestionsEnabled: null }),
    ).success,
    true,
  );
});

test("文件级 schema：version 必须是字面量 1，deviceMid 非空，entries 是数组", () => {
  const base = { deviceMid: "d", entries: [], version: 1 };
  assert.equal(onboardingRecordFileSchema.safeParse(base).success, true);
  assert.equal(onboardingRecordFileSchema.safeParse({ ...base, version: 2 }).success, false);
  assert.equal(onboardingRecordFileSchema.safeParse({ ...base, deviceMid: "" }).success, false);
  assert.equal(onboardingRecordFileSchema.safeParse({ ...base, entries: {} }).success, false);
});

test("完成时间不可为空串（它是判断引导是否真的走完的依据）", () => {
  assert.equal(
    onboardingRecordEntrySchema.safeParse(legacyEntry({ completedAt: "" })).success,
    false,
  );
});
