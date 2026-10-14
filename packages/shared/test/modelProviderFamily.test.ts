import assert from "node:assert/strict";
import test from "node:test";
import {
  MODEL_PROVIDER_FAMILY_SPECS,
  type ModelProviderFamilyId,
  type ProviderFamilyDomain,
  getModelProviderFamilySpec,
  normalizeProviderFamilyDomain,
  resolveModelProviderFamilyIdByBaseURL,
  resolveModelProviderFamilyIdByProviderId,
  resolveModelProviderFamilyLabelByProviderId,
  resolveModelProviderFamilySpecByProviderId,
  resolveProviderFamilyDomainFromOAuthProvider,
  shouldShowBuiltinModelProviderForActiveOAuth,
  shouldShowBuiltinModelProviderForDomain,
  shouldShowModelProviderFamilyForActiveOAuth,
  shouldShowModelProviderFamilyForDomain,
} from "../src/model-provider-family.js";
import { BUILTIN_MODEL_PROVIDER_IDS } from "../src/model-provider-types.js";
import {
  DEFAULT_QUIN_ENDPOINT_ORIGIN,
  buildBigModelCodingPlanPersonalManageUrl,
} from "../src/quinEndpoint.js";

/**
 * 模型供应商家族（zai / bigmodel 的对称化映射）。
 *
 * 这里守三类事实：
 * 1. **归属**：provider id、OAuth 身份、API baseURL 三种输入都要能唯一落到某个家族；
 *    反查不出来时返回 null，不允许猜。
 * 2. **对称**：两个家族各有 start / individual / team 三个套餐 provider，规格里写错一个
 *    provider id，症状是设置页少一个入口或连着别家的套餐页——都不报错。
 * 3. **筛选**：域未确定时两端都显示，域确定后只留同家族。
 *
 * baseURL 判定按主机名做后缀匹配（`rootDomain` 本身或其子域），能写出「看似同域、
 * 实则别家」的伪造串，所以负例比正例更重要。
 */

test("家族规格：只有 zai 与 bigmodel 两家，品牌名与根域固定", () => {
  assert.equal(MODEL_PROVIDER_FAMILY_SPECS.length, 2);
  assert.deepEqual(
    MODEL_PROVIDER_FAMILY_SPECS.map((spec) => spec.id),
    ["zai", "bigmodel"],
  );
  assert.deepEqual(
    MODEL_PROVIDER_FAMILY_SPECS.map((spec) => spec.label),
    ["Z.ai", "BigModel"],
  );
  assert.deepEqual(
    MODEL_PROVIDER_FAMILY_SPECS.map((spec) => spec.rootDomain),
    ["z.ai", "bigmodel.cn"],
  );
  // 按 id 查回来的是规格表里的同一个对象，不是每次现造的副本。
  for (const spec of MODEL_PROVIDER_FAMILY_SPECS) {
    assert.equal(getModelProviderFamilySpec(spec.id), spec);
  }
});

test("家族规格：每个家族的三个套餐 provider id 互不相同，且都指回本家族", () => {
  for (const spec of MODEL_PROVIDER_FAMILY_SPECS) {
    const providerIds = [
      spec.startPlanProviderId,
      spec.individualCodingPlanProviderId,
      spec.teamCodingPlanProviderId,
    ];
    assert.equal(new Set(providerIds).size, 3, `${spec.id} 的三个套餐 provider id 出现重复`);
    for (const providerId of providerIds) {
      assert.equal(resolveModelProviderFamilyIdByProviderId(providerId), spec.id);
      assert.equal(resolveModelProviderFamilySpecByProviderId(providerId), spec);
      assert.equal(resolveModelProviderFamilyLabelByProviderId(providerId), spec.label);
    }
  }
});

test("归属覆盖：所有内置 Coding Plan provider 都有家族，且规格表不多配一个", () => {
  const builtinIds: string[] = Object.values(BUILTIN_MODEL_PROVIDER_IDS);
  assert.equal(builtinIds.length, 6);
  for (const providerId of builtinIds) {
    assert.notEqual(
      resolveModelProviderFamilyIdByProviderId(providerId),
      null,
      `${providerId} 没有归属家族`,
    );
  }
  const declaredIds = MODEL_PROVIDER_FAMILY_SPECS.flatMap((spec) => [
    spec.startPlanProviderId,
    spec.individualCodingPlanProviderId,
    spec.teamCodingPlanProviderId,
  ]);
  assert.deepEqual([...declaredIds].sort(), [...builtinIds].sort());
});

