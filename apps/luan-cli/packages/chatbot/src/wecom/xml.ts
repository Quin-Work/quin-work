import { computeWeComSignature, encryptWeComMessage } from "./crypto.js";

/**
 * 企业微信回调的 XML 读写（PRD-Luan-Work.md FR-16）。
 *
 * 为什么手写而不用 XML 解析器：回调的两层 XML 都只有**扁平的少量字段**，
 * 而引入解析器会带来 XXE/实体扩展这类与"只是读几个字段"不匹配的风险面。
 * 官方插件也是用正则抓 `<Encrypt>` 的（见注释里的对照）。
 *
 * 三条规矩：
 * 1. **外层只取 `<Encrypt>`**，且要兜底没有 CDATA 的写法；
 * 2. **内层字段先剥 CDATA 再取值**，取值时不做 XML 实体解码——回调里的文本是原文，
 *    乱解码会把 `&lt;` 之类真的改成字符，反而改了用户的消息；
 * 3. **`MsgId` 是 64 位整型**（超过 `Number.MAX_SAFE_INTEGER`），全程当字符串。
 */

/** 取外层信封里的密文（`<Encrypt>` 必填，CDATA 可有可无）。 */
export function extractEncryptFromXml(xml: string): string | null {
  const withCdata = /<Encrypt>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/Encrypt>/u.exec(xml);
  if (withCdata?.[1] !== undefined) return withCdata[1];
  const plain = /<Encrypt>([\s\S]*?)<\/Encrypt>/u.exec(xml);
  return plain?.[1]?.trim() ?? null;
}

/**
 * 取一个扁平字段的**原值**（剥掉 CDATA 包裹，不做实体解码、不 trim）。
 *
 * 不 trim 是刻意的：这个读取器同时用于结构字段与 `Content`，而 `Content` 是用户的消息原文——
 * 在这里顺手 trim 会让"正文里的前后空格"被静默吃掉。结构字段由调用方自己 trim。
 */
export function readXmlField(xml: string, field: string): string | undefined {
  const pattern = new RegExp(
    `<${field}>\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))\\s*</${field}>`,
    "u",
  );
  const match = pattern.exec(xml);
  if (!match) return undefined;
  return match[1] ?? match[2] ?? "";
}

export interface WeComInboundMessage {
  agentId?: string;
  content: string;
  createTime?: number;
  fromUserName: string;
  mediaId?: string;
  msgId?: string;
  msgType: string;
  picUrl?: string;
  toUserName: string;
}

/** 解析解密后的内层 XML；缺 `FromUserName` 或 `MsgType` 就当作不可处理。 */
export function parseWeComMessageXml(xml: string): WeComInboundMessage | null {
  const structural = (field: string): string | undefined => readXmlField(xml, field)?.trim();
  const fromUserName = structural("FromUserName");
  const msgType = structural("MsgType");
  if (!fromUserName || !msgType) return null;
  const createTime = Number(structural("CreateTime"));
  const msgId = structural("MsgId");
  const agentId = structural("AgentID");
  const mediaId = structural("MediaId");
  const picUrl = structural("PicUrl");
  return {
    // 正文保持原样：适配器在映射成入站消息时才 trim（命令解析要干净，原文不该被这里改掉）。
    content: readXmlField(xml, "Content") ?? "",
    fromUserName,
    msgType,
    toUserName: structural("ToUserName") ?? "",
    ...(Number.isFinite(createTime) && createTime > 0 ? { createTime } : {}),
    // MsgId 是 64 位整型：全程字符串，绝不要 Number()。
    ...(msgId ? { msgId } : {}),
    ...(agentId ? { agentId } : {}),
    ...(mediaId ? { mediaId } : {}),
    ...(picUrl ? { picUrl } : {}),
  };
}

function escapeCdata(text: string): string {
  // CDATA 里不能出现 `]]>`；官方文档也提到正文可能带它，拆开是最省事的合法写法。
  return text.split("]]>").join("]]]]><![CDATA[>");
}

/** 被动回复的明文 XML（注意 To/From 要**对调**：ToUserName 是成员，FromUserName 是企业）。 */
export function buildWeComTextReplyXml(params: {
  content: string;
  createTimeSeconds: number;
  fromUserName: string;
  toUserName: string;
}): string {
  return [
    "<xml>",
    `<ToUserName><![CDATA[${escapeCdata(params.toUserName)}]]></ToUserName>`,
    `<FromUserName><![CDATA[${escapeCdata(params.fromUserName)}]]></FromUserName>`,
    `<CreateTime>${params.createTimeSeconds}</CreateTime>`,
    "<MsgType><![CDATA[text]]></MsgType>",
    `<Content><![CDATA[${escapeCdata(params.content)}]]></Content>`,
    "</xml>",
  ].join("");
}

/**
 * 被动回复的加密信封：`<Encrypt>`/`<MsgSignature>`/`<Nonce>` 带 CDATA，`<TimeStamp>` 不带
 * （与官方文档和官方插件逐字一致）。签名用**本次回复自己的** timestamp/nonce 重算。
 */
export function buildWeComEncryptedReplyEnvelope(params: {
  corpId: string;
  encodingAesKey: string;
  nonce: string;
  plainXml: string;
  timestamp: string;
  token: string;
}): string {
  const encrypt = encryptWeComMessage({
    encodingAesKey: params.encodingAesKey,
    message: params.plainXml,
    receiveId: params.corpId,
  });
  const signature = computeWeComSignature({
    encrypt,
    nonce: params.nonce,
    timestamp: params.timestamp,
    token: params.token,
  });
  return [
    "<xml>",
    `<Encrypt><![CDATA[${encrypt}]]></Encrypt>`,
    `<MsgSignature><![CDATA[${signature}]]></MsgSignature>`,
    `<TimeStamp>${params.timestamp}</TimeStamp>`,
    `<Nonce><![CDATA[${params.nonce}]]></Nonce>`,
    "</xml>",
  ].join("");
}
