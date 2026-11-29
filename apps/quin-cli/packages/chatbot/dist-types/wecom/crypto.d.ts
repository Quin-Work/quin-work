/**
 * 企业微信回调的加解密与验签（PRD-Quin-Work.md FR-16）。
 *
 * 细节对着官方文档（加解密方案 91144）与 `@wecom/crypto` 的源码逐条核对过，
 * 这里只用 `node:crypto`，零依赖。**三个最容易踩的坑**：
 *
 * 1. **补位块长是 32 字节，不是 16**：所以必须 `setAutoPadding(false)` 自己剥补位；
 *    用 Node 默认的自动补位解企微密文会直接 `bad decrypt`（补位字节可能 > 16）；
 * 2. **`msg_len` 是字节数不是字符数**，且是**大端** 4 字节——中文写错就解出半截；
 * 3. **签名的排序是纯字符串字典序**，不是数值序（`"1372623149" < "1409659813"` 靠的是字符比较）。
 *
 * 明文结构：`random(16B) + msg_len(4B 大端) + msg + receiveid`；
 * 自建应用场景下 `receiveid` 就是 **corpid**，要校验（第三方套件才是 suiteid）。
 */
/** PKCS#7 的块长：企微是 32 字节（不是 AES 的 16）。 */
export declare const WECOM_PKCS7_BLOCK_SIZE = 32;
/** EncodingAESKey（43 字符）→ 32 字节 AES 密钥；IV 取前 16 字节。 */
export declare function parseEncodingAesKey(encodingAesKey: string): {
    iv: Buffer;
    key: Buffer;
};
/** `sha1(sort([token, timestamp, nonce, encrypt]).join(""))`，小写十六进制。 */
export declare function computeWeComSignature(params: {
    encrypt: string;
    nonce: string;
    timestamp: string;
    token: string;
}): string;
/** 恒定时间比较；长度不同直接判否（否则 `timingSafeEqual` 会抛）。 */
export declare function verifyWeComSignature(expected: string, actual: string): boolean;
export interface WeComDecryptedMessage {
    /** 解密后的明文（回调里就是那段 XML）。 */
    message: string;
    /** 明文末尾的 receiveid（自建应用场景 = corpid）。 */
    receiveId: string;
}
/**
 * 解密回调报文。签名校验要在调用它之前做（本函数只负责解密与结构校验）。
 * `expectedReceiveId` 给了就校验（自建应用传 corpid）；不匹配就抛错——收到别人的报文不算成功。
 */
export declare function decryptWeComMessage(params: {
    encodingAesKey: string;
    encrypt: string;
    expectedReceiveId?: string;
}): WeComDecryptedMessage;
/** 加密（被动回复用）：与解密对称，密文是 Base64。 */
export declare function encryptWeComMessage(params: {
    encodingAesKey: string;
    message: string;
    receiveId: string;
}): string;
//# sourceMappingURL=crypto.d.ts.map