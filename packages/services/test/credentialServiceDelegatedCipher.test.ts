import { mkdir, readFile } from "node:fs/promises";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCredentialCipherProvider } from "../src/credential/providers/credentialCipherProvider.js";

const originalHome = process.env.HOME;
const originalSecret = process.env.QUIN_CREDENTIAL_SECRET;
const tempHomes: string[] = [];

function makeTempHome(): string {
  const home = mkdtempSync(join(tmpdir(), "quin-credential-bridge-home-"));
  tempHomes.push(home);
  return home;
}

function credentialsFileIn(home: string): string {
  return join(home, ".quin", "v2", "credentials.json");
}

/**
 * 模拟 Host 侧拿到的委托加密器：主密钥不在本进程，每次加解密都是一次私有通道往返，
 * 因此**必须是异步**的。用它就能证明 credentialService 真的 await 了 provider。
 */
function createDelegatedCipher(owner: {
  encrypt(value: string): string;
  decrypt(value: string): string;
}) {
  const calls: string[] = [];
  return {
    calls,
    cipher: {
      async encrypt(value: string) {
        calls.push("encrypt");
        await Promise.resolve();
        return owner.encrypt(value);
      },
      async decrypt(value: string) {
        calls.push("decrypt");
        await Promise.resolve();
        return owner.decrypt(value);
      },
    },
  };
}

async function loadService(home: string, dependencies: Record<string, unknown>) {
  process.env.HOME = home;
  vi.resetModules();
  const mod = await import("../src/credential/credentialService.js");
  return mod.createCredentialService(dependencies);
}

afterEach(() => {
  process.env.HOME = originalHome;
  if (originalSecret === undefined) delete process.env.QUIN_CREDENTIAL_SECRET;
  else process.env.QUIN_CREDENTIAL_SECRET = originalSecret;

  while (tempHomes.length > 0) {
    const home = tempHomes.pop();
    if (home) rmSync(home, { recursive: true, force: true });
  }
});

describe("credentialService with a delegated (bridged) cipher", () => {
  it("await 委托实现：写入的是委托方产出的密文，读回仍是明文", async () => {
    const home = makeTempHome();
    const owner = createCredentialCipherProvider({ env: { QUIN_CREDENTIAL_SECRET: "owner-key" } });
    const delegated = createDelegatedCipher(owner);
    const service = await loadService(home, { cipherProvider: delegated.cipher });

    await service.save("oauth:zai:access_token", "delegated-token");

    const stored = JSON.parse(readFileSync(credentialsFileIn(home), "utf-8")) as Record<
      string,
      string
    >;
    expect(stored["oauth:zai:access_token"]).toMatch(/^enc:v1:/);
    expect(stored["oauth:zai:access_token"]).not.toContain("delegated-token");
    await expect(service.load("oauth:zai:access_token")).resolves.toBe("delegated-token");
    // 两次往返都真的走了委托实现（没被本地 provider 悄悄代劳）。
    expect(delegated.calls).toEqual(["encrypt", "decrypt"]);
  });

  it("自报来源的 provider 保留其 keySource；委托实现标注 delegated", async () => {
    const home = makeTempHome();
    const owner = createCredentialCipherProvider({ env: { QUIN_CREDENTIAL_SECRET: "owner-key" } });
    const delegated = createDelegatedCipher(owner);

    const viaOwner = await loadService(home, { cipherProvider: owner });
    expect(viaOwner.keySource).toBe("env-secret");

    const viaBridge = await loadService(home, { cipherProvider: delegated.cipher });
    expect(viaBridge.keySource).toBe("delegated");
  });

  it("旧明文数据在委托实现下仍可读，并在下一次写入时就地迁移成密文", async () => {
    const home = makeTempHome();
    const file = credentialsFileIn(home);
    await mkdir(join(home, ".quin", "v2"), { recursive: true });
    writeFileSync(
      file,
      JSON.stringify({
        "oauth:bigmodel:access_token": "legacy-plaintext-token",
        "oauth:bigmodel:refresh_token": "legacy-plaintext-refresh",
      }),
      "utf-8",
    );

    const owner = createCredentialCipherProvider({ env: { QUIN_CREDENTIAL_SECRET: "owner-key" } });
    const service = await loadService(home, { cipherProvider: createDelegatedCipher(owner).cipher });

    // 第一步：旧明文必须读得出来（不能让"接了桥"变成"读不出旧凭据"）。
    await expect(service.load("oauth:bigmodel:access_token")).resolves.toBe(
      "legacy-plaintext-token",
    );

    // 第二步：下一次写入把这条值就地迁移成密文，且没动其它 key 的可读性。
    await service.save("oauth:bigmodel:access_token", "rotated-token");
    const stored = JSON.parse(await readFile(file, "utf-8")) as Record<string, string>;
    expect(stored["oauth:bigmodel:access_token"]).toMatch(/^enc:v1:/);
    expect(stored["oauth:bigmodel:refresh_token"]).toBe("legacy-plaintext-refresh");
    await expect(service.load("oauth:bigmodel:access_token")).resolves.toBe("rotated-token");
    await expect(service.load("oauth:bigmodel:refresh_token")).resolves.toBe(
      "legacy-plaintext-refresh",
    );
  });

  it("provider 缺失时回落到本进程自持密钥（不是明文、也不是不可用）", async () => {
    const home = makeTempHome();
    process.env.QUIN_CREDENTIAL_SECRET = "fallback-secret";
    const service = await loadService(home, {});

    await service.save("oauth:zai:access_token", "fallback-token");

    const stored = JSON.parse(await readFile(credentialsFileIn(home), "utf-8")) as Record<
      string,
      string
    >;
    // 默认实现已换成系统凭据加密器：显式 QUIN_CREDENTIAL_SECRET 下写 v2 env 前缀
    // （钥匙串不可用或未配置时才走 os 前缀），旧 enc:v1 仍可读。
    expect(stored["oauth:zai:access_token"]).toMatch(/^enc:v2:env:/);
    expect(service.keySource).toBe("env-secret");
    await expect(service.load("oauth:zai:access_token")).resolves.toBe("fallback-token");
  });
});
