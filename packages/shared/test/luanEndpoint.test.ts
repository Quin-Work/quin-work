import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LUAN_ENDPOINT_ORIGIN,
  buildBigModelCodingPlanPersonalManageUrl,
  buildLuanEndpointUrls,
  buildRuntimeLuanApiUrl,
  buildRuntimeZaiBusinessUrl,
  isTrustedCodingPlanWebviewOrigin,
  normalizeLuanEndpointOrigin,
  pickProductEndpointEnv,
  resolveLuanEndpointOrigin,
  resolveRuntimeLuanEnv,
  resolveRuntimeLuanEndpointOrigin,
  resolveRuntimeProductEndpointConfig,
  resolveZaiBusinessBaseUrl,
} from "../src/luanEndpoint.js";

/**
 * 产品端点解析（自托管 / 私有部署的地址来源）。
 *
 * 这里守的是**边界**：地址从环境变量与构建注入进来，然后被拼成 API / 分享回调 / 计划页的 URL。
 * 解析写错一处，表现是"请求打到默认云地址"或"分享回跳到别人家域名"——都不报错，
 * 而且其中一个还是**把用户内容发去了错误的域**。
 *
 * `normalizeLuanEndpointOrigin` 只接受 http/https：这条是安全断言，不是格式洁癖。
 *
 * 官方 OAuth / 官方业务网关已随 D3 / 467 节下线：计费页 webview 守卫与业务基址都只认**本实例** origin，
 * 官方默认域不再是一条独立的可信路径（部署没配自己的地址时才恰好等于它）。
 */

test("默认端点是产品域名本身（不是第三方域）", () => {
  assert.equal(DEFAULT_LUAN_ENDPOINT_ORIGIN, "https://www.luanwork.com");
  assert.equal(resolveLuanEndpointOrigin(), DEFAULT_LUAN_ENDPOINT_ORIGIN);
});

test("normalize：去空白、只保留 origin（路径与查询被丢掉）", () => {
  assert.equal(normalizeLuanEndpointOrigin("  https://example.com  "), "https://example.com");
  assert.equal(normalizeLuanEndpointOrigin("https://example.com/a/b?c=1#d"), "https://example.com");
  // 端口属于 origin，必须保留。
  assert.equal(normalizeLuanEndpointOrigin("http://127.0.0.1:7788/x"), "http://127.0.0.1:7788");
});

test("normalize：空值与非法协议一律抛错（不是回退到默认）", () => {
  for (const bad of ["", "   ", "not a url"]) {
    assert.throws(() => normalizeLuanEndpointOrigin(bad));
  }
  for (const unsafe of [
    "file:///etc/passwd",
    "javascript:alert(1)",
    "data:text/html,x",
    "ftp://example.com",
    "ws://example.com",
  ]) {
    assert.throws(
      () => normalizeLuanEndpointOrigin(unsafe),
      undefined,
      `${unsafe} 不该被当成合法端点`,
    );
  }
});

test("解析优先级：显式 override > 构建/环境注入 > 默认", () => {
  assert.equal(
    resolveLuanEndpointOrigin({ envBaseOrigin: "https://from-env.example" }),
    "https://from-env.example",
  );
  assert.equal(
    resolveLuanEndpointOrigin({
      envBaseOrigin: "https://from-env.example",
      overrideOrigin: "https://override.example",
    }),
    "https://override.example",
  );
  // 空白不算提供（否则一个空格就把地址清成空串）。
  assert.equal(
    resolveLuanEndpointOrigin({ envBaseOrigin: "   ", overrideOrigin: "  " }),
    DEFAULT_LUAN_ENDPOINT_ORIGIN,
  );
});

test("运行时端点：LUAN_BASE_URL 优先于 LUAN_ENDPOINT_ORIGIN，空白视为未设置", () => {
  assert.equal(
    resolveRuntimeLuanEndpointOrigin({
      LUAN_BASE_URL: "https://base.example",
      LUAN_ENDPOINT_ORIGIN: "https://origin.example",
    }),
    "https://base.example",
  );
  assert.equal(
    resolveRuntimeLuanEndpointOrigin({ LUAN_ENDPOINT_ORIGIN: "https://origin.example" }),
    "https://origin.example",
  );
  assert.equal(
    resolveRuntimeLuanEndpointOrigin({ LUAN_BASE_URL: "  ", LUAN_ENDPOINT_ORIGIN: "  " }),
    DEFAULT_LUAN_ENDPOINT_ORIGIN,
  );
  // override 压过两者（企业自托管走这条路）。
  assert.equal(
    resolveRuntimeLuanEndpointOrigin(
      { LUAN_BASE_URL: "https://base.example" },
      { overrideOrigin: "https://self-hosted.example" },
    ),
    "https://self-hosted.example",
  );
});

