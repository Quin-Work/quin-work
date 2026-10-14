/**
 * Web Push 载荷加密（RFC 8188 的 `aes128gcm` 编码 + RFC 8291 的密钥协商）。
 *
 * 为什么不用库、也不"照抄一段能跑的实现"：这段是**密码学协议实现**，最危险的失败模式是
 * "看起来能发出去、其实派生错了"——推送服务会把密文当垃圾丢掉，浏览器可能连一句可读错误都没有。
 * 所以本模块用两条**官方向量**逐项钉死：
 *
 * - RFC 8188 §3.1（内容编码本身：PRK/CEK/NONCE + 54 字节密文体，`keyid` 为空）；
 * - RFC 8291 §5 + 附录 A（Web Push 的密钥协商 + 86 字节头 + 144 字节密文体，含全部中间值）。
 *
 * ⚠️ 一条踩过的坑，必须写下来：**AAD 是零长度**。
 * RFC 8188 §2 原文是 "The additional data passed to each invocation of AEAD_AES_128_GCM is a
 * zero-length octet sequence."。第一版实现"想当然"地把记录头当 AAD，结果**密文前 42 字节完全正确、
 * 只有 16 字节认证标签不同**——也就是本地测试若只断言"能算出密文"会全绿，而真实浏览器一律拒收。
 * 是 RFC 8291 附录 A 的标签把这件事暴露出来的（空 AAD 才对得上）。
 *
 * 另外三条安全口径（RFC 8291 §7 / RFC 8188 §4 明确要求）：
 *
 * 1. **公钥必须验证在 P-256 上**（长度 65、`0x04` 前缀、满足曲线方程）；只查长度会给私钥提取留口子。
 * 2. **只允许单记录**（RFC 8291 §4）：`rs` 必须严格大于正文 + 1 字节定界符 + 16 字节标签。
 * 3. **长度可见**：本模块不做填充，正文长度对推送服务可见；要掩盖长度得由调用方决定填充策略，
 *    不能在这里假装已经隐藏。
 *
 * 本模块是**纯函数**：不读环境、不碰网络、不落盘；salt 与临时密钥可注入（测试要用向量的固定值）。
 */

import {
  createCipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
  randomBytes,
} from "node:crypto";

/** P-256 未压缩点长度（`0x04 || X(32) || Y(32)`）。 */
const UNCOMPRESSED_POINT_BYTES = 65;
const PRIVATE_KEY_BYTES = 32;
/** RFC 8291 §3.2：认证密钥 16 字节且不可猜。 */
const AUTH_SECRET_BYTES = 16;
/** RFC 8188 §2.1：salt 16 字节。 */
const SALT_BYTES = 16;
/** 默认记录大小：推送服务通常只保证 4096 字节正文（RFC 8291 §4）。 */
export const WEB_PUSH_DEFAULT_RECORD_SIZE = 4096;
/** RFC 8291 §4：定界符 1 字节 + 认证标签 16 字节。 */
const RECORD_OVERHEAD_BYTES = 1 + 16;
/** 最后一条记录的定界符（RFC 8188 §2）。 */
const PADDING_DELIMITER_LAST_RECORD = 0x02;

const CEK_INFO = Buffer.concat([
  Buffer.from("Content-Encoding: aes128gcm", "ascii"),
  Buffer.from([0]),
]);
const NONCE_INFO = Buffer.concat([
  Buffer.from("Content-Encoding: nonce", "ascii"),
  Buffer.from([0]),
]);
const KEY_INFO_PREFIX = Buffer.concat([Buffer.from("WebPush: info", "ascii"), Buffer.from([0])]);

const P256 = {
  a: BigInt(-3),
  b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
  p: BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
};

export interface EcKeyPairBytes {
  /** 未压缩点（65 字节）。 */
  readonly publicKey: Uint8Array;
  /** 原始私钥（32 字节）。 */
  readonly privateKey: Uint8Array;
}

