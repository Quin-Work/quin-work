import assert from "node:assert/strict";
import test from "node:test";
import {
  SHARED_TOKEN_COOKIE_NAME,
  allowsBearerSharedToken,
  buildSharedTokenClearingCookie,
  buildSharedTokenCookie,
  isStaticFallbackAllowed,
  isTokenProtectedPath,
  parseCookieHeader,
  readSharedToken,
} from "@luan/services";

/**
 * 两套 server 共用的凭据传送契约（PRD-Luan-Work.md FR-12 第一刀）。
 *
 * 这段逻辑此前在 `packages/server` 与 `packages/luan-server-cli` 各有一份，内容一致
 * 但没有共同来源——FR-12 点名的漂移风险。收敛后**只剩一份**，所以这里的断言同时是
 * 两个 server 的契约。
 *
 * 其中一条是**真实的缺陷修复**：`packages/server` 原先读 cookie 时不
 * `decodeURIComponent`，而写的时候用了 `encodeURIComponent`。凭据含需要转义的字符时，
 * query 那条路正常、cookie 那条路永远验证不过。
 */

const COOKIE = (value: string) => buildSharedTokenCookie(value).split(";")[0] ?? "";

// -----------------------------------------------
// 受保护前缀
// -----------------------------------------------

test("受保护前缀：/ws 与 /ws/*、/api/* 命中；/api 本身不命中", () => {
  for (const pathname of ["/ws", "/ws/", "/ws/host", "/api/server-info", "/api/auth/login"]) {
    assert.equal(isTokenProtectedPath(pathname), true, `${pathname} 应受保护`);
  }
  // `/api` 单独（无尾斜杠）**不受保护**：判定用的是 `startsWith("/api/")`。
  // 当前没有任何路由挂在 `/api` 上，它只会 404，所以不是漏洞；
  // 但如果将来加了这样一条路由，它会绕过闸门——写进测试是为了让那一刻必须显式决定。
  assert.equal(isTokenProtectedPath("/api"), false);

  for (const pathname of ["/", "/index.html", "/assets/app.js", "/wss", "/apix"]) {
    assert.equal(isTokenProtectedPath(pathname), false, `${pathname} 不应受保护`);
  }
  // 静态回退与受保护判定必须互补，否则 SPA 在开启鉴权时打不开。
  for (const pathname of ["/", "/index.html", "/ws", "/api/x"]) {
    assert.equal(isStaticFallbackAllowed(pathname), !isTokenProtectedPath(pathname));
  }
});

test("分享端点：写受保护、读对匿名开放、Bearer 覆盖整个 /shares 子树", () => {
  // 写：发布、上传、确认、撤销都不能对匿名访客开放，否则任何人都能往自托管实例塞制品，
  // 或把别人的分享撤掉。
  for (const pathname of [
    "/shares/preparations",
    "/shares/preparations/abc",
    "/shares/preparations/abc/artifacts",
    "/shares/preparations/abc/confirm",
    "/shares/revocations",
  ]) {
    assert.equal(isTokenProtectedPath(pathname), true, `${pathname} 应受保护`);
    // 客户端契约（conversationShareHttpClient）用 Bearer，没有 cookie 这条路。
    assert.equal(allowsBearerSharedToken(pathname), true, `${pathname} 应允许 Bearer`);
  }

  // 读：能力发现（发布流程第一步，此时还没有凭据）、预览、续写、制品下载都必须匿名可达。
  // 分享的意义就是「拿到链接的人能看」，把读放进闸门等于把分享关掉。
  //
  // 但 Bearer **可以**带——读端点的身份解析要用它判断 private 分享能不能读，
  // 而客户端的每一次分享调用（含 `getPreview`）都只带 Bearer。两者不是一回事：
  // 前者是「不拦」，后者是「认得出你是谁」。
  for (const pathname of [
    "/shares/capabilities",
    "/shares/abcd1234/preview",
    "/shares/abcd1234/continuation",
    "/shares/abcd1234/artifacts/artifact-1",
  ]) {
    assert.equal(isTokenProtectedPath(pathname), false, `${pathname} 不应受保护`);
    assert.equal(allowsBearerSharedToken(pathname), true, `${pathname} 应允许 Bearer`);
  }

  // 共享凭据的 Bearer 通道是**分享专属**的：/api/*、/ws 维持「只认 ?token= 与 cookie」。
  // 两处反向断言在 core 的测试里（server-info / team-routes），这里守住边界本身。
  for (const pathname of ["/api/server-info", "/api/teams/1/members", "/ws", "/ws/host"]) {
    assert.equal(allowsBearerSharedToken(pathname), false, `${pathname} 不得接受共享凭据 Bearer`);
  }
  // 前缀匹配不能宽到把别的东西卷进来。
  assert.equal(allowsBearerSharedToken("/shares-other"), false);
});

// -----------------------------------------------
// cookie 解析
// -----------------------------------------------

test("cookie 解析：多值、空白、无值、非法条目都要有确定行为", () => {
  const parsed = parseCookieHeader("a=1; b=2 ;  =3; c=; d");
  assert.equal(parsed.get("a"), "1");
  assert.equal(parsed.get("b"), "2");
  assert.equal(parsed.get("c"), undefined, "空值不入表");
  assert.equal(parsed.get("d"), undefined, "无等号的条目跳过");
  assert.equal(parseCookieHeader(undefined).size, 0);
  assert.equal(parseCookieHeader("").size, 0);
});

