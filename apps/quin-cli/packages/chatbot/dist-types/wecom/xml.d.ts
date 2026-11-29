/**
 * 企业微信回调的 XML 读写（PRD-Quin-Work.md FR-16）。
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
export declare function extractEncryptFromXml(xml: string): string | null;
/**
 * 取一个扁平字段的**原值**（剥掉 CDATA 包裹，不做实体解码、不 trim）。
 *
 * 不 trim 是刻意的：这个读取器同时用于结构字段与 `Content`，而 `Content` 是用户的消息原文——
 * 在这里顺手 trim 会让"正文里的前后空格"被静默吃掉。结构字段由调用方自己 trim。
 */
export declare function readXmlField(xml: string, field: string): string | undefined;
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
export declare function parseWeComMessageXml(xml: string): WeComInboundMessage | null;
/** 被动回复的明文 XML（注意 To/From 要**对调**：ToUserName 是成员，FromUserName 是企业）。 */
export declare function buildWeComTextReplyXml(params: {
    content: string;
    createTimeSeconds: number;
    fromUserName: string;
    toUserName: string;
}): string;
/**
 * 被动回复的加密信封：`<Encrypt>`/`<MsgSignature>`/`<Nonce>` 带 CDATA，`<TimeStamp>` 不带
 * （与官方文档和官方插件逐字一致）。签名用**本次回复自己的** timestamp/nonce 重算。
 */
export declare function buildWeComEncryptedReplyEnvelope(params: {
    corpId: string;
    encodingAesKey: string;
    nonce: string;
    plainXml: string;
    timestamp: string;
    token: string;
}): string;
//# sourceMappingURL=xml.d.ts.map