export interface Aes128GcmRecordInput {
  /** 输入密钥材料（RFC 8291 里由 ECDH 协商得到；RFC 8188 里由外部提供）。 */
  readonly ikm: Uint8Array;
  /** 明文（调用方已经决定是否填充）。 */
  readonly plaintext: Uint8Array;
  /** 记录头里的 `keyid`；Web Push 用发送方公钥，普通内容编码可为空。 */
  readonly keyId: Uint8Array;
  readonly recordSize?: number | undefined;
  readonly salt: Uint8Array;
}

export interface Aes128GcmRecord {
  /** 直接作为 HTTP 正文：`header || ciphertext`。 */
  readonly body: Buffer;
  readonly header: Buffer;
  /** 解密中间量，**仅供测试**核对官方向量；生产不要记录。 */
  readonly secrets: { readonly cek: Buffer; readonly nonce: Buffer; readonly prk: Buffer };
}

/**
 * RFC 8188：把一段明文编成**单条** `aes128gcm` 记录（头 + 密文）。
 *
 * 单独抽出来是为了能对着 RFC 8188 §3.1 的向量测内容编码本身——那条向量的 IKM 是外部给的，
 * 不经过 RFC 8291 的密钥协商。
 */
export function encryptAes128GcmRecord(input: Aes128GcmRecordInput): Aes128GcmRecord {
  const recordSize = input.recordSize ?? WEB_PUSH_DEFAULT_RECORD_SIZE;
  if (input.salt.length !== SALT_BYTES) {
    throw new Error(`salt 必须是 ${SALT_BYTES} 字节（实际 ${input.salt.length}）`);
  }
  if (input.keyId.length > 255) {
    throw new Error(`keyid 长度必须能用一个字节表示（实际 ${input.keyId.length}）`);
  }
  if (recordSize <= input.plaintext.length + RECORD_OVERHEAD_BYTES) {
    throw new Error(
      `记录大小 ${recordSize} 装不下明文（明文 ${input.plaintext.length} + 定界符 1 + 认证标签 16）；` +
        "RFC 8291 §4 要求 rs 严格大于这三者之和",
    );
  }

  // PRK = HMAC-SHA-256(salt, IKM)（RFC 8188 §2.2）
  const prk = hmacSha256(input.salt, input.ikm);
  // CEK = HMAC-SHA-256(PRK, cek_info || 0x01)[0..15]
  const cek = hmacSha256(prk, Buffer.concat([CEK_INFO, Buffer.from([1])])).subarray(0, 16);
  // NONCE = HMAC-SHA-256(PRK, nonce_info || 0x01)[0..11] XOR SEQ(0)
  const nonce = hmacSha256(prk, Buffer.concat([NONCE_INFO, Buffer.from([1])])).subarray(0, 12);

  // header = salt(16) || rs(4, 网络字节序) || idlen(1) || keyid
  const header = Buffer.alloc(SALT_BYTES + 4 + 1 + input.keyId.length);
  Buffer.from(input.salt).copy(header, 0);
  header.writeUInt32BE(recordSize, SALT_BYTES);
  header.writeUInt8(input.keyId.length, SALT_BYTES + 4);
  Buffer.from(input.keyId).copy(header, SALT_BYTES + 5);

  const record = Buffer.concat([
    Buffer.from(input.plaintext),
    Buffer.from([PADDING_DELIMITER_LAST_RECORD]),
  ]);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  // **AAD 必须是空的**（RFC 8188 §2）；见文件头那条坑。
  cipher.setAAD(Buffer.alloc(0), { plaintextLength: record.length });
  const ciphertext = Buffer.concat([cipher.update(record), cipher.final(), cipher.getAuthTag()]);

  return { body: Buffer.concat([header, ciphertext]), header, secrets: { cek, nonce, prk } };
}

export interface EncryptWebPushPayloadInput {
  /** 浏览器订阅里的 `auth`（base64url 解码后的 16 字节）。 */
  readonly authSecret: Uint8Array;
  readonly payload: Uint8Array;
  readonly recordSize?: number | undefined;
  /** 发送方临时密钥对；**只给测试用**（RFC 向量的已知密钥）。生产留空，每次发送新生成。 */
  readonly senderKeyPair?: EcKeyPairBytes | undefined;
  /** salt；同样只给测试用，生产留空。 */
  readonly salt?: Uint8Array | undefined;
  /** 浏览器订阅里的 `p256dh`（未压缩点 65 字节）。 */
  readonly userAgentPublicKey: Uint8Array;
}