test("cookie 值必须解码——这正是原 packages/server 的静默缺陷", () => {
  // 写入用 encodeURIComponent，读取必须 decodeURIComponent。
  const token = "tok en/with+specials=and%percent";
  const encoded = `${SHARED_TOKEN_COOKIE_NAME}=${encodeURIComponent(token)}`;

  assert.equal(parseCookieHeader(encoded).get(SHARED_TOKEN_COOKIE_NAME), token);
  // 若漏了解码，这里会拿到编码后的串并导致验证失败。
  assert.notEqual(
    parseCookieHeader(encoded).get(SHARED_TOKEN_COOKIE_NAME),
    encodeURIComponent(token),
  );
});

test("非法百分号转义保留原值，而不是整条丢弃", () => {
  const parsed = parseCookieHeader(`${SHARED_TOKEN_COOKIE_NAME}=%E0%A4%A`);
  assert.equal(parsed.get(SHARED_TOKEN_COOKIE_NAME), "%E0%A4%A");
});

test("写入与解析成对：构造出的 cookie 一定能被解析回原值", () => {
  for (const token of ["simple", "with space", "with/slash+plus", "百分号%", "a=b;c"]) {
    const header = buildSharedTokenCookie(token).split(";")[0] ?? "";
    assert.equal(
      parseCookieHeader(header).get(SHARED_TOKEN_COOKIE_NAME),
      token,
      `往返失败：${token}`,
    );
  }
});

// -----------------------------------------------
// 取值
// -----------------------------------------------

test("取凭据：query 优先于 cookie，并如实报告来源", () => {
  const fromQuery = readSharedToken({
    cookieHeader: COOKIE("from-cookie"),
    requestUrl: "https://example.test/api/server-info?token=from-query",
  });
  assert.deepEqual(fromQuery, { source: "query", token: "from-query" });

  const fromCookie = readSharedToken({
    cookieHeader: COOKIE("from-cookie"),
    requestUrl: "https://example.test/api/server-info",
  });
  assert.deepEqual(fromCookie, { source: "cookie", token: "from-cookie" });

  const none = readSharedToken({ requestUrl: "https://example.test/api/server-info" });
  assert.equal(none, undefined);
});

test("取凭据：Bearer 优先于 cookie——显式凭据必须压过环境里残留的旧 cookie", () => {
  const fromBearer = readSharedToken({
    authorizationHeader: "Bearer from-bearer",
    cookieHeader: COOKIE("from-cookie"),
    requestUrl: "https://example.test/shares/preparations",
  });
  assert.deepEqual(fromBearer, { source: "bearer", token: "from-bearer" });

  // 大小写与多余空白都要容忍：header 名大小写不敏感，方案名按 RFC 7235 也是。
  for (const header of ["bearer x", "BEARER x", "Bearer   x  ", "  Bearer x"]) {
    assert.deepEqual(
      readSharedToken({
        authorizationHeader: header,
        requestUrl: "https://example.test/shares/preparations",
      }),
      { source: "bearer", token: "x" },
      `${header} 应解析为 bearer`,
    );
  }

  // 非 Bearer 方案不当命中（Basic/Digest 不能被当成共享凭据），回落 cookie。
  for (const header of ["Basic Zm9v", "Bearer", "Bearer   ", "Token x"]) {
    assert.deepEqual(
      readSharedToken({
        authorizationHeader: header,
        cookieHeader: COOKIE("from-cookie"),
        requestUrl: "https://example.test/shares/preparations",
      }),
      { source: "cookie", token: "from-cookie" },
      `${header} 不应被当成 bearer`,
    );
  }

  // query 仍然最高：首跳链接不能被一个过期的 Authorization 头遮住。
  assert.deepEqual(
    readSharedToken({
      authorizationHeader: "Bearer from-bearer",
      cookieHeader: COOKIE("from-cookie"),
      requestUrl: "https://example.test/shares/preparations?token=from-query",
    }),
    { source: "query", token: "from-query" },
  );
});

test("取凭据：query 里的空值不当命中，回落 cookie", () => {
  // 只有非空才视为命中，否则空 ?token= 会遮住本来有效的 cookie。
  const reading = readSharedToken({
    cookieHeader: COOKIE("from-cookie"),
    requestUrl: "https://example.test/api/server-info?token=",
  });
  assert.deepEqual(reading, { source: "cookie", token: "from-cookie" });

  const whitespace = readSharedToken({
    cookieHeader: COOKIE("from-cookie"),
    requestUrl: "https://example.test/api/server-info?token=%20",
  });
  assert.deepEqual(whitespace, { source: "cookie", token: "from-cookie" });
});

test("取凭据：cookie 名必须精确匹配，取到的是解码后的值", () => {
  assert.deepEqual(
    readSharedToken({
      cookieHeader: "other=1; luan_lite_token=se%20cret; another=2",
      requestUrl: "https://example.test/api/server-info",
    }),
    { source: "cookie", token: "se cret" },
  );
  assert.equal(
    readSharedToken({
      cookieHeader: "luan_lite_token_extra=1",
      requestUrl: "https://example.test/api/server-info",
    }),
    undefined,
  );
});

test("下发的 cookie 带 HttpOnly / SameSite=Lax；清除用的带 Max-Age=0", () => {
  const set = buildSharedTokenCookie("t");
  assert.match(set, /^luan_lite_token=/);
  assert.match(set, /HttpOnly/);
  assert.match(set, /SameSite=Lax/);
  assert.match(set, /Path=\//);

  const cleared = buildSharedTokenClearingCookie();
  assert.match(cleared, /Max-Age=0/);
  assert.match(cleared, /^luan_lite_token=;/);
});
