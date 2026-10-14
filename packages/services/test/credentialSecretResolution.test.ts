import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveDesktopCredentialSecret,
  type SafeStorageLike,
  type SecretFileIo,
} from "../src/credential/providers/credentialSecretResolution.js";

/**
 * 桌面凭据密钥的解析（PRD-Quin-Work.md FR-6.13 的桌面侧）。
 *
 * 三条路径与三种失败都要钉住，因为它们的后果都是静默的：
 *   - 首次运行**必须生成并落盘**（否则每次启动换密钥 → 旧凭据全部解不开）；
 *   - safeStorage 不可用**必须如实返回 unavailable**（Linux 上没装 keyring 后端很常见），
 *     让调用方走回退并告知用户，而不是假装保护到位；
 *   - 文件损坏/换机器（DPAPI 解不开）**不能抛**——凭据读不出来比"密钥弱"更糟。
 */

/** 假 safeStorage：加密就是加前缀，够验证"落盘的是加密后的内容"。 */
const fakeStorage = (available = true): SafeStorageLike => ({
  decryptString: (buffer) => {
    const text = buffer.toString("utf8");
    if (!text.startsWith("enc:")) throw new Error("not encrypted by this storage");
    return text.slice(4);
  },
  encryptString: (plainText) => Buffer.from(`enc:${plainText}`, "utf8"),
  isEncryptionAvailable: () => available,
});

function memoryIo(initial?: Buffer): SecretFileIo & { written: Buffer | undefined } {
  const state = { written: initial };
  return {
    get written() {
      return state.written;
    },
    read: () => state.written,
    write: (_path, data) => {
      state.written = data;
    },
  };
}

test("首次运行：生成随机密钥、以 safeStorage 加密后落盘，来源是 safe-storage", () => {
  const io = memoryIo();
  const result = resolveDesktopCredentialSecret({
    env: {},
    fileIo: io,
    keyFilePath: "C:/tmp/key.bin",
    safeStorage: fakeStorage(),
  });
  assert.equal(result.source, "safe-storage");
  assert.ok(result.secret && result.secret.length > 20);
  assert.ok(io.written, "密钥必须落盘，否则下次启动换密钥");
  assert.equal(
    io.written?.toString("utf8").startsWith("enc:"),
    true,
    "落盘的应当是 safeStorage 加密后的内容，不是明文",
  );
});

test("已有落盘密钥：读回同一个值（换了就会解不开旧凭据）", () => {
  const io = memoryIo();
  const first = resolveDesktopCredentialSecret({
    env: {},
    fileIo: io,
    keyFilePath: "k",
    safeStorage: fakeStorage(),
  });
  const second = resolveDesktopCredentialSecret({
    env: {},
    fileIo: memoryIo(io.written),
    keyFilePath: "k",
    safeStorage: fakeStorage(),
  });
  assert.equal(second.secret, first.secret);
  assert.equal(second.source, "safe-storage");
});

test("显式配置优先：环境变量有值时不动 safeStorage、不落盘", () => {
  const io = memoryIo();
  const result = resolveDesktopCredentialSecret({
    env: { QUIN_CREDENTIAL_SECRET: "configured-secret" },
    fileIo: io,
    keyFilePath: "k",
    safeStorage: fakeStorage(),
  });
  assert.deepEqual(result, { secret: "configured-secret", source: "env" });
  assert.equal(io.written, undefined);
});

test("safeStorage 不可用：如实返回 unavailable（不假装有保护、不落盘）", () => {
  const io = memoryIo();
  const result = resolveDesktopCredentialSecret({
    env: {},
    fileIo: io,
    keyFilePath: "k",
    safeStorage: fakeStorage(false),
  });
  assert.deepEqual(result, { secret: undefined, source: "unavailable" });
  assert.equal(io.written, undefined);

  const missing = resolveDesktopCredentialSecret({
    env: {},
    fileIo: io,
    keyFilePath: "k",
    safeStorage: undefined,
  });
  assert.equal(missing.source, "unavailable");
});

test("落盘文件解不开（换了用户/机器、或文件损坏）：重新生成，不抛异常", () => {
  const io = memoryIo(Buffer.from("garbage-not-encrypted", "utf8"));
  const result = resolveDesktopCredentialSecret({
    env: {},
    fileIo: io,
    keyFilePath: "k",
    safeStorage: fakeStorage(),
  });
  assert.equal(result.source, "safe-storage");
  assert.ok(result.secret);
  assert.equal(io.written?.toString("utf8").startsWith("enc:"), true);
});

test("写入失败：退回 unavailable 而不是把异常抛给启动流程", () => {
  const result = resolveDesktopCredentialSecret({
    env: {},
    fileIo: {
      read: () => undefined,
      write: () => {
        throw new Error("EACCES");
      },
    },
    keyFilePath: "k",
    safeStorage: fakeStorage(),
  });
  assert.equal(result.source, "unavailable");
  assert.equal(result.secret, undefined);
});

test("读出空串：当作没有（重新生成而不是把空密钥交给加密器）", () => {
  const io = memoryIo(Buffer.from("enc:   ", "utf8"));
  const result = resolveDesktopCredentialSecret({
    env: {},
    fileIo: io,
    keyFilePath: "k",
    safeStorage: fakeStorage(),
  });
  assert.equal(result.source, "safe-storage");
  assert.ok(result.secret && result.secret.trim().length > 0);
});