test("provider id 反查：OAuth 身份 zai / bigmodel 不是模型 provider id", () => {
  // 先证明这条通道本身工作正常。
  assert.equal(resolveModelProviderFamilyIdByProviderId("account:zai-team-coding-plan"), "zai");
  assert.equal(
    resolveModelProviderFamilyIdByProviderId("account:bigmodel-individual-coding-plan"),
    "bigmodel",
  );
  for (const unknown of ["zai", "bigmodel", "account:zai", "account:unknown", "", " zai "]) {
    assert.equal(resolveModelProviderFamilyIdByProviderId(unknown), null, unknown);
  }
  assert.equal(resolveModelProviderFamilySpecByProviderId("account:zai"), null);
  assert.equal(resolveModelProviderFamilyLabelByProviderId("account:zai"), null);
});

test("baseURL 归属：根域与其子域都命中，大小写与端口不影响", () => {
  const cases: Array<[string, ModelProviderFamilyId]> = [
    ["https://z.ai", "zai"],
    ["https://z.ai/", "zai"],
    ["https://api.z.ai/v1", "zai"],
    ["https://sub.deep.z.ai/v1", "zai"],
    ["https://z.ai:8443/v1", "zai"],
    ["https://z.ai/v1?x=1#frag", "zai"],
    ["https://user:secret@z.ai/v1", "zai"],
    ["https://Z.AI/v1", "zai"],
    ["HTTPS://Z.AI/v1", "zai"],
    ["  https://z.ai/v1  ", "zai"],
    ["https://bigmodel.cn", "bigmodel"],
    ["https://open.bigmodel.cn/api/v4", "bigmodel"],
    ["https://BIGMODEL.CN/api/v4", "bigmodel"],
  ];
  for (const [baseURL, expected] of cases) {
    assert.equal(resolveModelProviderFamilyIdByBaseURL(baseURL), expected, baseURL);
  }
});

test("baseURL 归属：空值、非绝对 URL 与拼接伪造域一律返回 null", () => {
  // 负例之前先证明同形状的合法 URL 能通过，否则下面的 null 可能只是因为格式问题。
  assert.equal(resolveModelProviderFamilyIdByBaseURL("https://bigmodel.cn/v1"), "bigmodel");
  assert.equal(resolveModelProviderFamilyIdByBaseURL(" https://api.z.ai/v1 "), "zai");

  for (const empty of [null, undefined, "", "   "]) {
    assert.equal(resolveModelProviderFamilyIdByBaseURL(empty), null, String(empty));
  }
  for (const invalid of ["z.ai", "//z.ai/v1", "file:///etc/passwd", "mailto:ops@z.ai"]) {
    assert.equal(resolveModelProviderFamilyIdByBaseURL(invalid), null, invalid);
  }
  // 后缀匹配必须带上分隔点：域名里含 z.ai / bigmodel.cn 的别家域名不能被认领。
  for (const forged of [
    "https://bigmodel.cn.evil.example/v1",
    "https://z.ai.evil.example/v1",
    "https://notz.ai/v1",
    "https://evil-z.ai/v1",
    "https://xbigmodel.cn/v1",
    "https://z.ai.evil.example:443/v1",
  ]) {
    assert.equal(resolveModelProviderFamilyIdByBaseURL(forged), null, forged);
  }
});

test("baseURL 归属只看主机名：协议不参与判断，带尾点的 FQDN 不命中", () => {
  assert.equal(resolveModelProviderFamilyIdByBaseURL("https://z.ai/v1"), "zai");
  // 非 http(s) 协议同样按主机名归属——判定里没有协议白名单。
  assert.equal(resolveModelProviderFamilyIdByBaseURL("wss://z.ai/realtime"), "zai");
  assert.equal(resolveModelProviderFamilyIdByBaseURL("ftp://bigmodel.cn/pub"), "bigmodel");
  // 尾点写法解析出的 hostname 是 z.ai.，与 rootDomain 不相等，也无法后缀命中。
  assert.equal(resolveModelProviderFamilyIdByBaseURL("https://z.ai./v1"), null);
});

