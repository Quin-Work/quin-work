import assert from "node:assert/strict";
import test from "node:test";
import { resolveSsoNextTarget } from "../src/server-core/ssoNext.js";

/**
 * SSO 的 `next` 校验（FR-9.8）。
 *
 * 这些用例守的是一件事：**回调末尾会把这个值原样交给浏览器**。放行了 `//evil.com`、
 * `javascript:` 或内网地址，自托管实例就成了一个"域名看起来是我们自己的"跳板。
 */

const PUBLIC_INSTANCE = { publicBaseUrl: "https://work.example.com" };
const PRIVATE_INSTANCE = { publicBaseUrl: "http://localhost:8787" };

test("站内路径：原样放行", () => {
  assert.equal(resolveSsoNextTarget("/share/abc123", PUBLIC_INSTANCE), "/share/abc123");
  assert.equal(resolveSsoNextTarget("/", PUBLIC_INSTANCE), "/");
});

test("协议相对与反斜杠变体：拒绝（浏览器会当成跨站主机）", () => {
  assert.equal(resolveSsoNextTarget("//evil.example.com", PUBLIC_INSTANCE), undefined);
  assert.equal(resolveSsoNextTarget("/\\evil.example.com", PUBLIC_INSTANCE), undefined);
});

test("控制字符：拒绝（拼进响应头就是注入）", () => {
  assert.equal(resolveSsoNextTarget("/share/abc\r\nSet-Cookie: x=1", PUBLIC_INSTANCE), undefined);
  assert.equal(resolveSsoNextTarget("/share/abc\u0000", PUBLIC_INSTANCE), undefined);
});

test("同源绝对地址：放行（反代/多域名部署下授权与回调可能不同主机名）", () => {
  assert.equal(
    resolveSsoNextTarget("https://work.example.com/share/abc", PUBLIC_INSTANCE),
    "https://work.example.com/share/abc",
  );
});

test("跨站地址：公网实例一律拒绝", () => {
  assert.equal(resolveSsoNextTarget("https://evil.example.com/x", PUBLIC_INSTANCE), undefined);
  assert.equal(resolveSsoNextTarget("http://10.0.0.5/x", PUBLIC_INSTANCE), undefined);
  assert.equal(resolveSsoNextTarget("javascript:alert(1)", PUBLIC_INSTANCE), undefined);
});

test("私有网段：只有实例自己就是私有网段时才放行（Vite dev 页面与实例通常不同源）", () => {
  assert.equal(
    resolveSsoNextTarget("http://192.168.1.9:5173/share/abc", PRIVATE_INSTANCE),
    "http://192.168.1.9:5173/share/abc",
  );
  assert.equal(resolveSsoNextTarget("https://evil.example.com/x", PRIVATE_INSTANCE), undefined);
});

test("空值：当作没带，不报错", () => {
  assert.equal(resolveSsoNextTarget(undefined, PUBLIC_INSTANCE), undefined);
  assert.equal(resolveSsoNextTarget("", PUBLIC_INSTANCE), undefined);
  assert.equal(resolveSsoNextTarget("   ", PUBLIC_INSTANCE), undefined);
});
