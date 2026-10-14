import assert from "node:assert/strict";
import test from "node:test";
import {
  QUIN_CUA_OFFICIAL_MCP_NAMESPACE_NAME,
  QUIN_CUA_OFFICIAL_PLUGIN_ID,
  getMcpServerRequestHeaders,
  isQuinCuaMcpCommand,
  isQuinCuaMcpPackageArg,
} from "../src/mcp.js";

/**
 * quin-cua MCP server 的识别（fail-closed 安全边界）。
 *
 * 判定错的方向决定后果：**漏判**会让 Python/uvx 自己持有系统权限（绕过 broker，fail-open）；
 * **过判**只是多注入一个 broker socket。所以这里的设计是"宁可过判也不漏判"，
 * 测试也就按两个方向分别钉：① 各种包规格写法必须都被认出来；② 名字相近但**不是**
 * 它的包（如 `quin-cua-proxy`）不能被误判成它。
 *
 * desktop 的 broker resolver 与 CLI 的 mcp-config 两条注入链路共用这一份判定，
 * 所以这个文件同时保护两条链路的一致性。
 */

test("官方身份常量是稳定的（判定与注入都引用它们）", () => {
  assert.equal(QUIN_CUA_OFFICIAL_PLUGIN_ID, "computer-use@zcode-plugins-official");
  assert.equal(QUIN_CUA_OFFICIAL_MCP_NAMESPACE_NAME, "plugin:computer-use:computer-use");
});

test("包规格：精确名与常见版本/extras 写法都认", () => {
  for (const spec of ["quin-cua", "quin-cua[macos]", "quin-cua@1.2.3", "quin-cua==1.2.3"]) {
    assert.equal(isQuinCuaMcpPackageArg(spec), true, spec);
  }
});

test("包规格：下划线写法归一后同样认（PyPI 视 _ 与 - 等价）", () => {
  assert.equal(isQuinCuaMcpPackageArg("quin_cua"), true);
  assert.equal(isQuinCuaMcpPackageArg("quin_cua==1.0.0"), true);
});

test("包规格：git / 本地路径形态认（按路径叶子判定）", () => {
  for (const spec of [
    "/opt/bin/quin-cua",
    "git+https://example.com/repo/quin-cua.git@v1",
    "git+https://example.com/repo/quin-cua",
    "./vendor/quin-cua",
  ]) {
    assert.equal(isQuinCuaMcpPackageArg(spec), true, spec);
  }
});

test("包规格：点号子模块认（python -m quin_cua.server 这类）", () => {
  assert.equal(isQuinCuaMcpPackageArg("quin_cua.server"), true);
  assert.equal(isQuinCuaMcpPackageArg("quin-cua.server"), true);
});

test("包规格：名字相近但**不是**它的包不误判（fail-closed 也不能乱开）", () => {
  for (const other of [
    "quin-cua-proxy",
    "quin-cua-cli",
    "notquin-cua",
    "quin-cuaX",
    "other-package",
    "",
  ]) {
    assert.equal(isQuinCuaMcpPackageArg(other), false, other);
  }
});

test("command 判定：裸名、绝对路径、包规格三种写法都认", () => {
  assert.equal(isQuinCuaMcpCommand("quin-cua"), true);
  assert.equal(isQuinCuaMcpCommand("/opt/bin/quin-cua"), true);
  assert.equal(isQuinCuaMcpCommand("quin-cua@1.2.3"), true);
  assert.equal(isQuinCuaMcpCommand("quin_cua"), true);
});

test("command 判定：结尾带路径分隔符仍认（去掉尾分隔符后取叶子，否则漏判成 fail-open）", () => {
  assert.equal(isQuinCuaMcpCommand("/opt/bin/quin-cua/"), true);
  assert.equal(isQuinCuaMcpCommand("C:\\tools\\quin-cua\\"), true);
});

test("command 判定：不相关命令一律 false", () => {
  for (const command of ["node", "npx", "uvx", "python", "/usr/bin/python3", ""]) {
    assert.equal(isQuinCuaMcpCommand(command), false, command);
  }
});

test("请求头：headers 与 http_headers 两种写法都读，缺失时返回 undefined", () => {
  assert.deepEqual(getMcpServerRequestHeaders({ headers: { A: "1" } } as never), { A: "1" });
  assert.deepEqual(getMcpServerRequestHeaders({ http_headers: { B: "2" } } as never), { B: "2" });
  // 两者都有时以 camelCase 的 headers 为准。
  assert.deepEqual(
    getMcpServerRequestHeaders({ headers: { A: "1" }, http_headers: { B: "2" } } as never),
    { A: "1" },
  );
  assert.equal(getMcpServerRequestHeaders({} as never), undefined);
});
