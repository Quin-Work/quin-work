import { describe, expect, it } from "vitest";
import { credentialCipherRoundTripExample } from "./contract.example.js";
import { createCredentialCipherBridge, executeCredentialCipherRequest } from "./bridge.js";
import { CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE } from "./contract.js";

/**
 * 契约测试：两种实现（同步自持、异步委托）都必须通过同一个示例。
 * 这里不测具体密码学细节（那是 provider 自己的单测），只守"契约仍然成立"。
 */
describe("credential-security contract", () => {
  it("同步自持实现满足往返契约", async () => {
    const cipher = {
      encrypt: (value: string) => `enc:v1:${Buffer.from(value, "utf8").toString("base64url")}`,
      decrypt: (value: string) =>
        value.startsWith("enc:v1:")
          ? Buffer.from(value.slice("enc:v1:".length), "base64url").toString("utf8")
          : value,
    };
    await expect(credentialCipherRoundTripExample(cipher)).resolves.toBe(true);
  });

  it("异步委托实现（经桥）满足同一份往返契约", async () => {
    const owner = {
      encrypt: (value: string) => `enc:v1:${Buffer.from(value, "utf8").toString("base64url")}`,
      decrypt: (value: string) =>
        Buffer.from(value.slice("enc:v1:".length), "base64url").toString("utf8"),
    };
    let bridge!: ReturnType<typeof createCredentialCipherBridge>;
    bridge = createCredentialCipherBridge((request) => {
      void executeCredentialCipherRequest(owner, request).then((reply) => bridge.receive(reply));
    });

    await expect(credentialCipherRoundTripExample(bridge.cipher)).resolves.toBe(true);
  });

  it("透传实现不满足契约（密文等于明文时必须失败）", async () => {
    const passthrough = { encrypt: (value: string) => value, decrypt: (value: string) => value };
    await expect(credentialCipherRoundTripExample(passthrough)).resolves.toBe(false);
  });

  it("凭据桥关闭后一切加解密都以安全存储不可用失败（不会静默降级成明文）", async () => {
    const bridge = createCredentialCipherBridge(() => undefined);
    bridge.dispose();
    await expect(bridge.cipher.encrypt("x")).rejects.toMatchObject({
      code: CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
    });
  });
});
