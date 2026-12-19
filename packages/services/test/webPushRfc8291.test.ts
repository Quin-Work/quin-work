import assert from "node:assert/strict";
import { createCipheriv } from "node:crypto";
import test from "node:test";
import {
  assertP256PublicKey,
  decodeBase64Url,
  encryptAes128GcmRecord,
  encryptWebPushPayload,
  encodeBase64Url,
  generateSenderKeyPair,
  padP256PrivateKey,
} from "../src/notifications/webPushEncryption.js";

/**
 * Web Push 载荷加密对照 **RFC 8291 附录 A 的官方测试向量**（PRD-Quin-Work.md FR-8 的推送部分）。
 *
 * 为什么这一层非要有向量测试：推送加密的错误几乎全是"静默"的——派生错了照样算出一段密文、
 * 照样能 POST 出去，推送服务或浏览器只是默默丢掉/解密失败，开发者能看到的最多是
 * 一句"没有通知"。所以这里把 RFC 给的全部中间值都逐项钉死：ECDH 共享密钥、PRK_key、IKM、
 * PRK、CEK、NONCE、记录头，以及**最终 145 字节的密文体**。
 *
 * 向量出处：RFC 8291 §5（示例请求）与附录 A（中间值）。
 * 原文里的 base64url 带换行缩进，这里已去掉空白。
 */

const VECTOR = {
  authSecret: "BTBZMqHH6r4Tts7J_aSIgg",
  cek: "oIhVW04MRdy2XN9CiKLxTg",
  ecdhSecret: "kyrL1jIIOHEzg3sM2ZWRHDRB62YACZhhSlknJ672kSs",
  ikm: "S4lYMb_L0FxCeq0WhDx813KgSYqU26kOyzWUdsXYyrg",
  // §5 里的完整正文（145 字节：86 字节头 + 59 字节密文）
  message:
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
  nonce: "4h_95klXJ5E_qnoN",
  payload: "When I grow up, I want to be a watermelon",
  prk: "09_eUZGrsvxChDCGRCdkLiDXrReGOEVeSCdCcPBSJSc",
  prkKey: "Snr3JMxaHVDXHWJn5wdC52WjpCtd2EIEGBykDcZW32k",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  senderPrivateKey: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  senderPublicKey:
    "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  userAgentPublicKey:
    "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
} as const;

function encryptWithVectorPayload() {
  return encryptWebPushPayload({
    authSecret: decodeBase64Url(VECTOR.authSecret),
    payload: Buffer.from(VECTOR.payload, "utf8"),
    salt: decodeBase64Url(VECTOR.salt),
    senderKeyPair: {
      privateKey: decodeBase64Url(VECTOR.senderPrivateKey),
      publicKey: decodeBase64Url(VECTOR.senderPublicKey),
    },
    userAgentPublicKey: decodeBase64Url(VECTOR.userAgentPublicKey),
  });
}

test("RFC 8291 附录 A：每一步中间值都与官方向量一致", () => {
  const result = encryptWithVectorPayload();
  assert.equal(encodeBase64Url(result.secrets.ecdhSecret), VECTOR.ecdhSecret, "ECDH 共享密钥");
  assert.equal(
    encodeBase64Url(result.secrets.prkKey),
    VECTOR.prkKey,
    "PRK_key（认证密钥参与的那一步）",
  );
  assert.equal(encodeBase64Url(result.secrets.ikm), VECTOR.ikm, "IKM = HKDF(PRK_key, key_info)");
  assert.equal(encodeBase64Url(result.secrets.prk), VECTOR.prk, "PRK = HKDF(salt, IKM)");
  assert.equal(encodeBase64Url(result.secrets.cek), VECTOR.cek, "CEK");
  assert.equal(encodeBase64Url(result.secrets.nonce), VECTOR.nonce, "NONCE");
});

