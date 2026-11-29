import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ConfigResult } from "@quin/adapters/config";
import { readPluginSecretsFile } from "@quin/adapters/config";
import { afterEach, describe, expect, it } from "vitest";
import {
  applyPluginSecrets,
  removeStoredPluginSecrets,
  resolvePluginSecretsPath,
  savePluginOptions,
} from "../src/plugin-secrets.js";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-plugin-secrets-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

function configResultWithScopes(
  options: Record<string, Record<string, string | number | boolean>>,
  scopes: Record<string, Record<string, "user" | "workspace">>,
): ConfigResult {
  return {
    config: { plugins: { options } },
    sources: { plugins: { options: scopes } },
  } as unknown as ConfigResult;
}

describe("plugin-secrets 规则层", () => {
  it("按当前生效 scope 叠加私有值，未出现在私有文件里的键保持不动", () => {
    const configResult = configResultWithScopes(
      { plug: { token: "plain-token", region: "cn", size: 1 } },
      { plug: { token: "user", region: "workspace", size: "user" } },
    );
    const file = {
      version: 1 as const,
      user: { plug: { token: "user-secret" } },
      workspaces: { "/work/a": { plug: { region: "workspace-secret" } } },
    };

    const applied = applyPluginSecrets(configResult, file, "/work/a");

    expect(applied.config.plugins.options.plug).toEqual({
      token: "user-secret",
      region: "workspace-secret",
      size: 1,
    });
    // 原对象不被修改
    expect(configResult.config.plugins.options.plug?.token).toBe("plain-token");
  });

  it("没有 workspace root 时只叠加 user 私有值", () => {
    const configResult = configResultWithScopes(
      { plug: { region: "cn" } },
      { plug: { region: "workspace" } },
    );
    const file = {
      version: 1 as const,
      user: {},
      workspaces: { "/work/a": { plug: { region: "workspace-secret" } } },
    };

    expect(applyPluginSecrets(configResult, file, undefined).config.plugins.options.plug?.region).toBe(
      "cn",
    );
  });

  it("保存时敏感键进私有文件，config.json 里不留明文", async () => {
    const dir = await createTempDir();
    const configPath = join(dir, "config.json");
    const secretsPath = resolvePluginSecretsPath(join(dir, "plugins"));
    await writeFile(configPath, JSON.stringify({ plugins: { options: {} } }), "utf8");

    await savePluginOptions({
      clearOptionKeys: [],
      configPath,
      options: { apiKey: "sk-secret", region: "cn" },
      plugin: { id: "plug", userConfig: { apiKey: { sensitive: true }, region: {} } },
      scope: { kind: "user" },
      secretsPath,
    });

    const secrets = await readPluginSecretsFile(secretsPath);
    expect(secrets.status).toBe("ok");
    if (secrets.status !== "ok") return;
    expect(secrets.file.user.plug).toEqual({ apiKey: "sk-secret" });

    const rawConfig = JSON.parse(await readFile(configPath, "utf8")) as {
      plugins: { options: Record<string, Record<string, unknown>> };
    };
    expect(rawConfig.plugins.options.plug).toEqual({ region: "cn" });
  });

  it("旧明文敏感值在保存时自动迁入私有文件并从 config.json 删除", async () => {
    const dir = await createTempDir();
    const configPath = join(dir, "config.json");
    const secretsPath = resolvePluginSecretsPath(join(dir, "plugins"));
    await writeFile(
      configPath,
      JSON.stringify({ plugins: { options: { plug: { apiKey: "legacy-secret" } } } }),
      "utf8",
    );

    // 这次请求只改普通键，旧明文仍要迁走。
    await savePluginOptions({
      clearOptionKeys: [],
      configPath,
      options: { region: "cn" },
      plugin: { id: "plug", userConfig: { apiKey: { sensitive: true }, region: {} } },
      scope: { kind: "user" },
      secretsPath,
    });

    const secrets = await readPluginSecretsFile(secretsPath);
    expect(secrets.status).toBe("ok");
    if (secrets.status !== "ok") return;
    expect(secrets.file.user.plug).toEqual({ apiKey: "legacy-secret" });

    const rawConfig = JSON.parse(await readFile(configPath, "utf8")) as {
      plugins: { options: Record<string, Record<string, unknown>> };
    };
    expect(rawConfig.plugins.options.plug).toEqual({ region: "cn" });
  });

  it("敏感键改回普通后，旧私有值不会盖住新写的值", async () => {
    const dir = await createTempDir();
    const configPath = join(dir, "config.json");
    const secretsPath = resolvePluginSecretsPath(join(dir, "plugins"));
    await writeFile(configPath, JSON.stringify({ plugins: { options: {} } }), "utf8");

    await savePluginOptions({
      clearOptionKeys: [],
      configPath,
      options: { apiKey: "sk-secret" },
      plugin: { id: "plug", userConfig: { apiKey: { sensitive: true } } },
      scope: { kind: "user" },
      secretsPath,
    });
    // 清单把 apiKey 改回普通后，下一次保存走普通键路径。
    await savePluginOptions({
      clearOptionKeys: [],
      configPath,
      options: { apiKey: "plain-value" },
      plugin: { id: "plug", userConfig: { apiKey: {} } },
      scope: { kind: "user" },
      secretsPath,
    });

    const secrets = await readPluginSecretsFile(secretsPath);
    expect(secrets.status).toBe("ok");
    if (secrets.status !== "ok") return;
    expect(secrets.file.user.plug ?? {}).toEqual({});

    const rawConfig = JSON.parse(await readFile(configPath, "utf8")) as {
      plugins: { options: Record<string, Record<string, unknown>> };
    };
    expect(rawConfig.plugins.options.plug).toEqual({ apiKey: "plain-value" });
  });

  it("删除指定 scope 或全部 scope 的私有值", async () => {
    const dir = await createTempDir();
    const configPath = join(dir, "config.json");
    const secretsPath = resolvePluginSecretsPath(join(dir, "plugins"));
    await writeFile(configPath, JSON.stringify({ plugins: { options: {} } }), "utf8");

    await savePluginOptions({
      clearOptionKeys: [],
      configPath,
      options: { apiKey: "user-secret" },
      plugin: { id: "plug", userConfig: { apiKey: { sensitive: true } } },
      scope: { kind: "user" },
      secretsPath,
    });
    await savePluginOptions({
      clearOptionKeys: [],
      configPath,
      options: { apiKey: "ws-secret" },
      plugin: { id: "plug", userConfig: { apiKey: { sensitive: true } } },
      scope: { kind: "workspace", root: "/work/a" },
      secretsPath,
    });

    await removeStoredPluginSecrets(secretsPath, "plug", { kind: "user" });
    let secrets = await readPluginSecretsFile(secretsPath);
    expect(secrets.status).toBe("ok");
    if (secrets.status !== "ok") return;
    expect(secrets.file.user.plug).toBeUndefined();
    expect(Object.values(secrets.file.workspaces)[0]?.plug).toEqual({ apiKey: "ws-secret" });

    await removeStoredPluginSecrets(secretsPath, "plug", "all");
    secrets = await readPluginSecretsFile(secretsPath);
    expect(secrets.status).toBe("ok");
    if (secrets.status !== "ok") return;
    expect(secrets.file).toEqual({ version: 1, user: {}, workspaces: {} });
  });
});
