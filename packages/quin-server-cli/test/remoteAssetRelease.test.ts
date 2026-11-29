import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import {
  SOURCE_SERVER_RELEASE_DESCRIPTOR_FILE_NAME,
  beginSourceServerRemoteReleaseGeneration,
  collectSourceServerRemoteReleaseArchives,
} from "../src/packaging/remoteAssetRelease.js";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-remote-release-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

async function writeArchive(dir: string, target: string, content: string): Promise<string> {
  const path = join(dir, `quin-server-${target}.tar.gz`);
  await writeFile(path, content, "utf8");
  return path;
}

test("remoteAssetRelease：收集归档并发布 descriptor", async () => {
  const distDir = await createTempDir();
  const releaseDir = await createTempDir();
  await writeArchive(distDir, "linux-x64", "archive-bytes");

  const collected = await collectSourceServerRemoteReleaseArchives({
    distReleaseDir: distDir,
    versionReleaseDir: releaseDir,
    version: "1.2.3",
    targets: ["linux-x64"],
  });

  assert.equal(collected.length, 1);
  assert.equal(collected[0], join(releaseDir, "quin-server-linux-x64.tar.gz"));
  const size = (await stat(collected[0]!)).size;
  assert.equal(size, "archive-bytes".length);

  const descriptor = JSON.parse(
    await readFile(join(releaseDir, SOURCE_SERVER_RELEASE_DESCRIPTOR_FILE_NAME), "utf8"),
  ) as {
    schemaVersion: number;
    version: string;
    archives: Array<{ target: string; fileName: string; sha256: string; sizeBytes: number }>;
  };
  assert.equal(descriptor.schemaVersion, 1);
  assert.equal(descriptor.version, "1.2.3");
  assert.equal(descriptor.archives.length, 1);
  assert.equal(descriptor.archives[0]?.target, "linux-x64");
  // 文件名前缀必须与 shared 的 release 校验一致，否则 descriptor 自己会 parse 失败。
  assert.equal(descriptor.archives[0]?.fileName, "quin-server-linux-x64.tar.gz");
  assert.equal(descriptor.archives[0]?.sha256.length, 64);
  assert.equal(descriptor.archives[0]?.sizeBytes, size);
});

test("remoteAssetRelease：缺归档时报出具体平台，且不留下 descriptor", async () => {
  const distDir = await createTempDir();
  const releaseDir = await createTempDir();
  await writeArchive(distDir, "linux-arm64", "other");

  await assert.rejects(
    () =>
      collectSourceServerRemoteReleaseArchives({
        distReleaseDir: distDir,
        versionReleaseDir: releaseDir,
        version: "1.2.3",
        targets: ["linux-x64"],
      }),
    /Missing Source Server remote release archive for linux-x64/u,
  );
  await assert.rejects(
    () => stat(join(releaseDir, SOURCE_SERVER_RELEASE_DESCRIPTOR_FILE_NAME)),
    /ENOENT/u,
  );
});

test("remoteAssetRelease：新一代构建开始时先撤销旧 descriptor", async () => {
  const releaseDir = await createTempDir();
  const descriptorPath = join(releaseDir, SOURCE_SERVER_RELEASE_DESCRIPTOR_FILE_NAME);
  await writeFile(descriptorPath, '{"schemaVersion":1}', "utf8");

  await beginSourceServerRemoteReleaseGeneration({ versionReleaseDir: releaseDir });

  await assert.rejects(() => stat(descriptorPath), /ENOENT/u);
});

test("remoteAssetRelease：多次构建同版本时 descriptor 按内容重写", async () => {
  const distDir = await createTempDir();
  const releaseDir = await createTempDir();
  await writeArchive(distDir, "linux-x64", "first");

  await collectSourceServerRemoteReleaseArchives({
    distReleaseDir: distDir,
    versionReleaseDir: releaseDir,
    version: "1.2.3",
    targets: ["linux-x64"],
  });
  const descriptorPath = join(releaseDir, SOURCE_SERVER_RELEASE_DESCRIPTOR_FILE_NAME);
  const first = await readFile(descriptorPath, "utf8");

  await writeArchive(distDir, "linux-x64", "second-content");
  await collectSourceServerRemoteReleaseArchives({
    distReleaseDir: distDir,
    versionReleaseDir: releaseDir,
    version: "1.2.3",
    targets: ["linux-x64"],
  });
  const second = await readFile(descriptorPath, "utf8");

  assert.notEqual(first, second);
});