export interface EncryptedWebPushPayload extends Aes128GcmRecord {
  readonly senderPublicKey: Buffer;
  /** RFC 8291 协商出的中间量，**仅供测试**。 */
  readonly secrets: Aes128GcmRecord["secrets"] & {
    readonly ecdhSecret: Buffer;
    readonly ikm: Buffer;
    readonly prkKey: Buffer;
  };
}

/**
 * 加密一条 Web Push 正文（RFC 8291）：先协商 IKM，再按 RFC 8188 编单条记录。
 */
export function encryptWebPushPayload(input: EncryptWebPushPayloadInput): EncryptedWebPushPayload {
  assertP256PublicKey(input.userAgentPublicKey);
  if (input.authSecret.length !== AUTH_SECRET_BYTES) {
    throw new Error(`认证密钥必须是 ${AUTH_SECRET_BYTES} 字节（实际 ${input.authSecret.length}）`);
  }

  const senderKeyPair = input.senderKeyPair ?? generateSenderKeyPair();
  assertP256PublicKey(senderKeyPair.publicKey);
  const salt = input.salt ?? randomBytes(SALT_BYTES);
  const { ecdhSecret, ikm, prkKey } = deriveWebPushIkm({
    authSecret: input.authSecret,
    senderPrivateKey: senderKeyPair.privateKey,
    senderPublicKey: senderKeyPair.publicKey,
    userAgentPublicKey: input.userAgentPublicKey,
  });

  const record = encryptAes128GcmRecord({
    ikm,
    keyId: senderKeyPair.publicKey,
    plaintext: input.payload,
    salt,
    ...(input.recordSize === undefined ? {} : { recordSize: input.recordSize }),
  });

  return {
    ...record,
    secrets: { ...record.secrets, ecdhSecret, ikm, prkKey },
    senderPublicKey: Buffer.from(senderKeyPair.publicKey),
  };
}

/**
 * RFC 8291 §3：把 ECDH 共享密钥与认证密钥揉成 IKM（顺序与 RFC 伪代码逐行对应，便于比对向量）。
 */
export function deriveWebPushIkm(input: {
  readonly authSecret: Uint8Array;
  readonly senderPrivateKey: Uint8Array;
  readonly senderPublicKey: Uint8Array;
  readonly userAgentPublicKey: Uint8Array;
}): { ecdhSecret: Buffer; ikm: Buffer; prkKey: Buffer } {
  const senderPrivate = createPrivateKey({
    format: "jwk",
    key: ecPrivateKeyJwk(input.senderPrivateKey, input.senderPublicKey),
  });
  const userAgentPublic = createPublicKey({
    format: "jwk",
    key: ecPublicKeyJwk(input.userAgentPublicKey),
  });
  const ecdhSecret = Buffer.from(
    diffieHellman({ privateKey: senderPrivate, publicKey: userAgentPublic }),
  );

  // PRK_key = HMAC-SHA-256(auth_secret, ecdh_secret)
  const prkKey = hmacSha256(input.authSecret, ecdhSecret);
  // key_info = "WebPush: info" || 0x00 || ua_public || as_public
  const keyInfo = Buffer.concat([
    KEY_INFO_PREFIX,
    Buffer.from(input.userAgentPublicKey),
    Buffer.from(input.senderPublicKey),
  ]);
  // IKM = HMAC-SHA-256(PRK_key, key_info || 0x01)
  return {
    ecdhSecret,
    ikm: hmacSha256(prkKey, Buffer.concat([keyInfo, Buffer.from([1])])),
    prkKey,
  };
}

/** 生成发送方临时密钥对（每次发送一对；复用会削弱前向保密）。 */
/**
 * 把 EC 私钥标量补成定长 32 字节。
 *
 * `crypto.createECDH().getPrivateKey()` 返回的是**最短**大端表示：标量最高字节为 0 时会少一个字节
 * （随机密钥约 1/256 的概率）。JWK 的 `d`、RFC 8291 的 IKM 都要求定长，缺了它会在加密那一步
 * 抛一句与原因毫不相干的错（"P-256 私钥必须是 32 字节（实际 31）"），而它只在一小部分发送里出现——
 * 这正是「本地怎么试都没事、线上偶尔发不出去」的经典形态。
 */
