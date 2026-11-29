/**
 * 凭据密钥的**来源恒定**：一旦某把密钥已经在用，就不许因为"这次读不出来"而换掉它。
 *
 * 为什么单独立一条：换钥的后果是静默的——旧密文从此解不开，用户看到的是"登录没了/API key 失效"，
 * 而不是"密钥换了"。上游 v3.18 的凭据加固把这条当成内核（来源标记 + 失败不重建 + 篡改不覆盖），
 * 这里钉住 Quin 侧等价的两条：
 *   1. 钥匙串里已有密钥时，解密失败**必须抛**，不得静默生成新钥覆盖；
 *   2. 只有"钥匙串里没有密钥"才允许首次生成，且生成后 `keySource` 如实上报。
 */

import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  createQuinCredentialCipher,
  type QuinCredentialCipher,
} from "../src/auth/credential-cipher.js";
import type { OsKeychain } from "../src/auth/os-keychain.js";

const ACCOUNT = "credential-cipher-key";

function memoryKeychain(initial?: string): OsKeychain & { sets: number } {
  let value = initial ?? null;
  const state = {
    sets: 0,
    backend: "test",
    note: "in-memory",
    get: (account: string) => (account === ACCOUNT ? value : null),
    set: (account: string, secret: string) => {
      if (account !== ACCOUNT) return false;
      state.sets += 1;
      value = secret;
      return true;
    },
    delete: () => {
      value = null;
      return true;
    },
  };
  return state as unknown as OsKeychain & { sets: number };
}

/** 用任意密钥加密一份密文，模拟"上一把钥匙写下的内容"。 */
function encryptWith(secret: string, plainText: string): string {
  const key = createHash("sha256").update(secret).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf-8"), cipher.final()]);
  return [
    "enc:v1:",
    iv.toString("base64url"),
    ".",
    cipher.getAuthTag().toString("base64url"),
    ".",
    encrypted.toString("base64url"),
  ].join("");
}

function cipherWithKeychain(keychain: OsKeychain): QuinCredentialCipher {
  return createQuinCredentialCipher({ env: {}, keychain });
}

describe("credential cipher — key source is sticky", () => {
  it("generates exactly one key on first use and reports os-keychain", () => {
    const keychain = memoryKeychain();
    const cipher = cipherWithKeychain(keychain);
    expect(keychain.sets).toBe(1);
    expect(cipher.keySource).toBe("os-keychain");
    expect(cipher.decrypt(cipher.encrypt("api-key"))).toBe("api-key");
  });

  it("reuses the stored key instead of writing a new one", () => {
    const keychain = memoryKeychain("existing-secret");
    const cipher = cipherWithKeychain(keychain);
    expect(keychain.sets).toBe(0);
    expect(cipher.keySource).toBe("os-keychain");
  });

  it("throws on a ciphertext from another key instead of silently re-keying", () => {
    const keychain = memoryKeychain("current-secret");
    const cipher = cipherWithKeychain(keychain);
    const foreign = encryptWith("some-other-secret", "api-key");

    expect(() => cipher.decrypt(foreign)).toThrow(/key mismatch|decrypt failed/i);
    // 关键：抛错之后钥匙串里那把仍应原样保留，没有被"修复"成新钥。
    expect(keychain.sets).toBe(0);
    expect(keychain.get(ACCOUNT)).toBe("current-secret");
  });

  it("round-trips its own values and passes plain values through untouched", () => {
    const keychain = memoryKeychain("current-secret");
    const cipher = cipherWithKeychain(keychain);
    expect(cipher.decrypt(cipher.encrypt("api-key"))).toBe("api-key");
    // 升级前的历史明文凭据（没有 enc:v1: 前缀）原样返回，不当成损坏。
    expect(cipher.decrypt("plain-value")).toBe("plain-value");
  });

  it("prefers an explicitly configured secret and never touches the keychain", () => {
    const keychain = memoryKeychain("ignored");
    const set = vi.spyOn(keychain, "set");
    const cipher = createQuinCredentialCipher({
      env: { QUIN_CREDENTIAL_SECRET: "configured" },
      keychain,
    });
    expect(cipher.keySource).toBe("env-secret");
    expect(set).not.toHaveBeenCalled();
  });

  it("reports derived-fallback when the keychain is unusable", () => {
    const broken: OsKeychain = {
      backend: "test",
      note: "broken",
      get: () => {
        throw new Error("keychain unavailable");
      },
      set: () => false,
      delete: () => false,
    };
    const cipher = createQuinCredentialCipher({ env: {}, keychain: broken });
    expect(cipher.keySource).toBe("derived-fallback");
    // 回退路径仍然自洽（能加能解），只是这层保护是弱的——由 keySource 如实上报。
    expect(cipher.decrypt(cipher.encrypt("api-key"))).toBe("api-key");
  });
});
