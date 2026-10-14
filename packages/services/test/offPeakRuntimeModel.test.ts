/**
 * Off-Peak 运行时模型的可观察契约：凭证解析、请求鉴权材料、身份头、脱敏支持快照、mock 上游与 origin 解析。
 *
 * 为什么值得钉住：面板（resolveOffPeakCodingPlanSupport）与实际派发（resolveOffPeakCredentials → buildOffPeakRequestAuth）
 * 必须出自同一次 selected connection 解析。一旦拼接了两代身份（ZAI JWT + BigModel key、或 Team 身份头配个人 key），
 * 服务端只能在取号时才拒绝，用户看到的是取号失败而不是清晰的原因提示。
 */
import assert from "node:assert/strict";
import test from "node:test";
import type { QuinAccountAccess } from "@quin/shared";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";
import { AccountRequestCredentialUnavailableError } from "../src/model-provider/accountProviderRequestAuthService.js";
import type { AccountRequestAuthInput } from "../src/model-provider/accountRequestAuthService.js";
import {
  buildOffPeakPlanIdentityHeaders,
  buildOffPeakRequestAuth,
  createOffPeakOriginResolver,
  OffPeakCodingPlanUnavailableError,
  OffPeakCredentialsUnavailableError,
  OffPeakModelUnavailableError,
  OffPeakPermanentDispatchError,
  resolveOffPeakCodingPlanSupport,
  resolveOffPeakCredentials,
  resolveOffPeakMockUpstream,
  type OffPeakCredentialSnapshot,
} from "../src/session/offPeakRuntimeModel.js";

const ACTIVE_OAUTH_PROVIDER_KEY = "oauth:active_provider";
const QUIN_JWT_TOKEN_KEY = "quinjwttoken";
const BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID = "account:bigmodel-individual-coding-plan";
const OFF_PEAK_BIGMODEL_IDLE_PROVIDER_ID = "account:bigmodel-offpeak-idle-plan";
const BIGMODEL_ENDPOINT = "https://open.bigmodel.cn/api/anthropic";

const silentLogger: ServiceLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
};

interface FakeProvider {
  readonly providerId: string;
  readonly access: QuinAccountAccess;
  readonly baseURL?: string;
}

interface FakeDeps {
  credentialService: { load(key: string): Promise<string | null | undefined> };
  accountRequestAuthService: {
    resolveAccessCurrent: () => Promise<null>;
    resolveCurrent: (input: AccountRequestAuthInput) => Promise<{ apiKey?: string }>;
    assertCurrent: () => Promise<void>;
  };
  resolveAccountProvider: () => Promise<FakeProvider | null>;
  env: NodeJS.ProcessEnv;
}

/** 凭证值写成数组即按读取顺序逐个返回，越界后停在最后一个（模拟解析期间身份变化）。 */
function createFakeDeps(options: {
  credentials: Record<string, string | string[] | undefined>;
  provider?: () => FakeProvider | null;
  resolveApiKey?: (input: AccountRequestAuthInput) => Promise<{ apiKey?: string }>;
  env?: NodeJS.ProcessEnv;
}): { deps: FakeDeps; authInputs: AccountRequestAuthInput[]; credentialKeys: string[] } {
  const readCounts = new Map<string, number>();
  const authInputs: AccountRequestAuthInput[] = [];
  const credentialKeys: string[] = [];

  function readCredential(key: string): string | undefined {
    credentialKeys.push(key);
    const configured = options.credentials[key];
    if (!Array.isArray(configured)) {
      return configured;
    }
    const index = Math.min(readCounts.get(key) ?? 0, configured.length - 1);
    readCounts.set(key, index + 1);
    return configured.at(index);
  }

  const deps: FakeDeps = {
    credentialService: { load: async (key) => readCredential(key) },
    accountRequestAuthService: {
      resolveAccessCurrent: async () => null,
      resolveCurrent: async (input) => {
        authInputs.push(input);
        return options.resolveApiKey ? options.resolveApiKey(input) : { apiKey: "cp-key" };
      },
      assertCurrent: async () => {},
    },
    resolveAccountProvider: options.provider ?? (async () => null),
    env: options.env ?? {},
  };
  return { deps, authInputs, credentialKeys };
}

