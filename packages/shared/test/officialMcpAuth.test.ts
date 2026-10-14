import assert from "node:assert/strict";
import test from "node:test";
import {
  OFFICIAL_MCP_AUTH_FAILURE_REASONS,
  OFFICIAL_MCP_AUTH_HEADER_NAMES,
  OFFICIAL_MCP_AUTH_META_KEY,
  OFFICIAL_MCP_AUTH_PORT_FAILURE_REASONS,
  OFFICIAL_MCP_RESERVED_HEADER_NAMES,
  findOfficialMcpReservedHeaders,
  isOfficialMcpReservedHeaderName,
} from "../src/official-mcp-auth.js";

/**
 * 官方 MCP 的保留头与身份常量（安全边界）。
 *
 * 保留头的作用是**阻止 Plugin 用静态配置伪造或覆盖身份凭证**：
 * SDK 组装请求头时 `requestInit.headers` 优先级更高，所以静态 header 一旦能写进去，
 * 就等于让 Plugin 自带一份凭证冒用官方端点。三条要钉死：
 *
 * 1. 判定**大小写不敏感**且去空白（否则 `AUTHORIZATION` 会绕过黑名单）；
 * 2. 头名清单要含**已不再发送但仍有效**的历史头（`x-coding-plan-api-key`）——
 *    它不在头名表里，必须显式列出；
 * 3. `_meta` 键是**跨语言协议常量**，改名等于破坏所有已发布插件。
 */

test("身份头常量与 _meta 键是稳定的（_meta 键改名等于破坏已发布插件）", () => {
  assert.deepEqual(OFFICIAL_MCP_AUTH_HEADER_NAMES, {
    authorization: "Authorization",
    codingPlanAuthorization: "X-Bigmodel-Authorization",
    organization: "Bigmodel-Organization",
    project: "Bigmodel-Project",
    targetType: "Bigmodel-Target-Type",
  });
  assert.equal(OFFICIAL_MCP_AUTH_META_KEY, "com.quin/official-mcp-auth");
});

test("保留头清单：身份头全都在，且统一小写", () => {
  for (const name of Object.values(OFFICIAL_MCP_AUTH_HEADER_NAMES)) {
    assert.equal(
      OFFICIAL_MCP_RESERVED_HEADER_NAMES.includes(name.toLowerCase()),
      true,
      `${name} 应在保留头清单里`,
    );
  }
  for (const name of OFFICIAL_MCP_RESERVED_HEADER_NAMES) {
    assert.equal(name, name.toLowerCase(), `${name} 应是小写`);
  }
});

test("保留头清单：含已不再发送但服务端仍认的历史头（放开等于允许冒用）", () => {
  assert.equal(OFFICIAL_MCP_RESERVED_HEADER_NAMES.includes("x-coding-plan-api-key"), true);
});

test("保留头清单：协议头也禁止（静态配置能覆盖 SDK 组装的 session id）", () => {
  assert.equal(OFFICIAL_MCP_RESERVED_HEADER_NAMES.includes("mcp-session-id"), true);
  assert.equal(OFFICIAL_MCP_RESERVED_HEADER_NAMES.includes("mcp-protocol-version"), true);
});

test("判定大小写不敏感且去空白（否则大小写变体就是绕过口子）", () => {
  for (const variant of ["Authorization", "AUTHORIZATION", "authorization", "  Authorization  "]) {
    assert.equal(isOfficialMcpReservedHeaderName(variant), true, variant);
  }
  // 注意：只有 codingPlanAuthorization 带 `X-` 前缀，organization / project / targetType 没有。
  for (const variant of ["Bigmodel-Organization", "bigmodel-organization", "BIGMODEL-PROJECT"]) {
    assert.equal(isOfficialMcpReservedHeaderName(variant), true, variant);
  }
  assert.equal(isOfficialMcpReservedHeaderName("X-Bigmodel-Authorization"), true);
  assert.equal(isOfficialMcpReservedHeaderName("mcp-session-id"), true);
});

test("判定：普通自定义头不受影响", () => {
  for (const name of ["X-My-Header", "Accept", "Content-Type", ""]) {
    assert.equal(isOfficialMcpReservedHeaderName(name), false, name);
  }
  // 只差一个字符的近似名不误判。
  assert.equal(isOfficialMcpReservedHeaderName("authorizations"), false);
  assert.equal(isOfficialMcpReservedHeaderName("mcp-session-ids"), false);
});

test("查找命中：返回小写、去重且稳定排序", () => {
  const hits = findOfficialMcpReservedHeaders({
    AUTHORIZATION: "Bearer x",
    "mcp-protocol-version": "1",
    "X-Custom": "ok",
    "Mcp-Session-Id": "s",
  });
  // 大小写变体去重成小写，且排序稳定（同一输入永远同一结果）。
  assert.deepEqual(hits, ["authorization", "mcp-protocol-version", "mcp-session-id"]);
  assert.deepEqual(hits, [...hits].sort());
});

test("查找命中：无配置或无命中时返回空数组（调用方不必判 undefined）", () => {
  assert.deepEqual(findOfficialMcpReservedHeaders(undefined), []);
  assert.deepEqual(findOfficialMcpReservedHeaders({}), []);
  assert.deepEqual(findOfficialMcpReservedHeaders({ "X-Custom": "ok" }), []);
});

test("失败分类：端口层比会话层多一个来源不可信，且保持顺序", () => {
  assert.deepEqual(
    [...OFFICIAL_MCP_AUTH_FAILURE_REASONS],
    ["official_auth_unavailable", "official_auth_plan_required"],
  );
  assert.deepEqual(
    [...OFFICIAL_MCP_AUTH_PORT_FAILURE_REASONS],
    ["official_auth_unavailable", "official_auth_plan_required", "official_mcp_origin_untrusted"],
  );
  // 会话层是端口层的子集（不得出现端口层没有的失败原因）。
  for (const reason of OFFICIAL_MCP_AUTH_FAILURE_REASONS) {
    assert.equal(OFFICIAL_MCP_AUTH_PORT_FAILURE_REASONS.includes(reason), true, reason);
  }
});
