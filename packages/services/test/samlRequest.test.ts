import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import test from "node:test";
import {
  SAML_NAME_ID_FORMATS,
  buildSamlAuthnRequest,
  buildSamlPostFormFields,
  buildSamlRedirectQuery,
  buildSpMetadata,
  createSamlRequestId,
  escapeXmlText,
} from "@luan/services/sso";

/**
 * SAML 的 SP 侧构造（PRD-Luan-Work.md FR-9.8 生成部分）。
 *
 * 这组用例守的是**管理员照着填进 IdP 的那些值**：元数据、AuthnRequest、两种绑定。
 * 生成错了的症状是"IdP 说请求无法解析"或"断言回传到了错的地址"，而排查成本很高；
 * 验证部分（XMLDSig）本轮不做，理由见模块注释。
 */

test("元数据：属性齐全、XML 转义、SLO 可选", () => {
  const xml = buildSpMetadata({ acsUrl: "https://core.example.com/saml/acs", entityId: "https://core.example.com/saml" });
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/u);
  assert.match(xml, /entityID="https:\/\/core\.example\.com\/saml"/u);
  assert.match(xml, /WantAssertionsSigned="true"/u, "默认要求签名断言：不签名就无法验证来源");
  assert.match(xml, /AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2\.0:bindings:HTTP-POST"/u);
  assert.match(xml, /Location="https:\/\/core\.example\.com\/saml\/acs"/u);
  assert.match(xml, new RegExp(SAML_NAME_ID_FORMATS.emailAddress, "u"));
  assert.equal(xml.includes("SingleLogoutService"), false, "没给 SLO 就不该出现该元素");

  const withSlo = buildSpMetadata({
    acsUrl: "https://c.example.com/acs",
    entityId: "https://c.example.com",
    nameIdFormat: SAML_NAME_ID_FORMATS.persistent,
    sloUrl: "https://c.example.com/saml/slo",
  });
  assert.match(withSlo, /SingleLogoutService/u);
  assert.match(withSlo, new RegExp(SAML_NAME_ID_FORMATS.persistent, "u"));

  // 转义：实体 id 里带 & 与引号时不能把 XML 撑破。
  const escaped = buildSpMetadata({ acsUrl: "https://c.example.com/acs?a=1&b=2", entityId: 'x"y' });
  assert.match(escaped, /a=1&amp;b=2/u);
  assert.match(escaped, /entityID="x&quot;y"/u);
});

test("请求 id：必须以字母或下划线开头（SAML 对 ID 的硬要求）", () => {
  const id = createSamlRequestId("a1b2c3");
  assert.equal(id, "_a1b2c3");
  assert.throws(() => createSamlRequestId("///"), /不能为空/u);
});

test("AuthnRequest：属性顺序与命名空间按规范，ACS 与 Issuer 原样带上", () => {
  const xml = buildSamlAuthnRequest({
    acsUrl: "https://core.example.com/saml/acs",
    destination: "https://idp.example.com/sso",
    issueInstant: "2026-09-23T08:00:00Z",
    issuer: "https://core.example.com/saml",
    requestId: "_req1",
  });
  // `ID`/`Version`/`IssueInstant` 必须先出现——顺序错了有些 IdP 直接拒。
  assert.match(xml, /ID="_req1" Version="2\.0" IssueInstant="2026-09-23T08:00:00Z" Destination="https:\/\/idp\.example\.com\/sso"/u);
  assert.match(xml, /AssertionConsumerServiceURL="https:\/\/core\.example\.com\/saml\/acs"/u);
  assert.match(xml, /ProtocolBinding="urn:oasis:names:tc:SAML:2\.0:bindings:HTTP-POST"/u);
  assert.match(xml, /<saml:Issuer>https:\/\/core\.example\.com\/saml<\/saml:Issuer>/u);
  assert.match(xml, /<samlp:NameIDPolicy/u);
});

test("Redirect binding：必须 raw DEFLATE + base64 + URL 编码（带 zlib 头会被 IdP 拒）", () => {
  const xml = buildSamlAuthnRequest({
    acsUrl: "https://c.example.com/acs",
    issueInstant: "2026-09-23T08:00:00Z",
    issuer: "https://c.example.com",
    requestId: "_r2",
  });
  const query = buildSamlRedirectQuery({ authnRequestXml: xml, relayState: "flow-1" });
  const parameters = new URLSearchParams(query);
  assert.equal(parameters.get("RelayState"), "flow-1");
  const decoded = inflateRawSync(Buffer.from(parameters.get("SAMLRequest") ?? "", "base64")).toString("utf8");
  assert.equal(decoded, xml, "解压后必须逐字回到原 XML");
  // 没给 RelayState 时不留空参数。
  assert.equal(buildSamlRedirectQuery({ authnRequestXml: xml }).includes("RelayState"), false);
});

test("POST binding：base64 而不是压缩，RelayState 可选", () => {
  const xml = buildSamlAuthnRequest({
    acsUrl: "https://c.example.com/acs",
    issueInstant: "2026-09-23T08:00:00Z",
    issuer: "https://c.example.com",
    requestId: "_r3",
  });
  const fields = buildSamlPostFormFields({ authnRequestXml: xml, relayState: "flow-2" });
  assert.equal(Buffer.from(fields.SAMLRequest, "base64").toString("utf8"), xml);
  assert.equal(fields.RelayState, "flow-2");
  assert.deepEqual(buildSamlPostFormFields({ authnRequestXml: xml }), {
    SAMLRequest: Buffer.from(xml, "utf8").toString("base64"),
  });
});

test("转义：五个实体都换，且 & 先换（否则会出现 &amp;lt; 这种双重转义）", () => {
  assert.equal(escapeXmlText("a&b<c>d\"e'f"), "a&amp;b&lt;c&gt;d&quot;e&apos;f");
  assert.equal(escapeXmlText("&amp;"), "&amp;amp;", "已经转义过的文本会被再转义一次——这是文本语义的正确结果");
});