function providerSequence(providers: readonly (FakeProvider | null)[]): () => FakeProvider | null {
  let index = 0;
  return () => {
    const provider = providers.at(Math.min(index, providers.length - 1));
    index += 1;
    return provider ?? null;
  };
}

function personalAccess(family: "zai" | "bigmodel"): QuinAccountAccess {
  return { type: "zhipu-account", family, planKind: "individual-coding-plan" };
}

function startPlanAccess(family: "zai" | "bigmodel"): QuinAccountAccess {
  return { type: "zhipu-account", family, planKind: "start-plan" };
}

function teamAccess(family: "zai" | "bigmodel"): QuinAccountAccess {
  return {
    type: "zhipu-account",
    family,
    planKind: "team-coding-plan",
    productId: "coding-plan-team",
    organizationId: "org-1",
    projectId: "proj-1",
  };
}

function bigmodelPersonalProvider(baseURL?: string): FakeProvider {
  return {
    providerId: BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID,
    access: personalAccess("bigmodel"),
    ...(baseURL ? { baseURL } : {}),
  };
}

function snapshotOf(
  overrides: Partial<OffPeakCredentialSnapshot> & Pick<OffPeakCredentialSnapshot, "kind">,
): OffPeakCredentialSnapshot {
  return {
    jwt: "jwt-token",
    codingPlanApiKey: "cp-key",
    providerId: BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID,
    providerFamily: overrides.kind.startsWith("zai") ? "zai" : "bigmodel",
    ...overrides,
  };
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }
  throw new assert.AssertionError({ message: "预期该调用被拒绝，但实际成功返回" });
}

test("主路径：BigModel 个人版解析出双凭证快照，值取修剪后的结果", async () => {
  const { deps, authInputs } = createFakeDeps({
    credentials: {
      [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel",
      [QUIN_JWT_TOKEN_KEY]: "  jwt-token  ",
    },
    provider: async () => bigmodelPersonalProvider(BIGMODEL_ENDPOINT),
    resolveApiKey: async () => ({ apiKey: "  cp-key  " }),
  });

  const snapshot = await resolveOffPeakCredentials(deps);

  assert.deepEqual(snapshot, {
    kind: "bigmodel-personal",
    providerFamily: "bigmodel",
    providerId: BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID,
    jwt: "jwt-token",
    codingPlanApiKey: "cp-key",
    providerBaseURL: BIGMODEL_ENDPOINT,
  });
  assert.equal(authInputs.length, 1);
  assert.equal(authInputs[0]?.providerId, BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID);
  assert.equal(
    authInputs[0]?.modelId,
    OFF_PEAK_BIGMODEL_IDLE_PROVIDER_ID,
    "计划 Key 必须按 Off-Peak idle plan 身份解析，而不是普通 Chat provider",
  );
  assert.equal(authInputs[0]?.reason, "off-peak");
  assert.deepEqual(authInputs[0]?.accountAccess, personalAccess("bigmodel"));
});

test("主路径：快照转成请求鉴权材料，Authorization 用 JWT、计划 Key 走专用头", async () => {
  const { deps } = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(BIGMODEL_ENDPOINT),
  });

  const snapshot = await resolveOffPeakCredentials(deps);
  const auth = buildOffPeakRequestAuth({ credentials: snapshot, ticketId: "ticket-7" });

  assert.equal(auth.apiKey, "jwt-token");
  assert.deepEqual(auth.headers, {
    Authorization: "Bearer jwt-token",
    "X-Coding-Plan-Api-Key": "cp-key",
    "X-Off-Peak-Ticket-ID": "ticket-7",
  });
});

