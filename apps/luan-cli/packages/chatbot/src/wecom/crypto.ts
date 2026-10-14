import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

/**
 * 企业微信回调的加解密与验签（PRD-Luan-Work.md FR-16）。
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
export const WECOM_PKCS7_BLOCK_SIZE = 32;

const AES_KEY_LENGTH = 32;
const RANDOM_PREFIX_LENGTH = 16;
const LENGTH_FIELD_LENGTH = 4;
const MIN_PLAINTEXT_LENGTH = RANDOM_PREFIX_LENGTH + LENGTH_FIELD_LENGTH;

/** EncodingAESKey（43 字符）→ 32 字节 AES 密钥；IV 取前 16 字节。 */
export function parseEncodingAesKey(encodingAesKey: string): { iv: Buffer; key: Buffer } {
  const trimmed = encodingAesKey.trim();
  const withPadding = trimmed.endsWith("=") ? trimmed : `${trimmed}=`;
  const key = Buffer.from(withPadding, "base64");
  // 必须显式校验长度：少一个字符会静默解出 31 字节，后面所有解密都成"随机失败"。
  if (key.length !== AES_KEY_LENGTH) {
    throw new Error(`EncodingAESKey 非法（解出 ${key.length} 字节，应为 32）`);
  }
  return { iv: key.subarray(0, RANDOM_PREFIX_LENGTH), key };
}

/** `sha1(sort([token, timestamp, nonce, encrypt]).join(""))`，小写十六进制。 */
export function computeWeComSignature(params: {
  encrypt: string;
  nonce: string;
  timestamp: string;
  token: string;
}): string {
  const joined = [params.token, params.timestamp, params.nonce, params.encrypt]
    .map((value) => String(value))
    .sort()
    .join("");
  return createHash("sha1").update(joined).digest("hex");
}

/** 恒定时间比较；长度不同直接判否（否则 `timingSafeEqual` 会抛）。 */
export function verifyWeComSignature(expected: string, actual: string): boolean {
  const left = Buffer.from(expected, "utf8");
  const right = Buffer.from(actual, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function padPkcs7(data: Buffer): Buffer {
  const padLength = WECOM_PKCS7_BLOCK_SIZE - (data.length % WECOM_PKCS7_BLOCK_SIZE);
  return Buffer.concat([data, Buffer.alloc(padLength, padLength)]);
}

function unpadPkcs7(data: Buffer): Buffer {
  const padLength = data[data.length - 1];
  if (padLength === undefined || padLength < 1 || padLength > WECOM_PKCS7_BLOCK_SIZE) {
    throw new Error("企微密文的补位非法");
  }
  if (padLength > data.length) throw new Error("企微密文的补位超出长度");
  return data.subarray(0, data.length - padLength);
}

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
export function decryptWeComMessage(params: {
  encodingAesKey: string;
  encrypt: string;
  expectedReceiveId?: string;
}): WeComDecryptedMessage {
  const { iv, key } = parseEncodingAesKey(params.encodingAesKey);
  const decipher = createDecipheriv("aes-256-cbc", key, iv);
  // 关键：企微按 32 字节补位，Node 的自动补位按 16 字节校验，会直接报 bad decrypt。
  decipher.setAutoPadding(false);
  let plain: Buffer;
  try {
    plain = Buffer.concat([
      decipher.update(Buffer.from(params.encrypt, "base64")),
      decipher.final(),
    ]);
  } catch (error) {
    throw new Error(`企微回调解密失败：${error instanceof Error ? error.message : String(error)}`);
  }
  const unpadded = unpadPkcs7(plain);
  if (unpadded.length < MIN_PLAINTEXT_LENGTH) throw new Error("企微回调明文过短");

  const messageLength = unpadded.readUInt32BE(RANDOM_PREFIX_LENGTH);
  const messageEnd = MIN_PLAINTEXT_LENGTH + messageLength;
  if (messageEnd > unpadded.length) throw new Error("企微回调的长度字段与实际不符");

  const message = unpadded.subarray(MIN_PLAINTEXT_LENGTH, messageEnd).toString("utf8");
  const receiveId = unpadded.subarray(messageEnd).toString("utf8");
  if (params.expectedReceiveId !== undefined && receiveId !== params.expectedReceiveId) {
    throw new Error(`企微回调的 receiveid 不匹配（期望 ${params.expectedReceiveId}）`);
  }
  return { message, receiveId };
}

/** 加密（被动回复用）：与解密对称，密文是 Base64。 */
export function encryptWeComMessage(params: {
  encodingAesKey: string;
  message: string;
  receiveId: string;
}): string {
  const { iv, key } = parseEncodingAesKey(params.encodingAesKey);
  const body = Buffer.from(params.message, "utf8");
  const length = Buffer.alloc(LENGTH_FIELD_LENGTH);
  // 字节长度，不是字符长度：中文一个字符 3 字节。
  length.writeUInt32BE(body.length, 0);
  const raw = Buffer.concat([
    randomBytes(RANDOM_PREFIX_LENGTH),
    length,
    body,
    Buffer.from(params.receiveId, "utf8"),
  ]);
  const cipher = createCipheriv("aes-256-cbc", key, iv);
  cipher.setAutoPadding(false);
  const ciphertext = Buffer.concat([cipher.update(padPkcs7(raw)), cipher.final()]);
  return ciphertext.toString("base64");
}