test("RFC 8291 附录 A：86 字节记录头与最终正文逐字节一致", () => {
  const result = encryptWithVectorPayload();
  const expectedMessage = decodeBase64Url(VECTOR.message);
  assert.equal(result.header.length, 86, "记录头长度必须是 salt16 + rs4 + idlen1 + keyid65");
  assert.equal(
    encodeBase64Url(result.header),
    encodeBase64Url(expectedMessage.subarray(0, 86)),
    "记录头（salt / rs / idlen / keyid）",
  );
  assert.equal(
    result.body.length,
    expectedMessage.length,
    "最终正文长度（RFC 8291 勘误 5230：144 而非 145）",
  );
  assert.deepEqual(
    [...result.body],
    [...expectedMessage],
    "最终正文（头 + 密文）必须与 RFC 完全一致",
  );
});

/**
 * RFC 8188 §3.1 的独立向量（内容编码本身：IKM 由外部给出，`keyid` 为空）。
 *
 * 为什么还要这一条：RFC 8291 的向量覆盖了"密钥协商 + 编码"合起来的结果，但它不区分两段各自的错。
 * 这一条把 RFC 8188 的 CEK/NONCE/PRK 与 54 字节正文字节单独钉死——
 * 也就是**当初发现 AAD 用错**的那条路径。
 */
test("RFC 8188 §3.1：内容编码向量（空 keyid、54 字节正文）逐项一致", () => {
  const salt = decodeBase64Url("I1BsxtFttlv3u_Oo94xnmw");
  const ikm = decodeBase64Url("yqdlZ-tYemfogSmv7Ws5PQ");
  const result = encryptAes128GcmRecord({
    ikm,
    keyId: Buffer.alloc(0),
    plaintext: Buffer.from("I am the walrus", "utf8"),
    salt,
  });
  assert.equal(
    encodeBase64Url(result.secrets.prk),
    "zyeH5phsIsgUyd4oiSEIy35x-gIi4aM7y0hCF8mwn9g",
    "PRK",
  );
  assert.equal(encodeBase64Url(result.secrets.cek), "_wniytB-ofscZDh4tbSjHw", "CEK");
  assert.equal(encodeBase64Url(result.secrets.nonce), "Bcs8gkIRKLI8GeI8", "NONCE");
  const expected = decodeBase64Url(
    "I1BsxtFttlv3u_Oo94xnmwAAEAAA-NAVub2qFgBEuQKRapoZu-IxkIva3MEB1PD-ly8Thjg",
  );
  assert.deepEqual([...result.body], [...expected], "54 字节正文（头 + 密文）必须与 RFC 完全一致");
});

test("AAD 必须是空的（RFC 8188 §2）：把记录头当 AAD 会得到不同的认证标签", () => {
  // 这条是给一次真实 bug 留的护栏：第一版把 header 当 AAD，密文前 42 字节完全正确、
  // 只有 16 字节标签不同——"能算出密文"的断言照样通过，但真实浏览器一律拒收。
  const result = encryptWithVectorPayload();
  const plaintext = Buffer.concat([Buffer.from(VECTOR.payload, "utf8"), Buffer.from([0x02])]);

  const withHeaderAad = createCipheriv("aes-128-gcm", result.secrets.cek, result.secrets.nonce);
  withHeaderAad.setAAD(result.header);
  Buffer.concat([withHeaderAad.update(plaintext), withHeaderAad.final()]);

  const expectedTag = Buffer.from(decodeBase64Url(VECTOR.message).subarray(-16));
  assert.notDeepEqual(
    [...withHeaderAad.getAuthTag()],
    [...expectedTag],
    "header 当 AAD 会得到不同的标签",
  );
  assert.deepEqual(
    [...Buffer.from(result.body.subarray(-16))],
    [...expectedTag],
    "空 AAD 才与向量一致",
  );
});

