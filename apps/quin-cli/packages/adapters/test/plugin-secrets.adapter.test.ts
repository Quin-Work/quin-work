import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  getPluginSecretsForScope,
  normalizePluginConfigPathForComparison,
  readPluginSecretsFile,
  removePluginSecrets,
  setPluginSecrets,
  updatePluginSecretsFile,
} from "../src/config/plugin-secrets.adapter.js";

async function withTempDir(run: (dir: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "quin-plugin-secrets-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("plugin-secrets：文件不存在时按空文件读取", async () => {
  await withTempDir(async (dir) => {
    const result = await readPluginSecretsFile(join(dir, "plugin-secrets.json"));
    assert.equal(result.status, "ok");
    assert.deepEqual(result.file, { version: 1, user: {}, workspaces: {} });
  });
});

test("plugin-secrets：user 与 workspace 两个 scope 各自独立", async () => {
  await withTempDir(async (dir) => {
    const path = join(dir, "plugin-secrets.json");
    await updatePluginSecretsFile(path, (file) =>
      setPluginSecrets(
        setPluginSecrets(file, { kind: "user" }, "plug", { token: "user-token" }, []),
        { kind: "workspace", root: "/work/a" },
        "plug",
        { token: "ws-token" },
        [],
      ),
    );

    const result = await readPluginSecretsFile(path);
    assert.equal(result.status, "ok");
    assert.equal(getPluginSecretsForScope(result.file, { kind: "user" }).plug?.token, "user-token");
    assert.equal(
      getPluginSecretsForScope(result.file, { kind: "workspace", root: "/work/a" }).plug?.token,
      "ws-token",
    );
  });
});

test("plugin-secrets：clearKeys 先删后写，与 config.json 合并语义一致", async () => {
  await withTempDir(async (dir) => {
    const path = join(dir, "plugin-secrets.json");
    await updatePluginSecretsFile(path, (file) =>
      setPluginSecrets(file, { kind: "user" }, "plug", { a: "1", b: "2" }, []),
    );
    await updatePluginSecretsFile(path, (file) =>
      setPluginSecrets(file, { kind: "user" }, "plug", { b: "3" }, ["a"]),
    );

    const result = await readPluginSecretsFile(path);
    assert.equal(result.status, "ok");
    assert.deepEqual(getPluginSecretsForScope(result.file, { kind: "user" }).plug, { b: "3" });
  });
});

test("plugin-secrets：删除后不留空壳", async () => {
  await withTempDir(async (dir) => {
    const path = join(dir, "plugin-secrets.json");
    await updatePluginSecretsFile(path, (file) =>
      setPluginSecrets(file, { kind: "workspace", root: "/work/a" }, "plug", { k: "v" }, []),
    );
    await updatePluginSecretsFile(path, (file) => removePluginSecrets(file, "plug", "all"));

    const result = await readPluginSecretsFile(path);
    assert.equal(result.status, "ok");
    assert.deepEqual(result.file, { version: 1, user: {}, workspaces: {} });
  });
});

test("plugin-secrets：损坏文件按空处理并备份原文件", async () => {
  await withTempDir(async (dir) => {
    const path = join(dir, "plugin-secrets.json");
    await writeFile(path, ":wq", "utf8");

    const result = await readPluginSecretsFile(path);
    assert.equal(result.status, "unreadable");
    if (result.status !== "unreadable") return;
    assert.equal(result.reason, "corrupt");
    assert.deepEqual(result.file, { version: 1, user: {}, workspaces: {} });

    const backups = readdirSync(dir).filter((name) => name !== "plugin-secrets.json");
    assert.equal(backups.length, 1);
  });
});

test("plugin-secrets：Windows 路径比较忽略大小写与分隔符差异", () => {
  assert.equal(
    normalizePluginConfigPathForComparison("C:\\Work\\A\\", "win32"),
    normalizePluginConfigPathForComparison("c:/work/a", "win32"),
  );
  assert.notEqual(
    normalizePluginConfigPathForComparison("/work/a", "linux"),
    normalizePluginConfigPathForComparison("/work/b", "linux"),
  );
});

test("plugin-secrets：写入后文件内容可被原样解析", async () => {
  await withTempDir(async (dir) => {
    const path = join(dir, "plugin-secrets.json");
    await updatePluginSecretsFile(path, (file) =>
      setPluginSecrets(file, { kind: "user" }, "plug", { k: "v" }, []),
    );
    const raw = JSON.parse(await readFile(path, "utf8")) as {
      version: number;
      user: Record<string, Record<string, string>>;
    };
    assert.equal(raw.version, 1);
    assert.equal(raw.user.plug?.k, "v");
  });
});