export function padP256PrivateKey(raw: Uint8Array): Buffer {
  if (raw.length > PRIVATE_KEY_BYTES) {
    throw new Error(`P-256 私钥不能超过 ${PRIVATE_KEY_BYTES} 字节（实际 ${raw.length}）`);
  }
  const padded = Buffer.alloc(PRIVATE_KEY_BYTES);
  Buffer.from(raw).copy(padded, PRIVATE_KEY_BYTES - raw.length);
  return padded;
}

export function generateSenderKeyPair(): EcKeyPairBytes {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { privateKey: padP256PrivateKey(ecdh.getPrivateKey()), publicKey: ecdh.getPublicKey() };
}

/** `base64url` 解码（浏览器订阅里的 `p256dh` / `auth` 就是这种编码）。 */
export function decodeBase64Url(value: string): Buffer {
  return Buffer.from(value.replace(/-/gu, "+").replace(/_/gu, "/"), "base64");
}

/** `base64url` 编码（无填充，与浏览器/推送服务约定一致）。 */
export function encodeBase64Url(value: Uint8Array): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/gu, "-")
    .replace(/\//gu, "_")
    .replace(/=+$/u, "");
}

/**
 * 校验 P-256 公钥：长度、前缀、以及**是否真的在曲线上**（RFC 8291 §7）。
 *
 * 只查长度不够：把不在曲线上的点喂给 ECDH 是已知的私钥提取攻击面。本曲线不需要子群检查
 * （RFC 8291 §7 明确说明）。
 */
export function assertP256PublicKey(raw: Uint8Array): void {
  if (raw.length !== UNCOMPRESSED_POINT_BYTES) {
    throw new Error(
      `P-256 公钥必须是 ${UNCOMPRESSED_POINT_BYTES} 字节的未压缩点（实际 ${raw.length}）`,
    );
  }
  if (raw[0] !== 0x04) throw new Error("P-256 公钥必须以 0x04 开头（未压缩点）");
  const x = bytesToBigInt(raw.subarray(1, 33));
  const y = bytesToBigInt(raw.subarray(33, 65));
  const { a, b, p } = P256;
  if (x >= p || y >= p) throw new Error("P-256 公钥坐标超出域范围");
  if (mod(y * y, p) !== mod(x * x * x + a * x + b, p)) {
    throw new Error("P-256 公钥不在曲线上");
  }
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let value = BigInt(0);
  for (const byte of bytes) value = (value << BigInt(8)) | BigInt(byte);
  return value;
}

function mod(value: bigint, modulus: bigint): bigint {
  const result = value % modulus;
  return result < BigInt(0) ? result + modulus : result;
}

function hmacSha256(key: Uint8Array, data: Uint8Array): Buffer {
  // 用 createHmac 而不是 hkdfSync：RFC 8291 的 `PRK_key` 那一步 salt 是**认证密钥**（不是随机 salt），
  // 逐段用 HMAC 展开与 RFC 伪代码一一对应，好核对。
  return createHmac("sha256", key).update(data).digest();
}

/** 原始私钥 + 公钥 → JWK（Node 的 EC JWK 需要同时给 d/x/y）。 */
function ecPrivateKeyJwk(privateKey: Uint8Array, publicKey: Uint8Array): Record<string, string> {
  if (privateKey.length !== PRIVATE_KEY_BYTES) {
    throw new Error(`P-256 私钥必须是 ${PRIVATE_KEY_BYTES} 字节（实际 ${privateKey.length}）`);
  }
  return { ...ecPublicKeyJwk(publicKey), d: encodeBase64Url(privateKey), kty: "EC" };
}

function ecPublicKeyJwk(publicKey: Uint8Array): Record<string, string> {
  return {
    crv: "P-256",
    kty: "EC",
    x: encodeBase64Url(publicKey.subarray(1, 33)),
    y: encodeBase64Url(publicKey.subarray(33, 65)),
  };
}