test("边界：selected connection 没有 baseURL 时快照不携带上游端点", async () => {
  const { deps } = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(),
  });

  const snapshot = await resolveOffPeakCredentials(deps);

  assert.equal(snapshot.kind, "bigmodel-personal");
  assert.equal(snapshot.providerBaseURL, undefined);
});

test("主路径：BigModel Team 快照带组织与项目，转成 BigModel 身份头", async () => {
  const { deps } = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:bigmodel-team-coding-plan",
      access: teamAccess("bigmodel"),
      baseURL: BIGMODEL_ENDPOINT,
    }),
  });

  const snapshot = await resolveOffPeakCredentials(deps);

  assert.equal(snapshot.kind, "bigmodel-team");
  assert.equal(snapshot.organizationId, "org-1");
  assert.equal(snapshot.projectId, "proj-1");
  assert.deepEqual(buildOffPeakPlanIdentityHeaders(snapshot), {
    "bigmodel-organization": "org-1",
    "bigmodel-project": "proj-1",
  });
  assert.deepEqual(buildOffPeakRequestAuth({ credentials: snapshot, ticketId: "t1" }).headers, {
    Authorization: "Bearer jwt-token",
    "X-Coding-Plan-Api-Key": "cp-key",
    "X-Off-Peak-Ticket-ID": "t1",
    "bigmodel-organization": "org-1",
    "bigmodel-project": "proj-1",
  });
});

test("边界：身份头只认成对的 organization/project，半套或空白一律不下发", async () => {
  const paired = buildOffPeakPlanIdentityHeaders(
    snapshotOf({ kind: "bigmodel-team", organizationId: "org", projectId: "proj" }),
  );
  assert.deepEqual(paired, { "bigmodel-organization": "org", "bigmodel-project": "proj" });

  const halfPairings: OffPeakCredentialSnapshot[] = [
    snapshotOf({ kind: "bigmodel-team", projectId: "proj" }),
    snapshotOf({ kind: "bigmodel-team", organizationId: "org" }),
    snapshotOf({ kind: "bigmodel-team", organizationId: "   ", projectId: "proj" }),
    snapshotOf({ kind: "bigmodel-team", projectId: "\t\n" }),
  ];
  for (const credentials of halfPairings) {
    assert.deepEqual(
      buildOffPeakPlanIdentityHeaders(credentials),
      {},
      `半套身份不得下发：${JSON.stringify(credentials)}`,
    );
    assert.deepEqual(buildOffPeakRequestAuth({ credentials, ticketId: "t1" }).headers, {
      Authorization: "Bearer jwt-token",
      "X-Coding-Plan-Api-Key": "cp-key",
      "X-Off-Peak-Ticket-ID": "t1",
    });
  }

  assert.deepEqual(
    buildOffPeakPlanIdentityHeaders(
      snapshotOf({ kind: "bigmodel-team", organizationId: " org ", projectId: " proj " }),
    ),
    { "bigmodel-organization": "org", "bigmodel-project": "proj" },
  );
});

test("边界：只有 BigModel Team 下发身份头，个人计划与 ZAI Team 都退回三个通用头", async () => {
  for (const kind of ["bigmodel-personal", "zai-personal", "zai-team"] as const) {
    assert.deepEqual(
      buildOffPeakPlanIdentityHeaders(
        snapshotOf({ kind, organizationId: "org", projectId: "proj" }),
      ),
      {},
      `${kind} 不应携带 BigModel Team 身份头`,
    );
  }

  const zaiTeam = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-team-coding-plan",
      access: teamAccess("zai"),
    }),
  });
  const snapshot = await resolveOffPeakCredentials(zaiTeam.deps);
  assert.equal(snapshot.kind, "zai-team");
  assert.equal(snapshot.organizationId, "org-1");
  assert.equal(snapshot.projectId, "proj-1");
  assert.deepEqual(buildOffPeakPlanIdentityHeaders(snapshot), {});
});

