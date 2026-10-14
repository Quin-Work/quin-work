import assert from "node:assert/strict";
import test from "node:test";
import { resolveClientAddress, resolveRequestProtocol } from "@luan/services";

/**
 * 客户端地址与协议解析契约（PRD-Luan-Work.md FR-4.5，P0「声明式信任反代」）。
 *
 * `X-Forwarded-*` 是客户端可以随意伪造的头。这一层的全部风险集中在一个判断上：
 * **什么时候可以相信它**。所以这里的每个用例都在验证一条边界，而不是验证「解析对不对」。
 *
 * 最关键的一条：`X-Forwarded-For` 的语义是**追加**（`client, proxy1, proxy2`），
 * 从右往左数才可信。从左往右取第一个值是典型的伪造漏洞——客户端塞一个头就能冒充任意地址。
 */

const TRUST_ONE_HOP = { trustedHops: 1 };
const TRUST_PRIVATE = { trustedProxies: ["10.0.0.0/8", "192.168.0.0/16", "::1"] };

// -----------------------------------------------
// 默认：不信任任何转发头
// -----------------------------------------------

test("未声明信任时完全不看转发头——忽略，而不是采信", () => {
  // 这是默认路径。伪造的 XFF 必须被完全无视。
  assert.equal(
    resolveClientAddress({ forwardedFor: "1.2.3.4", remoteAddress: "203.0.113.7" }),
    "203.0.113.7",
  );
  assert.equal(
    resolveClientAddress({ forwardedFor: "1.2.3.4", remoteAddress: "203.0.113.7", trust: {} }),
    "203.0.113.7",
    "空的信任配置等同于不信任",
  );
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "203.0.113.7",
      trust: { trustedProxies: [] },
    }),
    "203.0.113.7",
  );
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "203.0.113.7",
      trust: { trustedHops: 0 },
    }),
    "203.0.113.7",
  );
  assert.equal(
    resolveClientAddress({ forwardedFor: "1.2.3.4" }),
    undefined,
    "没有对端地址就没有答案",
  );
});

test("对端地址不可解析时也不采信转发头", () => {
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "not-an-ip",
      trust: TRUST_ONE_HOP,
    }),
    "not-an-ip",
    "宁可回落到原始值，也不能把伪造的转发头当成结论",
  );
});

// -----------------------------------------------
// 信任成立时：从右往左数
// -----------------------------------------------

test("一跳可信代理：取 XFF 的最右值", () => {
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "1.2.3.4",
  );
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "10.0.0.9",
      trust: TRUST_ONE_HOP,
    }),
    "1.2.3.4",
  );
});

test("客户端伪造的前缀不可信：只认最靠近我们、且未越过信任边界的那一跳", () => {
  // 攻击者自己塞了 `9.9.9.9` 在最左侧；一跳可信代理的情况下它不该被采信。
  assert.equal(
    resolveClientAddress({
      forwardedFor: "9.9.9.9, 1.2.3.4",
      remoteAddress: "10.0.0.9",
      trust: TRUST_ONE_HOP,
    }),
    "1.2.3.4",
    "从左往右取值就是伪造漏洞，必须取右侧第一跳",
  );

  // 信任两跳时才轮到更左侧的值。
  assert.equal(
    resolveClientAddress({
      forwardedFor: "9.9.9.9, 1.2.3.4",
      remoteAddress: "10.0.0.9",
      trust: { trustedHops: 2 },
    }),
    "9.9.9.9",
  );
});

test("对端不在可信集合里时，转发头整体作废", () => {
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "203.0.113.7",
      trust: TRUST_PRIVATE,
    }),
    "203.0.113.7",
    "直连的客户端不能靠塞一个头来改自己的来源",
  );
});

test("多跳链路：越过最后一个可信跳后停手", () => {
  // 真实链路 client(203.0.113.7) → p1(10.1.1.1) → p2(10.2.2.2) → us
  assert.equal(
    resolveClientAddress({
      forwardedFor: "203.0.113.7, 10.1.1.1",
      remoteAddress: "10.2.2.2",
      trust: TRUST_PRIVATE,
    }),
    "203.0.113.7",
  );

  // 只信任一跳时，p1 也被当成「客户端」——这正是配置过窄的可观测后果。
  assert.equal(
    resolveClientAddress({
      forwardedFor: "203.0.113.7, 10.1.1.1",
      remoteAddress: "10.2.2.2",
      trust: { trustedHops: 1 },
    }),
    "10.1.1.1",
  );
});