test("归一化家族域：只认精确小写字面量，不做 trim 与大小写兼容", () => {
  assert.equal(normalizeProviderFamilyDomain("zai"), "zai");
  assert.equal(normalizeProviderFamilyDomain("bigmodel"), "bigmodel");
  for (const other of ["ZAI", "BigModel", " zai ", "zai\n", "", "unknown"]) {
    assert.equal(normalizeProviderFamilyDomain(other), null, JSON.stringify(other));
  }
  assert.equal(normalizeProviderFamilyDomain(null), null);
  assert.equal(normalizeProviderFamilyDomain(undefined), null);
});

test("OAuth 身份映射：只认 zai 与 bigmodel，规格里的 oauthProviderId 自洽", () => {
  for (const spec of MODEL_PROVIDER_FAMILY_SPECS) {
    assert.equal(resolveProviderFamilyDomainFromOAuthProvider(spec.oauthProviderId), spec.id);
  }
  for (const other of ["ZAI", "BigModel", "github", "google", "", " account:zai-start-plan"]) {
    assert.equal(resolveProviderFamilyDomainFromOAuthProvider(other), null, other);
  }
  assert.equal(resolveProviderFamilyDomainFromOAuthProvider(null), null);
  assert.equal(resolveProviderFamilyDomainFromOAuthProvider(undefined), null);
});

test("家族显示：域未确定时两家都显示，域确定后只显示同家族", () => {
  assert.equal(
    shouldShowModelProviderFamilyForDomain({ familyId: "zai", providerFamilyDomain: null }),
    true,
  );
  assert.equal(
    shouldShowModelProviderFamilyForDomain({
      familyId: "bigmodel",
      providerFamilyDomain: undefined,
    }),
    true,
  );
  assert.equal(
    shouldShowModelProviderFamilyForDomain({ familyId: "zai", providerFamilyDomain: "zai" }),
    true,
  );
  assert.equal(
    shouldShowModelProviderFamilyForDomain({
      familyId: "bigmodel",
      providerFamilyDomain: "bigmodel",
    }),
    true,
  );
  assert.equal(
    shouldShowModelProviderFamilyForDomain({ familyId: "bigmodel", providerFamilyDomain: "zai" }),
    false,
  );
  assert.equal(
    shouldShowModelProviderFamilyForDomain({ familyId: "zai", providerFamilyDomain: "bigmodel" }),
    false,
  );
});

test("家族显示：无法识别的域字符串退化为不筛选，而不是隐藏两家", () => {
  const unrecognized: string = "garbage";
  const misCased: string = "ZAI";
  assert.equal(
    shouldShowModelProviderFamilyForDomain({
      familyId: "zai",
      providerFamilyDomain: unrecognized as ProviderFamilyDomain,
    }),
    true,
  );
  assert.equal(
    shouldShowModelProviderFamilyForDomain({
      familyId: "bigmodel",
      providerFamilyDomain: unrecognized as ProviderFamilyDomain,
    }),
    true,
  );
  // 只是写错大小写的值同样被当成「未确定」，于是两家都露出来。
  assert.equal(
    shouldShowModelProviderFamilyForDomain({
      familyId: "bigmodel",
      providerFamilyDomain: misCased as ProviderFamilyDomain,
    }),
    true,
  );
});

test("provider 可见性：非家族 provider 永远显示，家族 provider 跟随域筛选", () => {
  for (const domain of [null, undefined, "zai", "bigmodel"] as const) {
    for (const providerId of ["openai", "anthropic", "account:unknown", ""]) {
      assert.equal(
        shouldShowBuiltinModelProviderForDomain({
          providerId,
          providerFamilyDomain: domain,
        }),
        true,
        `${providerId} 在 ${String(domain)} 下被隐藏了`,
      );
    }
  }
  assert.equal(
    shouldShowBuiltinModelProviderForDomain({
      providerId: "account:zai-team-coding-plan",
      providerFamilyDomain: "zai",
    }),
    true,
  );
  assert.equal(
    shouldShowBuiltinModelProviderForDomain({
      providerId: "account:zai-team-coding-plan",
      providerFamilyDomain: null,
    }),
    true,
  );
  assert.equal(
    shouldShowBuiltinModelProviderForDomain({
      providerId: "account:zai-team-coding-plan",
      providerFamilyDomain: "bigmodel",
    }),
    false,
  );
  assert.equal(
    shouldShowBuiltinModelProviderForDomain({
      providerId: "account:bigmodel-individual-coding-plan",
      providerFamilyDomain: "zai",
    }),
    false,
  );
});

