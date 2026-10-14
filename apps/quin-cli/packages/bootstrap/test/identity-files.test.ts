import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  loadIdentityFromFiles,
  resolveIdentityRootFromCliStorage,
} from "../src/app/identity-files.js";

/**
 * 身份文件 → 注入输入（PRD-Quin-Work.md FR-19.11）。
 *
 * 三个边界：
 *   ① **没建过文件就返回 undefined**：跑一次 CLI 不该在用户目录里造文件，也不该改变注入内容；
 *   ② **目录与桌面端同一个**：`<dataRoot>/cli` 的父目录下的 `identity/`；
 *   ③ **不编造**：文件里没写称呼，返回结构里就没有 userName。
 */

async function makeRoot(): Promise<{ root: string; cliStorageRoot: string; identityDir: string }> {
  const root = await mkdtemp(join(tmpdir(), "quin-cli-identity-"));
  const cliStorageRoot = join(root, "cli");
  const identityDir = join(root, "identity");
  await mkdir(cliStorageRoot, { recursive: true });
  return { root, cliStorageRoot, identityDir };
}

test("目录取 cliStorageRoot 的父目录下的 identity/", () => {
  assert.equal(resolveIdentityRootFromCliStorage("/home/u/.quin/cli"), "/home/u/.quin");
  assert.equal(
    resolveIdentityRootFromCliStorage(join("D:", "data", ".quin", "cli")),
    join("D:", "data", ".quin"),
  );
});

test("三个文件都不存在时返回 undefined（不建文件、不改变注入内容）", async () => {
  const { root, cliStorageRoot, identityDir } = await makeRoot();
  try {
    const snapshot = await loadIdentityFromFiles({ cliStorageRoot, env: {} });

    assert.equal(snapshot, undefined);
    // 读身份文件不该顺手把目录建出来（那是设置页 ensure 的职责）。
    await assert.rejects(readdir(identityDir), /ENOENT/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("读三个文件：名字、自我介绍、SOUL、USER 画像各就各位", async () => {
  const { root, cliStorageRoot, identityDir } = await makeRoot();
  try {
    await mkdir(identityDir, { recursive: true });
    await writeFile(
      join(identityDir, "IDENTITY.md"),
      "---\nname: 小小囊\n---\n\n我是小小囊，负责把长任务跑完。\n",
      "utf8",
    );
    await writeFile(
      join(identityDir, "SOUL.md"),
      "---\nname: 深夜专注\nkeepCodingInstructions: false\n---\n\n少寒暄，多给结论。\n",
      "utf8",
    );
    await writeFile(
      join(identityDir, "USER.md"),
      "---\naddress: 老板\nrelationship: colleague\n---\n\n习惯先看结论。\n",
      "utf8",
    );

    const snapshot = await loadIdentityFromFiles({ cliStorageRoot, env: {} });
    assert.ok(snapshot);
    assert.equal(snapshot.identity.assistantName, "小小囊");
    assert.equal(snapshot.identity.selfIntroduction, "我是小小囊，负责把长任务跑完。");
    assert.equal(snapshot.identity.soulName, "深夜专注");
    assert.equal(snapshot.identity.soulPrompt, "少寒暄，多给结论。");
    assert.equal(snapshot.identity.userProfile, "习惯先看结论。");
    assert.deepEqual(snapshot.personaFromFiles, { assistantName: "小小囊", userName: "老板" });
    assert.equal(snapshot.directory, identityDir);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("文件里没写称呼时返回结构里没有 userName（不编造）", async () => {
  const { root, cliStorageRoot, identityDir } = await makeRoot();
  try {
    await mkdir(identityDir, { recursive: true });
    await writeFile(join(identityDir, "IDENTITY.md"), "---\nname: 小囊\n---\n", "utf8");

    const snapshot = await loadIdentityFromFiles({ cliStorageRoot, env: {} });
    assert.ok(snapshot);
    assert.equal(snapshot.identity.assistantName, "小囊");
    // 只有 IDENTITY.md 时不该凭空多出一个称呼。
    assert.deepEqual(snapshot.personaFromFiles, { assistantName: "小囊" });
    assert.equal(snapshot.identity.soulPrompt, undefined);
    assert.equal(snapshot.identity.userProfile, undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("QUIN_IDENTITY_DIR 覆盖目录（自定义路径的用户）", async () => {
  const { root, cliStorageRoot } = await makeRoot();
  const custom = await mkdtemp(join(tmpdir(), "quin-cli-identity-custom-"));
  try {
    await writeFile(join(custom, "IDENTITY.md"), "---\nname: 自定义目录\n---\n", "utf8");

    const snapshot = await loadIdentityFromFiles({
      cliStorageRoot,
      env: { QUIN_IDENTITY_DIR: custom },
    });
    assert.ok(snapshot);
    assert.equal(snapshot.directory, custom);
    assert.equal(snapshot.identity.assistantName, "自定义目录");
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(custom, { recursive: true, force: true });
  }
});

test("空 SOUL 正文不进注入输入（空人设等于没人设）", async () => {
  const { root, cliStorageRoot, identityDir } = await makeRoot();
  try {
    await mkdir(identityDir, { recursive: true });
    await writeFile(join(identityDir, "SOUL.md"), "---\nname: 只有名字\n---\n\n   \n", "utf8");

    const snapshot = await loadIdentityFromFiles({ cliStorageRoot, env: {} });
    assert.ok(snapshot);
    assert.equal(snapshot.identity.soulPrompt, undefined);
    assert.equal(snapshot.identity.soulName, undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