test("私钥补零：31 字节的标量要补成 32（约 1/256 的随机密钥会短一字节）", () => {
  // 这条用例钉的是一个**只在少数发送里出现**的 bug：`getPrivateKey()` 返回最短大端表示，
  // 标量最高字节为 0 时会少一字节，于是 JWK 的 `d` 长度校验抛错——表现为"偶尔发不出去"。
  const short = Buffer.from([0x01, 0x02, 0x03]);
  const padded = padP256PrivateKey(short);
  assert.equal(padded.length, 32);
  assert.deepEqual([...padded.subarray(0, 29)], Array.from({ length: 29 }, () => 0), "缺的字节补在**高位**");
  assert.deepEqual([...padded.subarray(29)], [...short], "原值不能变形");

  const full = Buffer.alloc(32, 0x7f);
  assert.deepEqual([...padP256PrivateKey(full)], [...full], "已经是 32 字节就原样返回");

  assert.throws(() => padP256PrivateKey(Buffer.alloc(33)), /不能超过 32 字节/u);
});

test("生成的临时私钥恒为 32 字节（跑一批，覆盖到短标量的那一档）", () => {
  for (let index = 0; index < 512; index += 1) {
    assert.equal(generateSenderKeyPair().privateKey.length, 32);
  }
});

test("临时密钥对每次不同（复用会削弱前向保密）", () => {
  const first = generateSenderKeyPair();
  const second = generateSenderKeyPair();
  assert.equal(first.publicKey.length, 65);
  assert.equal(first.privateKey.length, 32);
  assert.notDeepEqual([...first.publicKey], [...second.publicKey]);

  const payload = Buffer.from("hello", "utf8");
  const args = {
    authSecret: decodeBase64Url(VECTOR.authSecret),
    payload,
    userAgentPublicKey: decodeBase64Url(VECTOR.userAgentPublicKey),
  };
  const a = encryptWebPushPayload(args);
  const b = encryptWebPushPayload(args);
  assert.notDeepEqual([...a.body], [...b.body], "两次发送的密文不该相同（salt 与临时公钥都变了）");
});

test("P-256 公钥校验：不在曲线上的点必须被拒（RFC 8291 §7）", () => {
  const valid = decodeBase64Url(VECTOR.userAgentPublicKey);
  assert.doesNotThrow(() => assertP256PublicKey(valid));

  // 长度与前缀都对，但 Y 被改掉了 → 不在曲线上。
  const offCurve = Buffer.from(valid);
  offCurve[64] = (offCurve[64]! + 1) % 256;
  assert.throws(() => assertP256PublicKey(offCurve), /不在曲线上/u);

  assert.throws(() => assertP256PublicKey(Buffer.alloc(32)), /65 字节/u);
  const wrongPrefix = Buffer.from(valid);
  wrongPrefix[0] = 0x03;
  assert.throws(() => assertP256PublicKey(wrongPrefix), /0x04/u);
});

test("记录大小必须装得下正文（RFC 8291 §4）", () => {
  const large = Buffer.alloc(4096, 0x61);
  assert.throws(
    () =>
      encryptWebPushPayload({
        authSecret: decodeBase64Url(VECTOR.authSecret),
        payload: large,
        userAgentPublicKey: decodeBase64Url(VECTOR.userAgentPublicKey),
      }),
    /装不下明文/u,
  );
  // 刚好装得下时应当成功（rs = 明文 + 定界符 1 + 标签 16 + 1）。
  assert.doesNotThrow(() =>
    encryptWebPushPayload({
      authSecret: decodeBase64Url(VECTOR.authSecret),
      payload: large,
      recordSize: large.length + 18,
      userAgentPublicKey: decodeBase64Url(VECTOR.userAgentPublicKey),
    }),
  );
});

test("认证密钥长度必须逐字节校验（短密钥会让派生静默变弱）", () => {
  assert.throws(
    () =>
      encryptWebPushPayload({
        authSecret: Buffer.alloc(8),
        payload: Buffer.from("x", "utf8"),
        userAgentPublicKey: decodeBase64Url(VECTOR.userAgentPublicKey),
      }),
    /认证密钥必须是 16 字节/u,
  );
});
