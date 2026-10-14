import assert from "node:assert/strict";
import test from "node:test";
import { parseTrustedProxyConfig } from "@quin/services";

/**
 * 可信代理配置解析契约（PRD-Quin-Work.md FR-4.5，P0）。
 *
 * 核心要求是 **fail loud**：一个写错的 CIDR 如果被静默跳过，表现是
 * 「按文档配了可信代理，但来源地址始终是代理地址」——限流退化成全局，而日志里一条错误都没有。
 * 这类「配置了但不生效」的故障最难排查，所以解析阶段必须报错。
 */

test("空输入返回 undefined（表示不信任任何转发头）", () => {
  assert.equal(parseTrustedProxyConfig({}), undefined);
  assert.equal(parseTrustedProxyConfig({ trustedProxies: "" }), undefined);
  assert.equal(parseTrustedProxyConfig({ trustedProxies: "  ,  , " }), undefined);
  assert.equal(parseTrustedProxyConfig({ trustedHops: 0 }), undefined, "0 跳等同于不信任");
  assert.equal(parseTrustedProxyConfig({ trustedHops: "0" }), undefined);
});

test("地址与 CIDR 都接受，逗号分隔且忽略空白", () => {
  assert.deepEqual(parseTrustedProxyConfig({ trustedProxies: "10.0.0.0/8" }), {
    trustedProxies: ["10.0.0.0/8"],
  });
  assert.deepEqual(
    parseTrustedProxyConfig({ trustedProxies: " 10.0.0.0/8 , 192.168.0.0/16 ,::1 " }),
    { trustedProxies: ["10.0.0.0/8", "192.168.0.0/16", "::1"] },
  );
  assert.deepEqual(parseTrustedProxyConfig({ trustedProxies: "203.0.113.7" }), {
    trustedProxies: ["203.0.113.7"],
  });
});

test("写错的地址或 CIDR 必须报错，而不是被静默跳过", () => {
  for (const value of [
    "10.0.0.0/33", // IPv4 前缀超出 32
    "10.0.0.256", // 非法八位组
    "::1/129", // IPv6 前缀超出 128
    "not-an-ip",
    "10.0.0.0/",
    "10.0.0.0/8, garbage",
  ]) {
    assert.throws(
      () => parseTrustedProxyConfig({ trustedProxies: value }),
      (error: Error) => {
        assert.match(error.message, /Invalid trusted proxy entries/);
        // 错误信息必须指出**具体哪一条**不可用，否则运营得逐个手试。
        assert.match(error.message, /CIDR|IP address/i);
        return true;
      },
      `应当报错：${value}`,
    );
  }
});

test("报错信息里点名了出问题的条目", () => {
  assert.throws(
    () => parseTrustedProxyConfig({ trustedProxies: "10.0.0.0/8, 999.1.1.1" }),
    (error: Error) => {
      assert.match(error.message, /999\.1\.1\.1/);
      assert.equal(error.message.includes("10.0.0.0/8,"), true, "有效条目也应出现在上下文里");
      return true;
    },
  );
});

test("跳数：接受数字与数字字符串，拒绝负数与非整数", () => {
  assert.deepEqual(parseTrustedProxyConfig({ trustedHops: 2 }), { trustedHops: 2 });
  assert.deepEqual(parseTrustedProxyConfig({ trustedHops: " 2 " }), { trustedHops: 2 });

  for (const value of ["-1", "1.5", "abc", ""]) {
    if (value === "") {
      assert.equal(parseTrustedProxyConfig({ trustedHops: value }), undefined);
      continue;
    }
    assert.throws(
      () => parseTrustedProxyConfig({ trustedHops: value }),
      /Invalid trusted proxy hop count/,
      `应当报错：${value}`,
    );
  }
});

test("地址与跳数可以同时声明（或的关系）", () => {
  assert.deepEqual(parseTrustedProxyConfig({ trustedHops: "1", trustedProxies: "10.0.0.0/8" }), {
    trustedHops: 1,
    trustedProxies: ["10.0.0.0/8"],
  });
  // 只有跳数时不应凭空产生 trustedProxies 字段。
  assert.deepEqual(parseTrustedProxyConfig({ trustedHops: 1 }), { trustedHops: 1 });
  // 只有地址时不应产生 trustedHops: 0（0 在判定里等同于不信任，会造成歧义）。
  assert.equal(
    "trustedHops" in (parseTrustedProxyConfig({ trustedProxies: "10.0.0.0/8" }) ?? {}),
    false,
  );
});

test("主机名不被接受：信任列表必须是地址或 CIDR", () => {
  // 主机名要经过 DNS 解析，解析结果可变且可被劫持——用它做信任判断等于把边界交给 DNS。
  assert.throws(() => parseTrustedProxyConfig({ trustedProxies: "proxy.internal" }), /Invalid/);
  assert.throws(() => parseTrustedProxyConfig({ trustedProxies: "localhost" }), /Invalid/);
});
