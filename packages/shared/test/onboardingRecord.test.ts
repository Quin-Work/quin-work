import assert from "node:assert/strict";
import test from "node:test";
import {
  onboardingRecordEntrySchema,
  onboardingRecordFileSchema,
} from "../src/onboardingRecord.js";

/**
 * 引导记录（FR-18.M7 的首次运行询问结果落盘）。
 *
 * 这个文件是**已存在用户盘上的**（`~/.quin/v2/onboarding-record.json`），
 * 所以最关键的不变量是**向后兼容**：新增字段必须是可选的，否则旧文件整份校验失败
 * → 老用户被重新推进引导流程。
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
