import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resetBoundCredentialStore } from "../src/credential-security/boundStoreReset.js";
import {
  advanceCredentialGeneration,
  assertCredentialGeneration,
  credentialGeneration,
} from "../src/credential-security/credentialGeneration.js";
import { createSystemCredentialCipher } from "../src/credential-security/systemCredentialCipher.js";

/**
 * D10 凭据安全强化验收里三条与「失败路径」有关的用例：
 * ① 已绑定来源的目录在密钥不可用时自动重置，旧数据备份、来源解绑；
 * ② 跨重置的写入被代次屏障拒绝（CREDENTIAL_STORE_CHANGED）；
 * ③ 失败诊断只保留阶段与固定格式错误码，不泄露路径、凭据值或原生错误正文。
 */
const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function tempCredentialsFile(prefix: string): Promise<{ dir: string; filePath: string }> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return { dir, filePath: join(dir, "credentials.json") };
}

describe("凭据库自动重置", () => {
  it("已绑定 os 且旧密文损坏时备份原文件、清空凭据库并解除来源绑定", async () => {
    const { dir, filePath } = await tempCredentialsFile("quin-cred-reset-");
    const original = JSON.stringify({
      "mcp:oauth:example": "enc:v2:os:0123456789abcdef01234567:payload",
    });
    await writeFile(filePath, original, { mode: 0o600 });
    await writeFile(join(dir, "credential-source"), "os\n", { mode: 0o600 });

    const failed = Promise.reject(Object.assign(new Error("missing"), {
      diagnostic: { stage: "missing" },
    }));
    failed.catch(() => undefined);
    const cache = new Map<string, Promise<unknown>>([[filePath, failed]]);

    const event = await resetBoundCredentialStore({
      filePath,
      cache,
      failed,
      diagnostic: { stage: "missing" },
      isManagedSecretValid: async () => false,
    });

    expect(event.status).toBe("reset");
    if (event.status !== "reset") return;
    expect(event.clearedEntries).toBe(1);
    expect(await readFile(filePath, "utf8")).toBe("{}\n");
    expect(cache.has(filePath)).toBe(false);
    // 来源解绑后，下一次 getKey 会按系统库可用性重新解析来源。
    await expect(readFile(join(dir, "credential-source"), "utf8")).rejects.toMatchObject({
      code: "ENOENT",
    });
    // 备份永久保留，仍由旧密钥加密，钥匙串恢复后还能救回数据。
    expect(event.backupPath).toBeTruthy();
    expect(await readFile(event.backupPath!, "utf8")).toBe(original);
    // 代次计数器必须与重置写出的是同一个文件：跨进程旧密钥缓存由此作废。
    await expect(readFile(`${filePath}.recovery-generation`, "utf8")).resolves.toBeTruthy();
  });

  it("未绑定来源且没有 os 密文时不得重置", async () => {
    const { filePath } = await tempCredentialsFile("quin-cred-reset-skip-");
    await writeFile(filePath, JSON.stringify({ key: "enc:v2:env:0123456789abcdef01234567:payload" }));

    const failed = Promise.reject(Object.assign(new Error("missing"), {
      diagnostic: { stage: "missing" },
    }));
    failed.catch(() => undefined);
    const cache = new Map<string, Promise<unknown>>([[filePath, failed]]);

    const event = await resetBoundCredentialStore({
      filePath,
      cache,
      failed,
      diagnostic: { stage: "missing" },
      isManagedSecretValid: async () => false,
    });

    expect(event.status).toBe("skipped");
    expect(cache.get(filePath)).toBe(failed);
  });
});

describe("代次屏障", () => {
  it("重置推进代次后，旧快照的写入被拒绝", async () => {
    const { filePath } = await tempCredentialsFile("quin-cred-generation-");
    await writeFile(filePath, "{}\n");

    const stale = await credentialGeneration(filePath);
    await advanceCredentialGeneration(filePath);

    await expect(assertCredentialGeneration(filePath, stale)).rejects.toMatchObject({
      code: "CREDENTIAL_STORE_CHANGED",
    });
    // 按当前存储重新领取代次即可继续写入。
    await expect(
      assertCredentialGeneration(filePath, await credentialGeneration(filePath)),
    ).resolves.toBeUndefined();
  });
});

describe("失败诊断脱敏", () => {
  it("诊断只保留阶段与错误码，不包含路径、凭据值或原生错误正文", async () => {
    const { dir, filePath } = await tempCredentialsFile("quin-cred-diagnostic-");
    const secretValue = "hunter2-super-secret-token";
    const cipher = createSystemCredentialCipher({
      filePath,
      env: {},
      keyStore: {
        get: async () => {
          throw Object.assign(
            new Error(`EPERM: operation not permitted, open '${dir}/credentials.json' ${secretValue}`),
            { code: "EPERM" },
          );
        },
        set: async () => undefined,
      },
    });

    const error = await cipher.encrypt("value").catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      code: "CREDENTIAL_SECURE_STORAGE_UNAVAILABLE",
      diagnostic: { stage: "read", errorCode: "EPERM" },
    });
    const serialized = JSON.stringify(error);
    expect(serialized).not.toContain(secretValue);
    expect(serialized).not.toContain(dir);
  });

  it("Windows 系统错误号被提取为数字，原始正文不进入诊断", async () => {
    const { filePath } = await tempCredentialsFile("quin-cred-diagnostic-os-");
    const cipher = createSystemCredentialCipher({
      filePath,
      env: {},
      keyStore: {
        get: async () => {
          throw new Error("Windows error code 1312: A specified logon session does not exist");
        },
        set: async () => undefined,
      },
    });

    const error = await cipher.encrypt("value").catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      diagnostic: { stage: "read", osCode: 1312 },
    });
    expect(JSON.stringify(error)).not.toContain("logon session");
  });
});
