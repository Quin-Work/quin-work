import assert from "node:assert/strict";
import test from "node:test";
import {
  isProviderProvisioningAccountCredentialKey,
  providerProvisioningCredentialEntrySchema,
  providerProvisioningEnvelopeSchema,
  providerProvisioningResultSchema,
  providerProvisioningTriggerSchema,
} from "../src/provider-provisioning.js";

/**
 * 跨 Environment 的 provisioning 信封（自托管 / 多环境同步的协议面）。
 *
 * 这一层是**跨进程传凭据**的闸门，所以两类断言最要紧：
 * 1. 凭据 key 的**形状白名单**：只有 Account Provider 的请求期 API key 允许同步，
 *    账号身份或未来扩展字段一律不认；
 * 2. 信封是 strict 的：未知字段被拒而不是静默丢弃——静默丢弃会让"以为同步了某项设置"
 *    变成一次没人知道的失效。
 */

function credentialEntry(overrides: Record<string, unknown> = {}) {
  return {
    key: "account-provider:x:api-key",
    scope: "account-provider",
    value: "secret",
    ...overrides,
  };
}

function envelope(overrides: Record<string, unknown> = {}) {
  return {
    accountSettings: { providerFamilyConnectionSelections: {}, providerFamilyDomain: null },
    credentials: [credentialEntry()],
    personalConfig: {
      modelConfigRules: { manualProviderModelRules: [], providerModelRules: [] },
      providerConfigRules: { providerRules: [] },
    },
    schemaVersion: 1,
    syncId: "sync-1",
    ...overrides,
  };
}

test("触发器枚举只认五个来源（拼错即非法，不会静默落到某个默认）", () => {
  for (const value of [
    "environment-online",
    "personal-config",
    "configured-default",
    "account-settings",
    "credential",
  ]) {
    assert.equal(providerProvisioningTriggerSchema.safeParse(value).success, true, value);
  }
  for (const bad of ["environmentOnline", "", "unknown", "environment_online"]) {
    assert.equal(providerProvisioningTriggerSchema.safeParse(bad).success, false, String(bad));
  }
});

test("凭据 key 白名单：只认 account-provider:<id>:api-key，且必须是已 trim 的原串", () => {
  for (const key of [
    "account-provider:openai:api-key",
    "account-provider:account:zai-start-plan:api-key",
  ]) {
    assert.equal(isProviderProvisioningAccountCredentialKey(key), true, key);
  }
  // 两侧带空白不算（`normalized === key` 这条把 trim 后的匹配挡回去）——避免同一个 key
  // 因为空白差异被当成两条不同的凭据。
  assert.equal(isProviderProvisioningAccountCredentialKey(" account-provider:x:api-key"), false);
  assert.equal(isProviderProvisioningAccountCredentialKey("account-provider:x:api-key "), false);

  for (const bad of [
    "account-provider:x:refresh-token",
    "account-provider:x",
    "account-provider::api-key",
    "oauth-session:x:api-key",
    "account-provider:x:api-key:extra",
    "",
  ]) {
    assert.equal(isProviderProvisioningAccountCredentialKey(bad), false, bad);
  }
});

test("凭据条目：三个字段必填、scope 受枚举约束、value 允许空串", () => {
  assert.equal(
    providerProvisioningCredentialEntrySchema.safeParse(credentialEntry()).success,
    true,
  );
  // value 是裸 string：空串合法（凭据被清空也是一种状态）。
  assert.equal(
    providerProvisioningCredentialEntrySchema.safeParse(credentialEntry({ value: "" })).success,
    true,
  );
  assert.equal(
    providerProvisioningCredentialEntrySchema.safeParse(credentialEntry({ scope: "other" }))
      .success,
    false,
  );
  assert.equal(
    providerProvisioningCredentialEntrySchema.safeParse(credentialEntry({ key: "   " })).success,
    false,
  );
  assert.equal(
    providerProvisioningCredentialEntrySchema.safeParse({ ...credentialEntry(), extra: 1 }).success,
    false,
  );
});

test("信封主路径：合法载荷通过，且凭据条数有上限（256 封顶）", () => {
  assert.equal(providerProvisioningEnvelopeSchema.safeParse(envelope()).success, true);
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse(envelope({ credentials: [] })).success,
    true,
  );
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse({
      ...envelope(),
      credentials: Array.from({ length: 257 }, (_, index) =>
        credentialEntry({ key: `account-provider:p${index}:api-key` }),
      ),
    }).success,
    false,
  );
});

test("信封 strict：未知字段一律拒绝（静默丢弃会让「以为同步了」变成静默失效）", () => {
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse({ ...envelope(), extra: true }).success,
    false,
  );
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse({
      ...envelope(),
      personalConfig: {
        ...(envelope().personalConfig as Record<string, unknown>),
        extra: 1,
      },
    }).success,
    false,
  );
});

test("信封边界：schemaVersion 是字面量 1；syncId 不接受空白串", () => {
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse(envelope({ schemaVersion: 2 })).success,
    false,
  );
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse(envelope({ syncId: "  " })).success,
    false,
  );
  assert.equal(
    providerProvisioningEnvelopeSchema.safeParse(envelope({ syncId: 1 })).success,
    false,
  );
});

test("结果：五个状态、计数非负整数、rolledBack 必填", () => {
  const base = {
    credentialCount: 0,
    personalProviderCount: 0,
    rolledBack: false,
    status: "applied",
    syncId: "sync-1",
  };
  assert.equal(providerProvisioningResultSchema.safeParse(base).success, true);
  for (const status of ["already-applied", "unsupported", "failed", "rollback_failed"]) {
    assert.equal(
      providerProvisioningResultSchema.safeParse({ ...base, status }).success,
      true,
      status,
    );
  }
  assert.equal(
    providerProvisioningResultSchema.safeParse({ ...base, status: "ok" }).success,
    false,
  );
  assert.equal(
    providerProvisioningResultSchema.safeParse({ ...base, credentialCount: -1 }).success,
    false,
  );
  assert.equal(
    providerProvisioningResultSchema.safeParse({ ...base, personalProviderCount: 1.5 }).success,
    false,
  );
  // rolledBack 必填：缺它就无法判断"失败后到底回滚了没有"。
  const { rolledBack: _omitted, ...withoutRolledBack } = base;
  assert.equal(providerProvisioningResultSchema.safeParse(withoutRolledBack).success, false);
});
