import { deflateRawSync } from "node:zlib";

/**
 * SAML 2.0 的**服务提供方（SP）侧构造**（PRD-Quin-Work.md FR-9.8）。
 *
 * 这一层只做**生成**，不做验证——这是刻意的切分：
 *
 * - 生成部分（SP 元数据、AuthnRequest）是纯字符串拼接 + 转义，正确性可以完全靠用例钉住，
 *   而且它是**接入 IdP 的第一步**（管理员要把这些值填进 Okta / Entra / Keycloak）。
 * - **验证部分（XMLDSig 签名校验）本轮不做**，因为它需要**规范化 XML（C14N）**：
 *   手写 C14N 是出了名的容易错，而"验签写错了"的后果是伪造的断言被当成合法登录——比没有 SAML 更糟。
 *   正确做法是引入经过验证的 XMLDSig 实现（并走本仓库的第三方依赖流程），这需要一次明确的依赖决定。
 *   在那之前，**ACS 端点必须拒绝一切断言**（fail-closed），而不是"解析出来看着像就放行"。
 *
 * 因此本模块的产物只用于**配置 IdP**；它不参与任何"这个人是谁"的判定。
 */

/** SAML 的 NameID 格式（最常用的两种）。 */
export const SAML_NAME_ID_FORMATS = {
  /** 邮箱式（多数 IdP 默认）。 */
  emailAddress: "urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress",
  /** 持久化伪匿名 id：换 IdP 配置或用户改名后仍稳定，**多租户/不允许暴露邮箱时用这个**。 */
  persistent: "urn:oasis:names:tc:SAML:2.0:nameid-format:persistent",
} as const;

export type SamlNameIdFormat = (typeof SAML_NAME_ID_FORMATS)[keyof typeof SAML_NAME_ID_FORMATS];

/** XML 文本转义：属性值与文本节点共用一套（`&` 必须第一个换）。 */
export function escapeXmlText(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

export interface SamlSpMetadataInput {
  /** SP 实体 id（管理员要填进 IdP 的 Audience/Entity ID）。 */
  readonly entityId: string;
  /** ACS 地址（断言回传地址）。 */
  readonly acsUrl: string;
  /** 要求 IdP 对断言签名（**强烈建议**；不签名时我们无法验证来源）。 */
  readonly wantAssertionsSigned?: boolean | undefined;
  /** 期望的 NameID 格式；缺省 `emailAddress`。 */
  readonly nameIdFormat?: SamlNameIdFormat | undefined;
  /** SLO 地址（单点登出）；不提供时不影响登录。 */
  readonly sloUrl?: string | undefined;
}

/** 生成 SP 元数据 XML（给 IdP 管理员导入/对照）。 */
export function buildSpMetadata(input: SamlSpMetadataInput): string {
  const wantSigned = input.wantAssertionsSigned !== false;
  const nameIdFormat = input.nameIdFormat ?? SAML_NAME_ID_FORMATS.emailAddress;
  const slo = input.sloUrl
    ? `<md:SingleLogoutService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect" Location="${escapeXmlText(input.sloUrl)}"/>`
    : "";
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<md:EntityDescriptor xmlns:md="urn:oasis:names:tc:SAML:2.0:metadata" entityID="${escapeXmlText(input.entityId)}">`,
    '  <md:SPSSODescriptor AuthnRequestsSigned="false" WantAssertionsSigned="' +
      String(wantSigned) +
      '" protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">',
    `    <md:NameIDFormat>${escapeXmlText(nameIdFormat)}</md:NameIDFormat>`,
    `    <md:AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST" Location="${escapeXmlText(input.acsUrl)}" index="1"/>`,
    slo === "" ? "" : `    ${slo}`,
    "  </md:SPSSODescriptor>",
    "</md:EntityDescriptor>",
    "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

/** 生成一个请求 id（SAML 要求 id 以字母或下划线开头，且在同一 SP 内唯一）。 */
export function createSamlRequestId(randomHex: string): string {
  const safe = randomHex.replace(/[^A-Za-z0-9]/gu, "");
  if (safe === "") throw new Error("请求 id 的随机部分不能为空");
  return `_${safe}`;
}

export interface SamlAuthnRequestInput {
  /** 请求签发时刻（ISO 8601，UTC，秒精度）。 */
  readonly issueInstant: string;
  readonly issuer: string;
  readonly requestId: string;
  /** IdP 的 SSO 端点（HTTP-Redirect binding 的目标）。 */
  readonly destination?: string | undefined;
  readonly acsUrl: string;
  readonly nameIdFormat?: SamlNameIdFormat | undefined;
}

/**
 * 生成 AuthnRequest 的规范 XML。
 *
 * 属性顺序与命名空间都是规范要求的（`ID`/`Version`/`IssueInstant` 必须先出现），
 * 因此这里是显式拼串而不是对象序列化——序列化器会按自己的顺序输出，而 IdP 对顺序并不宽容。
 */
export function buildSamlAuthnRequest(input: SamlAuthnRequestInput): string {
  const nameIdFormat = input.nameIdFormat ?? SAML_NAME_ID_FORMATS.emailAddress;
  const destination = input.destination
    ? ` Destination="${escapeXmlText(input.destination)}"`
    : "";
  return [
    '<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"',
    ' xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"',
    ` ID="${escapeXmlText(input.requestId)}" Version="2.0" IssueInstant="${escapeXmlText(input.issueInstant)}"${destination}`,
    ` AssertionConsumerServiceURL="${escapeXmlText(input.acsUrl)}"`,
    ' ProtocolBinding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST">',
    `  <saml:Issuer>${escapeXmlText(input.issuer)}</saml:Issuer>`,
    `  <samlp:NameIDPolicy Format="${escapeXmlText(nameIdFormat)}" AllowCreate="true"/>`,
    "</samlp:AuthnRequest>",
  ].join("");
}

/**
 * HTTP-Redirect binding 的查询串（SAML 2.0 绑定规范 §3.4.4.1）。
 *
 * 三步都不能少：**DEFLATE（raw，无 zlib 头）→ base64 → URL 编码**。
 * 用带头的 zlib 压缩是常见错法，IdP 会回"无法解析 AuthnRequest"。
 * `RelayState` 也在这里编码：它是我们要在回调里对上的不透明串（放 state 或 flow id）。
 */
export function buildSamlRedirectQuery(input: {
  readonly authnRequestXml: string;
  readonly relayState?: string | undefined;
}): string {
  const deflated = deflateRawSync(Buffer.from(input.authnRequestXml, "utf8"));
  const encoded = deflated.toString("base64");
  const parameters = new URLSearchParams({ SAMLRequest: encoded });
  if (input.relayState !== undefined && input.relayState !== "") {
    parameters.set("RelayState", input.relayState);
  }
  return parameters.toString();
}

/** HTTP-POST binding 的表单字段（自提交表单用）。 */
export function buildSamlPostFormFields(input: {
  readonly authnRequestXml: string;
  readonly relayState?: string | undefined;
}): { readonly RelayState?: string; readonly SAMLRequest: string } {
  return {
    SAMLRequest: Buffer.from(input.authnRequestXml, "utf8").toString("base64"),
    ...(input.relayState === undefined || input.relayState === ""
      ? {}
      : { RelayState: input.relayState }),
  };
}