test("负例：Start 计划与未选中连接都不进入 Off-Peak，reason 稳定可分流", async () => {
  const legal = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  const snapshot = await resolveOffPeakCredentials(legal.deps);
  assert.equal(snapshot.kind, "zai-personal");
  assert.equal(snapshot.providerFamily, "zai");

  const startPlan = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-start-plan",
      access: startPlanAccess("zai"),
    }),
  });
  const startPlanError = await captureError(() => resolveOffPeakCredentials(startPlan.deps));
  assert.ok(startPlanError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(startPlanError.reason, "start_plan_not_supported");
  assert.equal(startPlanError.failureKind, "permanent");
  assert.ok(startPlanError instanceof OffPeakPermanentDispatchError);

  const missingProvider = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
  });
  const missingError = await captureError(() => resolveOffPeakCredentials(missingProvider.deps));
  assert.ok(missingError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(missingError.reason, "connection_unavailable");
  assert.equal(missingProvider.credentialKeys.length, 0, "未选中连接时不应去读任何凭证");
});

test("负例：selected connection 与 active OAuth provider 不一致时拒绝拼接凭据", async () => {
  const matching = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  const ok = await resolveOffPeakCredentials(matching.deps);
  assert.equal(ok.providerFamily, "zai");
  assert.equal(ok.jwt, "jwt-token");

  const mismatched = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  const mismatchError = await captureError(() => resolveOffPeakCredentials(mismatched.deps));
  assert.ok(mismatchError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(mismatchError.reason, "provider_identity_mismatch");
  assert.equal(mismatched.authInputs.length, 0, "身份不一致时不得去解析计划 Key");

  const blankActiveProvider = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "   ", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  const blankError = await captureError(() => resolveOffPeakCredentials(blankActiveProvider.deps));
  assert.ok(blankError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(blankError.reason, "provider_identity_mismatch");
});

test("负例：Quin JWT 缺失或仅空白时按 missing=jwt 报错", async () => {
  const legal = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "  jwt-token  " },
    provider: async () => bigmodelPersonalProvider(),
  });
  assert.equal((await resolveOffPeakCredentials(legal.deps)).jwt, "jwt-token");

  for (const jwt of [undefined, "", "   "]) {
    const { deps } = createFakeDeps({
      credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: jwt },
      provider: async () => bigmodelPersonalProvider(),
    });
    const error = await captureError(() => resolveOffPeakCredentials(deps));
    assert.ok(error instanceof OffPeakCredentialsUnavailableError, `jwt=${JSON.stringify(jwt)}`);
    assert.equal(error.missing, "jwt");
    assert.equal(error.failureKind, "permanent");
  }
});

test("负例：计划 Key 不可用或空白时按 missing=codingPlanApiKey 报错，其它错误原样抛出", async () => {
  const legal = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => ({ apiKey: "cp-key" }),
  });
  assert.equal((await resolveOffPeakCredentials(legal.deps)).codingPlanApiKey, "cp-key");

  const unavailable = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => {
      throw new AccountRequestCredentialUnavailableError(BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID);
    },
  });
  const unavailableError = await captureError(() => resolveOffPeakCredentials(unavailable.deps));
  assert.ok(unavailableError instanceof OffPeakCredentialsUnavailableError);
  assert.equal(unavailableError.missing, "codingPlanApiKey");

  const blank = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => ({ apiKey: "   " }),
  });
  const blankError = await captureError(() => resolveOffPeakCredentials(blank.deps));
  assert.ok(blankError instanceof OffPeakCredentialsUnavailableError);
  assert.equal(blankError.missing, "codingPlanApiKey");

  const thrown = new TypeError("resolver exploded");
  const unexpected = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => {
      throw thrown;
    },
  });
  const unexpectedError = await captureError(() => resolveOffPeakCredentials(unexpected.deps));
  assert.equal(unexpectedError, thrown, "非凭证类错误必须原样抛出，不能被改写成凭证不可用");
});