test("信任边界用尽后不再向左，链长度不足时回落到已确认的位置", () => {
  assert.equal(
    resolveClientAddress({ forwardedFor: "", remoteAddress: "10.0.0.9", trust: TRUST_PRIVATE }),
    "10.0.0.9",
    "没有转发头时应返回对端地址",
  );
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "10.0.0.9",
      trust: { trustedHops: 5 },
    }),
    "1.2.3.4",
    "声明了超过链路长度的跳数也不该越过最左值",
  );
});

test("链路中出现无法解析的条目时就此停下，不继续向左", () => {
  assert.equal(
    resolveClientAddress({
      forwardedFor: "9.9.9.9, garbage, ",
      remoteAddress: "10.0.0.9",
      trust: { trustedHops: 3 },
    }),
    "10.0.0.9",
    "遇到不可解析的条目时，最后一个可验证的位置就是对端地址本身",
  );
  assert.equal(
    resolveClientAddress({
      forwardedFor: "9.9.9.9, garbage",
      remoteAddress: "10.0.0.9",
      trust: { trustedHops: 3 },
    }),
    "10.0.0.9",
  );
});

// -----------------------------------------------
// 地址写法归一化
// -----------------------------------------------

test("IPv4-mapped IPv6 归一化为 IPv4，否则 IPv4 CIDR 配置永远匹配不上", () => {
  // 双栈 socket 上 Node 就用这种形式报告对端地址。
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4",
      remoteAddress: "::ffff:10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "1.2.3.4",
    "::ffff:10.0.0.9 必须能匹配 10.0.0.0/8",
  );
});

test("带端口与方括号的写法都能解析", () => {
  assert.equal(
    resolveClientAddress({
      forwardedFor: "1.2.3.4:5678",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "1.2.3.4",
  );
  assert.equal(
    resolveClientAddress({
      forwardedFor: "[2001:db8::1]:443",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "2001:db8::1",
  );
  assert.equal(
    resolveClientAddress({ forwardedFor: "::1", remoteAddress: "::1", trust: TRUST_PRIVATE }),
    "::1",
    "IPv6 可信地址也要能做精确匹配",
  );
});

test("逗号分隔的空白与空条目被忽略，取最右的有效值", () => {
  assert.equal(
    resolveClientAddress({
      forwardedFor: "  ,  1.2.3.4  , ",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "1.2.3.4",
  );
});

// -----------------------------------------------
// 协议解析
// -----------------------------------------------

test("协议：socket 已加密时直接是 https，且不会被转发头降级", () => {
  assert.equal(resolveRequestProtocol({ secure: true }), "https");
  assert.equal(
    resolveRequestProtocol({
      forwardedProto: "http",
      remoteAddress: "10.0.0.9",
      secure: true,
      trust: TRUST_PRIVATE,
    }),
    "https",
    "TLS 已终止在我们这里时，转发头不能把链接降级成 http",
  );
});

test("协议：未声明信任时不采信 X-Forwarded-Proto", () => {
  assert.equal(
    resolveRequestProtocol({ forwardedProto: "https", remoteAddress: "203.0.113.7" }),
    "http",
  );
  assert.equal(
    resolveRequestProtocol({
      forwardedProto: "https",
      remoteAddress: "203.0.113.7",
      trust: TRUST_PRIVATE,
    }),
    "http",
    "对端不可信时同样不采信",
  );
  assert.equal(resolveRequestProtocol({}), "http");
});

test("协议：信任成立时采信，且只接受 http / https 两个值", () => {
  assert.equal(
    resolveRequestProtocol({
      forwardedProto: "https",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "https",
  );
  assert.equal(
    resolveRequestProtocol({
      forwardedProto: "HTTPS",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "https",
    "大小写不敏感",
  );
  assert.equal(
    resolveRequestProtocol({
      forwardedProto: "http",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "http",
  );
  // 这个头会被直接写进用户看到的分享链接，非法值一律回落。
  for (const value of ["javascript:alert(1)", "https://evil.example", "", "ftp", "file"]) {
    assert.equal(
      resolveRequestProtocol({
        forwardedProto: value,
        remoteAddress: "10.0.0.9",
        trust: TRUST_PRIVATE,
      }),
      "http",
      `不该采信：${value}`,
    );
  }
});

test("协议：多值头只取第一个", () => {
  assert.equal(
    resolveRequestProtocol({
      forwardedProto: "https, http",
      remoteAddress: "10.0.0.9",
      trust: TRUST_PRIVATE,
    }),
    "https",
  );
});
