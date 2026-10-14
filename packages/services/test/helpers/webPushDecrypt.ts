import {
  createDecipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
} from "node:crypto";

/**
 * **收件人侧**解密（测试辅助，仅供测试）：按 RFC 8291 + RFC 8188 从**私钥一侧**重新派生密钥。
 *
 * 为什么要有它：只断言"发出去的正文是密文、长度对"证明不了什么——**能解开**才是。而且这是一份
 * **独立实现**（从 `ua_private` 出发，而发送端从 `as_private` 出发）：发送端派生写错时会在这里
 * 解不出来或解出乱码，而不是"两边共用同一个错误函数互相验证"。
 */

const CEK_INFO = Buffer.concat([Buffer.from("Content-Encoding: aes128gcm", "ascii"), Buffer.from([0])]);
const NONCE_INFO = Buffer.concat([Buffer.from("Content-Encoding: nonce", "ascii"), Buffer.from([0])]);
const KEY_INFO_PREFIX = Buffer.concat([Buffer.from("WebPush: info", "ascii"), Buffer.from([0])]);
/** 记录头的固定部分：salt(16) + rs(4) + idlen(1)。 */
const HEADER_FIXED_BYTES = 21;
const AUTH_TAG_BYTES = 16;
/** RFC 8188 §2：最后一条记录的尾部定界符。 */
const PADDING_DELIMITER_LAST_RECORD = 0x02;

export function decryptForTest(input: {
  readonly authSecret: Uint8Array;
  /** 浏览器侧私钥（32 字节），用来复现它自己的密钥协商。 */
  readonly privateKey: Uint8Array;
  /** 收到的正文（`header || ciphertext`）。 */
  readonly body: Buffer;
}): string {
  const header = input.body.subarray(0, HEADER_FIXED_BYTES);
  const idlen = header.readUInt8(20);
  const senderPublicKey = input.body.subarray(HEADER_FIXED_BYTES, HEADER_FIXED_BYTES + idlen);
  const ciphertext = input.body.subarray(HEADER_FIXED_BYTES + idlen);
  const salt = header.subarray(0, 16);
  const userAgentPublic = publicKeyFromPrivate(input.privateKey);

  const ecdhSecret = Buffer.from(
    diffieHellman({
      privateKey: createPrivateKey({
        format: "jwk",
        key: {
          ...jwkFromPublicKey(userAgentPublic),
          d: base64Url(input.privateKey),
        },
      }),
      publicKey: createPublicKey({ format: "jwk", key: jwkFromPublicKey(senderPublicKey) }),
    }),
  );

  const prkKey = createHmac("sha256", input.authSecret).update(ecdhSecret).digest();
  const keyInfo = Buffer.concat([KEY_INFO_PREFIX, userAgentPublic, senderPublicKey]);
  const ikm = createHmac("sha256", prkKey).update(Buffer.concat([keyInfo, Buffer.from([1])])).digest();
  const prk = createHmac("sha256", salt).update(ikm).digest();
  const cek = createHmac("sha256", prk)
    .update(Buffer.concat([CEK_INFO, Buffer.from([1])]))
    .digest()
    .subarray(0, 16);
  const nonce = createHmac("sha256", prk)
    .update(Buffer.concat([NONCE_INFO, Buffer.from([1])]))
    .digest()
    .subarray(0, 12);

  const encrypted = ciphertext.subarray(0, ciphertext.length - AUTH_TAG_BYTES);
  const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
  // 与发送端同样的口径：AAD 是零长度（RFC 8188 §2）。
  decipher.setAAD(Buffer.alloc(0), { plaintextLength: encrypted.length });
  decipher.setAuthTag(ciphertext.subarray(ciphertext.length - AUTH_TAG_BYTES));
  const plaintext = Buffer.concat([decipher.update(encrypted), decipher.final()]);

  // 去掉尾部填充：最后一个非零字节必须是定界符 0x02（RFC 8188 §2）。
  let end = plaintext.length - 1;
  while (end >= 0 && plaintext[end] === 0) end -= 1;
  if (end < 0 || plaintext[end] !== PADDING_DELIMITER_LAST_RECORD) {
    throw new Error("定界符不是 0x02：解密结果不可信");
  }
  return plaintext.subarray(0, end).toString("utf8");
}

function jwkFromPublicKey(publicKey: Uint8Array): Record<string, string> {
  return {
    crv: "P-256",
    kty: "EC",
    x: base64Url(publicKey.subarray(1, 33)),
    y: base64Url(publicKey.subarray(33, 65)),
  };
}

function base64Url(value: Uint8Array): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/gu, "-")
    .replace(/\//gu, "_")
    .replace(/=+$/u, "");
}

/** 原始私钥（32 字节）→ 未压缩点（65 字节）。 */
function publicKeyFromPrivate(privateKey: Uint8Array): Buffer {
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(Buffer.from(privateKey));
  return ecdh.getPublicKey();
}