test("边界：selected connection 在解析期间变化时重读一次，持续变化则 selection_changed", async () => {
  const stable = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  assert.equal(
    (await resolveOffPeakCredentials(stable.deps)).providerId,
    "account:zai-individual-coding-plan",
  );

  const switched = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: providerSequence([
      { providerId: "account:zai-individual-coding-plan-story-1", access: personalAccess("zai") },
      { providerId: "account:zai-individual-coding-plan-story-2", access: personalAccess("zai") },
    ]),
  });
  const switchedSnapshot = await resolveOffPeakCredentials(switched.deps);
  assert.equal(switchedSnapshot.providerId, "account:zai-individual-coding-plan-story-2");
  assert.equal(switched.authInputs.length, 1);

  const flapping = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: providerSequence([
      { providerId: "account:zai-individual-coding-plan-a1", access: personalAccess("zai") },
      { providerId: "account:zai-individual-coding-plan-a2", access: personalAccess("zai") },
      { providerId: "account:zai-individual-coding-plan-a3", access: personalAccess("zai") },
      { providerId: "account:zai-individual-coding-plan-a4", access: personalAccess("zai") },
    ]),
  });
  const flappingError = await captureError(() => resolveOffPeakCredentials(flapping.deps));
  assert.ok(flappingError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(flappingError.reason, "selection_changed");
  assert.equal(flapping.authInputs.length, 0, "选择未稳定前不得解析计划 Key");
});

test("边界：解析期间 active OAuth provider 变化时不当场拼出两代凭证", async () => {
  const settled = createFakeDeps({
    credentials: {
      [ACTIVE_OAUTH_PROVIDER_KEY]: ["zai", "zai", "zai"],
      [QUIN_JWT_TOKEN_KEY]: "jwt-token",
    },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  assert.equal((await resolveOffPeakCredentials(settled.deps)).providerFamily, "zai");

  const switchedOnce = createFakeDeps({
    credentials: {
      [ACTIVE_OAUTH_PROVIDER_KEY]: ["zai", "bigmodel", "zai", "zai"],
      [QUIN_JWT_TOKEN_KEY]: "jwt-token",
    },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  assert.equal((await resolveOffPeakCredentials(switchedOnce.deps)).providerFamily, "zai");

  const identityLost = createFakeDeps({
    credentials: {
      [ACTIVE_OAUTH_PROVIDER_KEY]: ["zai", "bigmodel", "bigmodel", "zai"],
      [QUIN_JWT_TOKEN_KEY]: "jwt-token",
    },
    provider: async () => ({
      providerId: "account:zai-individual-coding-plan",
      access: personalAccess("zai"),
    }),
  });
  const identityLostError = await captureError(() => resolveOffPeakCredentials(identityLost.deps));
  assert.ok(identityLostError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(identityLostError.reason, "provider_identity_mismatch");
  assert.equal(identityLost.authInputs.length, 0, "重读后身份已变为另一代时不得解析计划 Key");
});

test("边界：mock 开关下凭证使用确定性占位，NO_PLAN 报告连接不可用，显式关闭后走真实解析", async () => {
  const mocked = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "real-jwt" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => ({ apiKey: "real-key" }),
    env: { QUIN_OFFPEAK_MOCK: "1" },
  });
  assert.deepEqual(await resolveOffPeakCredentials(mocked.deps), {
    jwt: "offpeak-mock-jwt",
    codingPlanApiKey: "offpeak-mock-key",
    kind: "bigmodel-personal",
    providerFamily: "bigmodel",
    providerId: BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID,
  });
  assert.equal(mocked.credentialKeys.length, 0, "mock 占位不得读取真实凭证");
  assert.equal(mocked.authInputs.length, 0);

  const noPlan = createFakeDeps({
    credentials: {},
    env: { QUIN_OFFPEAK_MOCK: "1", QUIN_OFFPEAK_MOCK_NO_PLAN: "1" },
  });
  const noPlanError = await captureError(() => resolveOffPeakCredentials(noPlan.deps));
  assert.ok(noPlanError instanceof OffPeakCodingPlanUnavailableError);
  assert.equal(noPlanError.reason, "connection_unavailable");

  const bypassed = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "real-jwt" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => ({ apiKey: "real-key" }),
    env: { QUIN_OFFPEAK_MOCK: "1" },
  });
  const real = await resolveOffPeakCredentials(bypassed.deps, { allowMockCredentials: false });
  assert.equal(real.jwt, "real-jwt");
  assert.equal(real.codingPlanApiKey, "real-key");
});

test("边界：mock 上游强制解析真实连接，并修剪 baseURL 尾部斜杠拼出 messages 端点", async () => {
  const trailingSlash = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "real-jwt" },
    provider: async () => bigmodelPersonalProvider(`${BIGMODEL_ENDPOINT}/`),
    resolveApiKey: async () => ({ apiKey: "real-key" }),
    env: { QUIN_OFFPEAK_MOCK: "1" },
  });
  const upstream = await resolveOffPeakMockUpstream(trailingSlash.deps);
  assert.equal(upstream.url, `${BIGMODEL_ENDPOINT}/v1/messages`);
  assert.deepEqual(upstream.headers, {
    "x-api-key": "real-key",
    authorization: "Bearer real-key",
  });
  assert.ok(trailingSlash.authInputs.length > 0, "mock 占位不能拿去代理上游");

  const noSlash = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "real-jwt" },
    provider: async () => bigmodelPersonalProvider(BIGMODEL_ENDPOINT),
    resolveApiKey: async () => ({ apiKey: "real-key" }),
    env: { QUIN_OFFPEAK_MOCK: "1" },
  });
  assert.equal(
    (await resolveOffPeakMockUpstream(noSlash.deps)).url,
    `${BIGMODEL_ENDPOINT}/v1/messages`,
  );

  const missingEndpoint = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "real-jwt" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => ({ apiKey: "real-key" }),
    env: { QUIN_OFFPEAK_MOCK: "1" },
  });
  const missingError = await captureError(() => resolveOffPeakMockUpstream(missingEndpoint.deps));
  assert.ok(missingError instanceof Error);
  assert.match(missingError.message, /coding plan provider endpoint/);
});