test("运行时环境身份：只有 test 是 test，其余（含缺省与大小写变体）都是 production", () => {
  assert.equal(resolveRuntimeLuanEnv({ LUAN_ENV: "test" }), "test");
  assert.equal(resolveRuntimeLuanEnv({ LUAN_ENV: "  TEST  " }), "test");
  assert.equal(resolveRuntimeLuanEnv({ LUAN_ENV: "production" }), "production");
  assert.equal(resolveRuntimeLuanEnv({ LUAN_ENV: "development" }), "production");
  assert.equal(resolveRuntimeLuanEnv({}), "production");
});

test("拼 URL：路径缺前导斜杠会补上，端点自身的路径不会重复", () => {
  assert.equal(
    buildRuntimeLuanApiUrl({ LUAN_BASE_URL: "https://a.example" }, "/api/v1/x"),
    "https://a.example/api/v1/x",
  );
  assert.equal(
    buildRuntimeLuanApiUrl({ LUAN_BASE_URL: "https://a.example" }, "api/v1/x"),
    "https://a.example/api/v1/x",
  );
  // 端点里带的路径在归一化时已被丢掉，拼接不会出现双斜杠。
  assert.equal(
    buildRuntimeLuanApiUrl({ LUAN_BASE_URL: "https://a.example/prefix/" }, "/api/v1/x"),
    "https://a.example/api/v1/x",
  );
});

test("URL 集合全部挂在同一个 origin 下（不会有一条漏回默认域）", () => {
  const urls = buildLuanEndpointUrls("https://self-hosted.example/base");
  // `origin` 自己不带尾斜杠，单独断言。
  const { origin, ...rest } = urls;
  for (const [key, value] of Object.entries(rest)) {
    assert.equal(
      value.startsWith("https://self-hosted.example/"),
      true,
      `${key} 没有挂在自托管 origin 下：${value}`,
    );
  }
  assert.equal(origin, "https://self-hosted.example");
  assert.equal(urls.apiBaseUrl, "https://self-hosted.example/api/v1");
  assert.equal(urls.webShareCallbackUrl, "https://self-hosted.example/cn/share/callback");
});

test("计划页 webview 信任：只认本实例 origin，官方默认域不再被单独放行", () => {
  const originalBaseUrl = process.env.LUAN_BASE_URL;
  const originalEndpointOrigin = process.env.LUAN_ENDPOINT_ORIGIN;
  try {
    delete process.env.LUAN_BASE_URL;
    delete process.env.LUAN_ENDPOINT_ORIGIN;
    // 没有配自己的地址时，本实例 origin 就等于默认域。
    assert.equal(resolveRuntimeLuanEndpointOrigin(), DEFAULT_LUAN_ENDPOINT_ORIGIN);
    assert.equal(isTrustedCodingPlanWebviewOrigin(DEFAULT_LUAN_ENDPOINT_ORIGIN), true);
    assert.equal(isTrustedCodingPlanWebviewOrigin(`${DEFAULT_LUAN_ENDPOINT_ORIGIN}/path`), true);

    // 部署指向自己的实例后，只有该实例 origin 可信；默认域不再是「永远可信」的第二条路径。
    process.env.LUAN_BASE_URL = "https://self-hosted.example";
    assert.equal(isTrustedCodingPlanWebviewOrigin("https://self-hosted.example"), true);
    assert.equal(isTrustedCodingPlanWebviewOrigin("https://self-hosted.example/path"), true);
    assert.equal(isTrustedCodingPlanWebviewOrigin(DEFAULT_LUAN_ENDPOINT_ORIGIN), false);
  } finally {
    if (originalBaseUrl === undefined) delete process.env.LUAN_BASE_URL;
    else process.env.LUAN_BASE_URL = originalBaseUrl;
    if (originalEndpointOrigin === undefined) delete process.env.LUAN_ENDPOINT_ORIGIN;
    else process.env.LUAN_ENDPOINT_ORIGIN = originalEndpointOrigin;
  }
});

test("计划页 webview 信任：伪造域与非法输入一律不可信", () => {
  assert.equal(isTrustedCodingPlanWebviewOrigin("https://evil.example"), false);
  // 前缀相同但不是同一个 origin 的域名必须被拒（这是最容易被写错的伪造点）。
  assert.equal(isTrustedCodingPlanWebviewOrigin("https://www.luanwork.com.evil.example"), false);
  assert.equal(isTrustedCodingPlanWebviewOrigin(null), false);
  assert.equal(isTrustedCodingPlanWebviewOrigin(undefined), false);
  assert.equal(isTrustedCodingPlanWebviewOrigin(""), false);
  assert.equal(isTrustedCodingPlanWebviewOrigin("not a url"), false);
});

