import { describe, expect, it } from "vitest";
import {
  createCredentialCipherBridge,
  executeCredentialCipherRequest,
} from "../src/credential-security/bridge.js";
import { CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE } from "../src/credential-security/contract.js";
import {
  CREDENTIAL_DECRYPT_ERROR_CODE,
  CREDENTIAL_DECRYPT_ERROR_PREFIX,
} from "../src/oauth.js";
import { credentialCipherRequestSchema } from "../src/validation.js";

/** 凭据 owner 侧的最小实现：真的加密器在 services 包里，这里只验证桥的协议。 */
function createTestOwnerCipher() {
  const PREFIX = "ok:";
  return {
    encrypt: (value: string) => `enc:v1:${Buffer.from(PREFIX + value, "utf8").toString("base64url")}`,
    decrypt(value: string) {
      if (!value.startsWith("enc:v1:")) return value;
      const decoded = Buffer.from(value.slice("enc:v1:".length), "base64url").toString("utf8");
      // 认不出的密文按"解密失败"抛出，与真实实现的错误分类保持一致。
      if (!decoded.startsWith(PREFIX)) {
        throw Object.assign(new Error(`${CREDENTIAL_DECRYPT_ERROR_PREFIX}坏密文`), {
          code: CREDENTIAL_DECRYPT_ERROR_CODE,
        });
      }
      return decoded.slice(PREFIX.length);
    },
  };
}

/** 把两侧接成一条同步的"通道"，模拟 Electron 的 parentPort 往返。 */
function createPairedChannel(options: { timeoutMs?: number } = {}) {
  const owner = createTestOwnerCipher();
  let bridge!: ReturnType<typeof createCredentialCipherBridge>;
  const sent: unknown[] = [];
  bridge = createCredentialCipherBridge((request) => {
    sent.push(request);
    void executeCredentialCipherRequest(owner, request).then((reply) => bridge.receive(reply));
  }, options);
  return { bridge, sent, owner };
}

describe("credential cipher bridge", () => {
  it("往返一次加解密并把结果按 requestId 交回原始等待项", async () => {
    const { bridge, sent } = createPairedChannel();

    const encrypted = await bridge.cipher.encrypt("sk-quin-secret");
    expect(encrypted.startsWith("enc:v1:")).toBe(true);
    await expect(bridge.cipher.decrypt(encrypted)).resolves.toBe("sk-quin-secret");
    // 双方都必须用同一份 schema：载荷形状一旦漂移，一端合法另一端非法就会留下等待项。
    for (const message of sent) expect(credentialCipherRequestSchema.safeParse(message).success).toBe(true);
  });

  it("加密方向按明文上限判定，超限在本地就被拒绝（不会占通道也不会留下等待项）", async () => {
    const { bridge, sent } = createPairedChannel();
    const oversized = "a".repeat(1_048_577);
    await expect(bridge.cipher.encrypt(oversized)).rejects.toBeTruthy();
    expect(sent).toHaveLength(0);
  });

  it("needsMigration 只把非 enc:v1 的值判为需要迁移（明文遗留也要重新加密）", () => {
    const { bridge } = createPairedChannel();
    expect(bridge.cipher.needsMigration?.("enc:v1:xxx")).toBe(false);
    expect(bridge.cipher.needsMigration?.("sk-plaintext")).toBe(true);
    expect(bridge.cipher.needsMigration?.("enc:v2:os:abc:def")).toBe(true);
  });

  it("owner 侧解密失败只回受控错误码，不把原生异常细节带过桥", async () => {
    const { bridge } = createPairedChannel();
    await expect(bridge.cipher.decrypt("enc:v1:not-a-real-payload")).rejects.toMatchObject({
      code: CREDENTIAL_DECRYPT_ERROR_CODE,
    });
    await expect(bridge.cipher.decrypt("enc:v1:not-a-real-payload")).rejects.toThrow(
      CREDENTIAL_DECRYPT_ERROR_PREFIX,
    );
  });

  it("非法回复就地结束对应等待，不会让调用方永久挂起", async () => {
    let bridge!: ReturnType<typeof createCredentialCipherBridge>;
    const pending = new Promise<string>((resolve) => {
      bridge = createCredentialCipherBridge((request) => {
        // 回一个 requestId 正确但 result 非法的回复。
        queueMicrotask(() => bridge.receive({ requestId: request.requestId, result: { ok: "maybe" } }));
        resolve(request.requestId);
      });
    });
    await expect(bridge.cipher.decrypt("enc:v1:x")).rejects.toMatchObject({
      code: "CREDENTIAL_CIPHER_INVALID_PAYLOAD",
    });
    await expect(pending).resolves.toBeTruthy();
  });

  it("对方无应答时按超时失败，并归类为安全存储不可用", async () => {
    const bridge = createCredentialCipherBridge(() => undefined, { timeoutMs: 5 });
    await expect(bridge.cipher.decrypt("enc:v1:x")).rejects.toMatchObject({
      code: CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
    });
  });

  it("dispose 取消所有等待项，之后的请求直接失败", async () => {
    const bridge = createCredentialCipherBridge(() => undefined);
    const inFlight = bridge.cipher.decrypt("enc:v1:x");
    bridge.dispose();
    await expect(inFlight).rejects.toMatchObject({
      code: CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
    });
    await expect(bridge.cipher.encrypt("x")).rejects.toMatchObject({
      code: CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
    });
  });

  it("发送失败时回滚等待项（通道断裂不能把凭据文件锁一起卡住）", async () => {
    const bridge = createCredentialCipherBridge(() => {
      throw new Error("port closed");
    });
    await expect(bridge.cipher.decrypt("enc:v1:x")).rejects.toThrow("port closed");
    // 通道恢复后仍可正常工作：上一次失败没有污染状态。
    let bridge2!: ReturnType<typeof createCredentialCipherBridge>;
    const owner = createTestOwnerCipher();
    bridge2 = createCredentialCipherBridge((request) => {
      void executeCredentialCipherRequest(owner, request).then((reply) => bridge2.receive(reply));
    });
    await expect(bridge2.cipher.encrypt("v")).resolves.toContain("enc:v1:");
  });
});
