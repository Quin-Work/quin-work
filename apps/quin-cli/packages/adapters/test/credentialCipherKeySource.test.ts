import assert from "node:assert/strict";
import test from "node:test";
import {
  createQuinCredentialCipher,
  isEncryptedQuinCredentialValue,
} from "../src/auth/credential-cipher.js";
import type { OsKeychain } from "../src/auth/os-keychain.js";

/**
 * 凭据密钥的来源与迁移（PRD-Quin-Work.md FR-6.13）。
 *
 * 这一层最怕两种错法，都是静默的：
 *   ① **钥匙串拿不到却假装存在**：用户以为密钥受系统保护，实际还是可推导的字符串；
 *   ② **换密钥后读不懂旧密文**：升级即丢登录态。
 * 所以用例钉的是：来源优先级、回退时 `keySource` 如实、旧密文仍可解、写入用新密钥。
 */

function fakeKeychain(store: Map<string, string> = new Map()): OsKeychain & { store: Map<string, string> } {
  return {
    backend: "windows-credential-manager",
    delete: (account) => store.delete(account),
    get: (account) => store.get(account) ?? null,
    note: "fake",
    set: (account, secret) => {
      store.set(account, secret);
      return true;
    },
    store,
  };
}

const brokenKeychain = (): OsKeychain => ({
  backend: "none",
  delete: () => false,
  get: () => null,
  note: "broken",
  set: () => false,
});

test("钥匙串可用：首次生成随机密钥并写进去，keySource 如实为 os-keychain", () => {
  const keychain = fakeKeychain();
  const cipher = createQuinCredentialCipher({ env: {}, keychain });
  assert.equal(cipher.keySource, "os-keychain");
  assert.equal(keychain.store.size, 1, "随机密钥应当被存进钥匙串");

  const roundTrip = cipher.decrypt(cipher.encrypt("secret-value"));
  assert.equal(roundTrip, "secret-value");
});

test("钥匙串里已有密钥：复用它（同一份密文在两次创建之间能互相解开）", () => {
  const keychain = fakeKeychain();
  const first = createQuinCredentialCipher({ env: {}, keychain });
  const encrypted = first.encrypt("secret-value");
  const second = createQuinCredentialCipher({ env: {}, keychain });
  assert.equal(second.decrypt(encrypted), "secret-value");
});

test("钥匙串不可用：退回可推导密钥，且 keySource 明说是弱保护", () => {
  const cipher = createQuinCredentialCipher({ env: {}, keychain: brokenKeychain() });
  assert.equal(cipher.keySource, "derived-fallback");
  assert.equal(cipher.decrypt(cipher.encrypt("secret-value")), "secret-value");
});

test("钥匙串抛异常也不能拖垮凭据读取（回退而不是崩）", () => {
  const throwing: OsKeychain = {
    backend: "none",
    delete: () => false,
    get: () => {
      throw new Error("access denied");
    },
    note: "throwing",
    set: () => {
      throw new Error("access denied");
    },
  };
  const cipher = createQuinCredentialCipher({ env: {}, keychain: throwing });
  assert.equal(cipher.keySource, "derived-fallback");
  assert.equal(cipher.decrypt(cipher.encrypt("v")), "v");
});

test("环境变量显式给密钥时优先于钥匙串（自托管方统一注入的做法不能被擅改）", () => {
  const keychain = fakeKeychain();
  const cipher = createQuinCredentialCipher({
    env: { QUIN_CREDENTIAL_SECRET: "explicit-secret" },
    keychain,
  });
  assert.equal(cipher.keySource, "env-secret");
  assert.equal(keychain.store.size, 0, "显式给了密钥就不该再去动钥匙串");
});

test("迁移：换到钥匙串之后，旧的（可推导密钥加密的）密文仍然读得懂", () => {
  // 旧世界：没有钥匙串，密钥由平台/home/用户名推导。
  const legacy = createQuinCredentialCipher({ env: {}, keychain: brokenKeychain() });
  assert.equal(legacy.keySource, "derived-fallback");
  const oldCiphertext = legacy.encrypt("old-access-token");

  // 新世界：钥匙串可用（换成随机密钥）。旧密文必须还能解开——否则升级即丢登录态。
  const upgraded = createQuinCredentialCipher({ env: {}, keychain: fakeKeychain() });
  assert.equal(upgraded.keySource, "os-keychain");
  assert.equal(upgraded.decrypt(oldCiphertext), "old-access-token");
});

test("迁移后写入用新密钥：新密文与旧密文不同，且旧密钥解不开新密文", () => {
  const legacy = createQuinCredentialCipher({ env: {}, keychain: brokenKeychain() });
  const upgraded = createQuinCredentialCipher({ env: {}, keychain: fakeKeychain() });
  const newCiphertext = upgraded.encrypt("token");
  assert.notEqual(newCiphertext, legacy.encrypt("token"));
  assert.throws(() => legacy.decrypt(newCiphertext), /key mismatch/);
});

test("未加密的值原样返回；密文带 enc:v1: 前缀", () => {
  const cipher = createQuinCredentialCipher({ env: {}, keychain: fakeKeychain() });
  assert.equal(cipher.decrypt("plain-value"), "plain-value");
  assert.equal(isEncryptedQuinCredentialValue(cipher.encrypt("x")), true);
});