test("计划页 webview 信任：回环地址只在 e2e 开关打开时可信", () => {
  assert.equal(isTrustedCodingPlanWebviewOrigin("http://127.0.0.1:5173"), false);
  assert.equal(
    isTrustedCodingPlanWebviewOrigin("http://127.0.0.1:5173", { e2eStoreBridgeEnabled: true }),
    true,
  );
  assert.equal(
    isTrustedCodingPlanWebviewOrigin("http://localhost:5173", { e2eStoreBridgeEnabled: true }),
    true,
  );
  // e2e 开关只放开回环，不放开任意域。
  assert.equal(
    isTrustedCodingPlanWebviewOrigin("https://evil.example", { e2eStoreBridgeEnabled: true }),
    false,
  );
});

test("pickProductEndpointEnv：只挑已知键、去掉空白值并 trim；官方 OAuth 键不再被投影", () => {
  const picked = pickProductEndpointEnv({
    LUAN_BASE_URL: "  https://a.example  ",
    LUAN_ENDPOINT_ORIGIN: "   ",
    LUAN_BUSINESS_BASE_URL: "  https://biz.example  ",
    ZAI_OAUTH_ORIGIN: "https://ignored.example",
    ZAI_OAUTH_CLIENT_ID: "client_ignored",
    ZAI_OAUTH_APP_ID: "app_ignored",
    SOME_OTHER_KEY: "x",
  });
  assert.deepEqual(picked, {
    LUAN_BASE_URL: "https://a.example",
    LUAN_BUSINESS_BASE_URL: "https://biz.example",
  });
});

test("业务基址：默认 = 部署自己的 origin，显式 LUAN_BUSINESS_BASE_URL 优先", () => {
  assert.equal(resolveZaiBusinessBaseUrl({}), DEFAULT_LUAN_ENDPOINT_ORIGIN);
  // 端点里带的路径在归一化时被丢掉；部署换地址后业务基址跟着换。
  assert.equal(
    resolveZaiBusinessBaseUrl({ LUAN_BASE_URL: "https://self-hosted.example/base" }),
    "https://self-hosted.example",
  );
  assert.equal(
    resolveZaiBusinessBaseUrl({
      LUAN_BASE_URL: "https://self-hosted.example",
      LUAN_BUSINESS_BASE_URL: "https://biz.self-hosted.example",
    }),
    "https://biz.self-hosted.example",
  );
  // 拼路径保留原行为：缺前导斜杠自动补，不会出现双斜杠。
  assert.equal(
    buildRuntimeZaiBusinessUrl(
      { LUAN_BASE_URL: "https://self-hosted.example" },
      "/api/biz/subscription/list",
    ),
    "https://self-hosted.example/api/biz/subscription/list",
  );
  assert.equal(
    buildRuntimeZaiBusinessUrl({ LUAN_BUSINESS_BASE_URL: "https://biz.example/" }, "api/biz/x"),
    "https://biz.example/api/biz/x",
  );
});

test("个人管理页：用部署自己的 origin 拼路径（官方管理页已不存在）", () => {
  assert.equal(
    buildBigModelCodingPlanPersonalManageUrl({ LUAN_BASE_URL: "https://self-hosted.example" }),
    "https://self-hosted.example/coding-plan/personal/overview",
  );
  assert.equal(
    buildBigModelCodingPlanPersonalManageUrl({}),
    `${DEFAULT_LUAN_ENDPOINT_ORIGIN}/coding-plan/personal/overview`,
  );
});

test("官方 OAuth 端点解析已下线：相关导出与运行时字段不再存在", async () => {
  const moduleExports = (await import("../src/luanEndpoint.js")) as Record<string, unknown>;
  for (const removed of [
    "DEFAULT_ZAI_OAUTH_ORIGIN",
    "DEFAULT_ZAI_OAUTH_CLIENT_ID",
    "DEFAULT_ZAI_BUSINESS_BASE_URL",
    "resolveZaiOAuthOrigin",
    "resolveZaiOAuthClientId",
    "buildZaiOAuthUrl",
    "buildRuntimeZaiOAuthUrl",
  ]) {
    assert.equal(removed in moduleExports, false, `${removed} 不该再导出`);
  }
  const config = resolveRuntimeProductEndpointConfig({
    LUAN_BASE_URL: "https://self-hosted.example",
  });
  assert.equal("zaiOAuthOrigin" in config, false);
  assert.equal("zaiOAuthClientId" in config, false);
  assert.equal(config.zaiBusinessBaseUrl, "https://self-hosted.example");
  assert.equal(config.luanEndpointOrigin, "https://self-hosted.example");
});