test("主路径：脱敏支持快照只暴露 kind/family/providerId，失败映射成稳定 reason", async () => {
  const supported = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(BIGMODEL_ENDPOINT),
  });
  assert.deepEqual(await resolveOffPeakCodingPlanSupport(supported.deps), {
    supported: true,
    kind: "bigmodel-personal",
    providerFamily: "bigmodel",
    providerId: BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID,
  });

  const cases: [Record<string, string | undefined>, FakeProvider | null, unknown][] = [
    [
      { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai" },
      { providerId: "account:zai-start-plan", access: startPlanAccess("zai") },
      "start_plan_not_supported",
    ],
    [{ [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel" }, bigmodelPersonalProvider(), "jwt_missing"],
    [
      { [ACTIVE_OAUTH_PROVIDER_KEY]: "zai" },
      bigmodelPersonalProvider(),
      "provider_identity_mismatch",
    ],
    [
      { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
      null,
      "connection_unavailable",
    ],
  ];
  for (const [credentials, provider, expectedReason] of cases) {
    const { deps } = createFakeDeps({ credentials, provider: async () => provider });
    const support = await resolveOffPeakCodingPlanSupport(deps);
    assert.deepEqual(support, { supported: false, reason: expectedReason });
  }

  const keyUnavailable = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => bigmodelPersonalProvider(),
    resolveApiKey: async () => {
      throw new AccountRequestCredentialUnavailableError(BIGMODEL_INDIVIDUAL_PLAN_PROVIDER_ID);
    },
  });
  assert.deepEqual(await resolveOffPeakCodingPlanSupport(keyUnavailable.deps), {
    supported: false,
    reason: "connection_unavailable",
  });

  const thrown = new TypeError("resolver exploded");
  const unexpected = createFakeDeps({
    credentials: { [ACTIVE_OAUTH_PROVIDER_KEY]: "bigmodel", [QUIN_JWT_TOKEN_KEY]: "jwt-token" },
    provider: async () => {
      throw thrown;
    },
  });
  assert.equal(await captureError(() => resolveOffPeakCodingPlanSupport(unexpected.deps)), thrown);
});

test("边界：Off-Peak 派发错误都是 permanent，host 按类型分流而非读错误文本", () => {
  const codingPlan = new OffPeakCodingPlanUnavailableError("selection_changed");
  assert.ok(codingPlan instanceof OffPeakPermanentDispatchError);
  assert.ok(codingPlan instanceof Error);
  assert.equal(codingPlan.failureKind, "permanent");
  assert.equal(codingPlan.reason, "selection_changed");

  for (const missing of ["jwt", "codingPlanApiKey"] as const) {
    const credentials = new OffPeakCredentialsUnavailableError(missing);
    assert.ok(credentials instanceof OffPeakPermanentDispatchError);
    assert.equal(credentials.failureKind, "permanent");
    assert.equal(credentials.missing, missing);
  }

  const idlePlan = new OffPeakModelUnavailableError("idlePlan");
  const workspaceUser = new OffPeakModelUnavailableError("workspaceUser");
  assert.equal(idlePlan.scope, "idlePlan");
  assert.equal(workspaceUser.scope, "workspaceUser");
  assert.equal(idlePlan.failureKind, "permanent");
  assert.notEqual(idlePlan.message, workspaceUser.message);
  assert.equal(new OffPeakPermanentDispatchError("boom").failureKind, "permanent");
});

test("边界：非 mock 模式的 origin 取运行时 Quin 端点，且结果按依赖被 memoize", async () => {
  const env: NodeJS.ProcessEnv = { QUIN_BASE_URL: "https://api.example.test:8443/" };
  let upstreamCalls = 0;
  const resolver = createOffPeakOriginResolver({
    logger: silentLogger,
    resolveUpstream: async () => {
      upstreamCalls += 1;
      return { url: "https://upstream.test/v1/messages", headers: {} };
    },
    env,
  });

  assert.equal(await resolver.resolveOrigin(), "https://api.example.test:8443");
  env["QUIN_BASE_URL"] = "https://changed.example.test/";
  assert.equal(
    await resolver.resolveOrigin(),
    "https://api.example.test:8443",
    "origin 解析器必须 memoize，不能每次调用重算",
  );
  assert.equal(upstreamCalls, 0, "真实模式 origin 解析不得触碰上游解析器");
  await resolver.close();

  const defaultEnv = createOffPeakOriginResolver({
    logger: silentLogger,
    resolveUpstream: async () => ({ url: "https://upstream.test/v1/messages", headers: {} }),
    env: {},
  });
  assert.equal(await defaultEnv.resolveOrigin(), "https://www.quinwork.com");
  await defaultEnv.close();
  await defaultEnv.close();
});

test("边界：mock 模式的 origin 指向进程内网关，close 可重复调用", async () => {
  const previousPort = process.env["QUIN_OFFPEAK_MOCK_PORT"];
  process.env["QUIN_OFFPEAK_MOCK_PORT"] = "45217";
  const resolver = createOffPeakOriginResolver({
    logger: silentLogger,
    resolveUpstream: async () => ({ url: "https://upstream.test/v1/messages", headers: {} }),
    env: { QUIN_OFFPEAK_MOCK: "1" },
  });
  try {
    assert.equal(await resolver.resolveOrigin(), "http://127.0.0.1:45217");
    assert.equal(await resolver.resolveOrigin(), "http://127.0.0.1:45217");
    await resolver.close();
    await resolver.close();
  } finally {
    await resolver.close();
    if (previousPort === undefined) {
      delete process.env["QUIN_OFFPEAK_MOCK_PORT"];
    } else {
      process.env["QUIN_OFFPEAK_MOCK_PORT"] = previousPort;
    }
  }
});
