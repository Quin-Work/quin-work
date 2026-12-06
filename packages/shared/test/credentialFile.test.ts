import { chmod, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { prepareServerCredentialFile, resolveServerCredentialFile } from "../src/credential-security/credentialFile.js";
import { createSystemCredentialCipher } from "../src/credential-security/systemCredentialCipher.js";

/**
 * Server 凭据文件装配（上游 ZCT-2120452663971209216）。
 *
 * 关键不变量：共享库被同机 Desktop 固定为系统库后，Server 必须改用自有库，
 * 且「自有目录存在」等价于「其密钥已就绪」——否则按准备命令之外的路径启动的 Core
 * 会选中一个没有密钥的自有库，之后再也回不到可用状态。
 */
const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/** 模拟同机 Desktop 已把共享库固定为系统库来源的 HOME。 */
async function setup(options: { pinOs?: boolean } = {}) {
  const home = await mkdtemp(join(tmpdir(), "quin-server-credential-file-"));
  dirs.push(home);
  const sharedDir = join(home, ".quin", "v2");
  await mkdir(sharedDir, { recursive: true });
  if (options.pinOs ?? true) {
    await writeFile(join(sharedDir, "credential-source"), "os\n", { mode: 0o600 });
  }
  const serverRoot = join(home, ".quin", "server");
  await mkdir(serverRoot, { recursive: true });
  return {
    serverRoot,
    serverDir: join(serverRoot, "credentials"),
    sharedFilePath: join(sharedDir, "credentials.json"),
    serverFilePath: join(serverRoot, "credentials", "credentials.json"),
  };
}

function countingKeyStore() {
  const calls = { get: 0, set: 0 };
  return {
    calls,
    keyStore: {
      get: async () => {
        calls.get++;
        return null;
      },
      set: async () => {
        calls.set++;
      },
    },
  };
}

const posixOnly = process.platform === "win32" || process.getuid?.() === 0 ? it.skip : it;

describe("Server 自有凭据库", () => {
  it("发布带私有密钥的自有目录，重复准备保持不变", async () => {
    const layout = await setup();

    await expect(prepareServerCredentialFile({ ...layout, env: {} })).resolves.toBe(
      layout.serverFilePath,
    );
    const secret = await readFile(join(layout.serverDir, "credential-secret"), "utf8");
    if (process.platform !== "win32") {
      expect((await stat(layout.serverDir)).mode & 0o777).toBe(0o700);
      expect((await stat(join(layout.serverDir, "credential-secret"))).mode & 0o777).toBe(0o600);
    }
    // 临时发布目录不残留。
    expect((await readdir(layout.serverRoot)).filter((name) => name.endsWith(".tmp"))).toEqual([]);

    await expect(prepareServerCredentialFile({ ...layout, env: {} })).resolves.toBe(
      layout.serverFilePath,
    );
    expect(await readFile(join(layout.serverDir, "credential-secret"), "utf8")).toBe(secret);
    await expect(resolveServerCredentialFile(layout)).resolves.toBe(layout.serverFilePath);
  });

  it("自有目录不存在时 Core 选用共享库", async () => {
    const layout = await setup();

    await expect(resolveServerCredentialFile(layout)).resolves.toBe(layout.sharedFilePath);
  });

  it("共享库里有显式密钥可读的 v2 数据时保持共享库", async () => {
    const layout = await setup();
    const env = { QUIN_CREDENTIAL_SECRET: "e".repeat(40) };
    const writer = createSystemCredentialCipher({
      filePath: layout.sharedFilePath,
      env,
      keyStore: countingKeyStore().keyStore,
    });
    await writeFile(
      layout.sharedFilePath,
      JSON.stringify({ "mcp:oauth:example": await writer.encrypt("token") }),
      { mode: 0o600 },
    );

    await expect(prepareServerCredentialFile({ ...layout, env })).resolves.toBe(
      layout.sharedFilePath,
    );
    await expect(stat(layout.serverDir)).rejects.toMatchObject({ code: "ENOENT" });
    await expect(resolveServerCredentialFile(layout)).resolves.toBe(layout.sharedFilePath);
  });

  it("自有路径被普通文件占用时拒绝切换凭据库", async () => {
    const layout = await setup();
    await writeFile(layout.serverDir, "not a directory");

    await expect(resolveServerCredentialFile(layout)).rejects.toThrow();
    await expect(prepareServerCredentialFile({ ...layout, env: {} })).rejects.toThrow();
  });

  posixOnly("服务端根目录不可读时拒绝切换凭据库", async () => {
    const layout = await setup();
    await prepareServerCredentialFile({ ...layout, env: {} });
    await chmod(layout.serverRoot, 0o000);
    try {
      await expect(resolveServerCredentialFile(layout)).rejects.toMatchObject({ code: "EACCES" });
    } finally {
      await chmod(layout.serverRoot, 0o700);
    }
  });
});
