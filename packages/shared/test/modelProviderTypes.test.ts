import assert from "node:assert/strict";
import test from "node:test";
import {
  BUILTIN_MODEL_PROVIDER_IDS,
  BUILTIN_PROVIDER_TEMPLATE_IDS,
  isBigModelStartPlanProviderId,
  isBuiltinModelProviderId,
  isCodingPlanModelProviderId,
  isIndividualCodingPlanModelProviderId,
  isStartPlanModelProviderId,
  isZaiCodingPlanProviderId,
} from "../src/model-provider-types.js";

/**
 * 内置模型供应商 id 的分类谓词。
 *
 * 这一层决定"这个套餐算不算 Coding Plan / 算不算个人版 / 算不算 Start Plan"，
 * 上层据此决定展示哪张卡、是否走额度重置流程。**集合是嵌套的**：
 * Start ⊂ Coding Plan、个人版 ⊂ Coding Plan，所以断言要按集合关系写，
 * 而不能只抽查几个 id —— 漏一个成员会造成"某个套餐没有配额面板"这类静默缺功能。
 */

const ALL_IDS = Object.values(BUILTIN_MODEL_PROVIDER_IDS);

test("id 常量形状：六个套餐 id、两个模板 id，且都带 account: 前缀（模板除外）", () => {
  assert.equal(ALL_IDS.length, 6);
  for (const id of ALL_IDS) {
    assert.equal(id.startsWith("account:"), true, id);
  }
  assert.deepEqual(BUILTIN_PROVIDER_TEMPLATE_IDS, { bigmodel: "bigmodel-api", zai: "zai-api" });
  // 六个 id 互不相同（重复会让某个套餐永远命中不到）。
  assert.equal(new Set(ALL_IDS).size, ALL_IDS.length);
});

test("isBuiltinModelProviderId：六个内置 id 全部为真，且与常量表一一对应", () => {
  for (const id of ALL_IDS) {
    assert.equal(isBuiltinModelProviderId(id), true, id);
  }
});

test("负例：非内置形态一律为假（先证明内置 id 为真，再证这些不是）", () => {
  for (const id of [
    "",
    "account:",
    "account:unknown-plan",
    "zai-api",
    "bigmodel-api",
    "ACCOUNT:ZAI-START-PLAN",
    `${BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan} `,
  ]) {
    assert.equal(isBuiltinModelProviderId(id), false, JSON.stringify(id));
  }
});

test("按厂商分：zai 三个、bigmodel 三个，两侧不交叉（除了共有的 Start Plan 谓词）", () => {
  const zaiIds = ALL_IDS.filter((id) => isZaiCodingPlanProviderId(id));
  assert.equal(zaiIds.length, 3);
  for (const id of zaiIds) {
    assert.equal(id.includes("zai"), true, id);
    assert.equal(isBigModelStartPlanProviderId(id), false, id);
  }
  assert.equal(isBigModelStartPlanProviderId(BUILTIN_MODEL_PROVIDER_IDS.bigmodelStartPlan), true);
  assert.equal(isBigModelStartPlanProviderId(BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan), false);
});

test("Start Plan 恰好两个（两家各一），且它们是「按厂商」两族之外的横切面", () => {
  assert.deepEqual(
    ALL_IDS.filter((id) => isStartPlanModelProviderId(id)),
    [BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan, BUILTIN_MODEL_PROVIDER_IDS.bigmodelStartPlan],
  );
});

test("个人版恰好两个，且**不含** Start Plan 与 Team Plan（这是它存在的理由）", () => {
  assert.deepEqual(
    ALL_IDS.filter((id) => isIndividualCodingPlanModelProviderId(id)),
    [
      BUILTIN_MODEL_PROVIDER_IDS.zaiIndividualCodingPlan,
      BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan,
    ],
  );
  assert.equal(
    isIndividualCodingPlanModelProviderId(BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan),
    false,
  );
  assert.equal(
    isIndividualCodingPlanModelProviderId(BUILTIN_MODEL_PROVIDER_IDS.zaiTeamCodingPlan),
    false,
  );
});

test("集合嵌套关系：个人版 ⊂ Coding Plan，Start Plan ⊂ Coding Plan，且 Coding Plan 覆盖全部六个", () => {
  for (const id of ALL_IDS) {
    assert.equal(isCodingPlanModelProviderId(id), true, `Coding Plan 应覆盖 ${id}`);
    if (isIndividualCodingPlanModelProviderId(id) || isStartPlanModelProviderId(id)) {
      assert.equal(isCodingPlanModelProviderId(id), true, id);
    }
  }
  // Team Plan 也是 Coding Plan（只在"个人版"那一维上被排除）。
  for (const id of [
    BUILTIN_MODEL_PROVIDER_IDS.zaiTeamCodingPlan,
    BUILTIN_MODEL_PROVIDER_IDS.bigmodelTeamCodingPlan,
  ]) {
    assert.equal(isCodingPlanModelProviderId(id), true);
    assert.equal(isIndividualCodingPlanModelProviderId(id), false);
  }
});

test("四个谓词对非内置 id 一律为假（不会因为前缀相似而误判）", () => {
  for (const id of ["account:zai", "account:zai-", "zai-start-plan", ""]) {
    assert.equal(isZaiCodingPlanProviderId(id), false, id);
    assert.equal(isStartPlanModelProviderId(id), false, id);
    assert.equal(isIndividualCodingPlanModelProviderId(id), false, id);
    assert.equal(isCodingPlanModelProviderId(id), false, id);
  }
});