test("activeOAuth 版本：OAuth 身份无法识别时退化为全显示", () => {
  assert.equal(
    shouldShowModelProviderFamilyForActiveOAuth({ familyId: "zai", activeOAuthProvider: "zai" }),
    true,
  );
  assert.equal(
    shouldShowModelProviderFamilyForActiveOAuth({
      familyId: "zai",
      activeOAuthProvider: "bigmodel",
    }),
    false,
  );
  for (const provider of ["github", "", null, undefined] as const) {
    assert.equal(
      shouldShowModelProviderFamilyForActiveOAuth({
        familyId: "bigmodel",
        activeOAuthProvider: provider,
      }),
      true,
      String(provider),
    );
  }
  assert.equal(
    shouldShowBuiltinModelProviderForActiveOAuth({
      providerId: "account:bigmodel-start-plan",
      activeOAuthProvider: "bigmodel",
    }),
    true,
  );
  assert.equal(
    shouldShowBuiltinModelProviderForActiveOAuth({
      providerId: "account:bigmodel-start-plan",
      activeOAuthProvider: "zai",
    }),
    false,
  );
  assert.equal(
    shouldShowBuiltinModelProviderForActiveOAuth({
      providerId: "openai",
      activeOAuthProvider: "zai",
    }),
    true,
  );
});

test("activeOAuth 与显式域两个入口对同一输入给出同一结论", () => {
  const oauthProviders = ["zai", "bigmodel", "github", "", null, undefined] as const;
  for (const activeOAuthProvider of oauthProviders) {
    const providerFamilyDomain = resolveProviderFamilyDomainFromOAuthProvider(activeOAuthProvider);
    for (const familyId of ["zai", "bigmodel"] as const) {
      assert.equal(
        shouldShowModelProviderFamilyForActiveOAuth({ familyId, activeOAuthProvider }),
        shouldShowModelProviderFamilyForDomain({ familyId, providerFamilyDomain }),
        `${String(activeOAuthProvider)} / ${familyId}`,
      );
    }
    for (const providerId of [
      "account:zai-team-coding-plan",
      "account:bigmodel-start-plan",
      "openai",
    ]) {
      assert.equal(
        shouldShowBuiltinModelProviderForActiveOAuth({ providerId, activeOAuthProvider }),
        shouldShowBuiltinModelProviderForDomain({ providerId, providerFamilyDomain }),
        `${String(activeOAuthProvider)} / ${providerId}`,
      );
    }
  }
});

test("Team 套餐管理页：挂在本家族根域下，且不是个人版页面", () => {
  const expectedManageUrls: Record<ModelProviderFamilyId, string> = {
    zai: "https://z.ai/manage-apikey/subscription",
    bigmodel: "https://bigmodel.cn/coding-plan/team/plans",
  };
  for (const spec of MODEL_PROVIDER_FAMILY_SPECS) {
    const url = new URL(spec.teamCodingPlanManageUrl);
    assert.equal(url.protocol, "https:", spec.id);
    const hostname = url.hostname.toLowerCase();
    assert.equal(
      hostname === spec.rootDomain || hostname.endsWith(`.${spec.rootDomain}`),
      true,
      `${spec.id} 的 Team 管理页不在本家族域下：${hostname}`,
    );
    assert.equal(spec.teamCodingPlanManageUrl, expectedManageUrls[spec.id]);
  }
  // Team 入口不能落到个人版页面上（否则用户被带进错误的套餐上下文）。
  // 个人管理页已不再指向官方域名：它用部署自己的 origin 拼路径（未配置时为平台默认域）。
  assert.equal(
    buildBigModelCodingPlanPersonalManageUrl({ QUIN_ENV: "test" }),
    `${DEFAULT_QUIN_ENDPOINT_ORIGIN}/coding-plan/personal/overview`,
  );
  assert.notEqual(
    getModelProviderFamilySpec("bigmodel").teamCodingPlanManageUrl,
    buildBigModelCodingPlanPersonalManageUrl({ QUIN_ENV: "test" }),
  );
});

test("越界 familyId 拿不到规格：签名声明非空，运行时返回 undefined", () => {
  // 合法 id 先证明查询通道本身工作正常。
  assert.equal(getModelProviderFamilySpec("zai").id, "zai");
  assert.equal(getModelProviderFamilySpec("bigmodel").rootDomain, "bigmodel.cn");
  const outOfType: string = "openai";
  assert.equal(getModelProviderFamilySpec(outOfType as ModelProviderFamilyId), undefined);
});
