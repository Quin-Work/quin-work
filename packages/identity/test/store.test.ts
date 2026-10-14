import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { IDENTITY_FILE_NAME, SOUL_FILE_NAME, USER_FILE_NAME } from "../src/types.js";
import { createIdentityStore, IDENTITY_DIR_ENV, resolveIdentityDirectory } from "../src/store.js";

/**
 * 身份文件目录：读写、补齐、监听、导入导出（PRD-Quin-Work.md FR-19.6 / 19.7 / 19.9）。
 *
 * 全部真写盘（临时目录）。三条边界最要紧：
 * 1. `read()` **不建文件**：看一眼设置不该改磁盘；
 * 2. `ensure()` 只补缺失，**不覆盖**已有内容；
 * 3. 外部改文件要能触发回调，而我们自己写完触发的事件**不该**再通知一遍。
 */

async function makeWorkspace(): Promise<{
  readonly root: string;
  readonly store: ReturnType<typeof createIdentityStore>;
}> {
  const root = await mkdtemp(join(tmpdir(), "quin-identity-"));
  const store = createIdentityStore({ dataRootDir: root, env: {}, debounceMs: 20 });
  return { root, store };
}

test("目录默认落在 <dataRootDir>/identity，环境变量优先", () => {
  assert.equal(
    resolveIdentityDirectory({ dataRootDir: "/data", env: {} }),
    join("/data", "identity"),
  );
  assert.equal(
    resolveIdentityDirectory({
      dataRootDir: "/data",
      env: { [IDENTITY_DIR_ENV]: "D:/custom/identity" },
    }),
    "D:/custom/identity",
  );
  assert.equal(
    resolveIdentityDirectory({ dataRootDir: "/data", env: { [IDENTITY_DIR_ENV]: "   " } }),
    join("/data", "identity"),
  );
});

test("read 不建文件，ensure 按模板补齐且不覆盖已有内容", async () => {
  const { root, store } = await makeWorkspace();
  try {
    const before = await store.read();
    assert.deepEqual(before, { identity: null, soul: null, user: null });
    await assert.rejects(readFile(join(root, "identity", IDENTITY_FILE_NAME)));

    const created = await store.ensure();
    assert.deepEqual(
      [...created].sort(),
      [IDENTITY_FILE_NAME, SOUL_FILE_NAME, USER_FILE_NAME].sort(),
    );

    // 手改一行，再 ensure 一次：不能覆盖。
    const identityPath = join(root, "identity", IDENTITY_FILE_NAME);
    await writeFile(identityPath, "---\nname: 我自己改的\n---\n\n介绍\n", "utf8");
    const again = await store.ensure();
    assert.deepEqual(again, []);
    assert.ok((await readFile(identityPath, "utf8")).includes("我自己改的"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("写入后读回：frontmatter 与正文都对得上", async () => {
  const { root, store } = await makeWorkspace();
  try {
    await store.writeIdentity({ assistantName: "小小囊", introduction: "我是小小囊。" });
    await store.writeSoul({
      name: "深夜模式",
      prompt: "少寒暄，多给结论。",
      behavior: { verbosity: "terse" },
    });
    await store.writeUser({
      address: "老板",
      relationship: "colleague",
      profile: "习惯先看结论。",
    });

    const files = await store.read();
    assert.ok(files.identity?.includes("name: 小小囊"));
    assert.ok(files.identity?.includes("我是小小囊。"));
    assert.ok(files.soul?.includes("name: 深夜模式"));
    assert.ok(files.soul?.includes("少寒暄，多给结论。"));
    assert.ok(files.soul?.includes("verbosity: terse"));
    assert.ok(files.user?.includes("address: 老板"));
    assert.ok(files.user?.includes("习惯先看结论。"));

    // 写完不留临时文件：外部编辑器不会看到写了一半的副本。
    const entries = await readdir(join(root, "identity"));
    assert.deepEqual(entries.sort(), [IDENTITY_FILE_NAME, SOUL_FILE_NAME, USER_FILE_NAME].sort());
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("清空单项：把值设为 null 会删键，正文设为 null 会清空但保留 frontmatter", async () => {
  const { root, store } = await makeWorkspace();
  try {
    await store.writeUser({ address: "老板", profile: "画像正文" });
    await store.writeUser({ address: null, profile: null });

    const content = await readFile(join(root, "identity", USER_FILE_NAME), "utf8");
    assert.ok(!content.includes("address:"));
    assert.ok(!content.includes("画像正文"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("外部编辑触发一次回调；自己写入不触发", async () => {
  const { root, store } = await makeWorkspace();
  try {
    await store.ensure();
    let notifications = 0;
    const handle = store.watch(() => {
      notifications += 1;
    });
    await delay(50);

    // 自己写：内容摘要是我们自己更新的，所以不该回调。
    await store.writeIdentity({ assistantName: "自己写的" });
    await delay(80);
    assert.equal(notifications, 0, "自己写入不该触发外部变更回调");

    // 外部写：要回调。
    await writeFile(
      join(root, "identity", SOUL_FILE_NAME),
      "---\nname: 外部改的\n---\n\n外部正文\n",
      "utf8",
    );
    await delay(120);
    assert.equal(notifications, 1, "外部编辑应触发一次回调");

    // 再写一次相同内容：没有实质变化，不再打扰。
    await writeFile(
      join(root, "identity", SOUL_FILE_NAME),
      "---\nname: 外部改的\n---\n\n外部正文\n",
      "utf8",
    );
    await delay(120);
    assert.equal(notifications, 1);

    handle.dispose();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("导出带走存在的文件，导入能填回来（并跳过坏文件）", async () => {
  const { root, store } = await makeWorkspace();
  const target = await mkdtemp(join(tmpdir(), "quin-identity-export-"));
  const broken = await mkdtemp(join(tmpdir(), "quin-identity-broken-"));
  try {
    await store.writeIdentity({ assistantName: "小囊", introduction: "介绍" });
    await store.writeUser({ address: "老板" });

    const exported = await store.exportTo(target);
    assert.deepEqual([...exported].sort(), [IDENTITY_FILE_NAME, USER_FILE_NAME].sort());

    // 目标目录里的文件能被导入回来：换个空 store 验证。
    const freshRoot = await mkdtemp(join(tmpdir(), "quin-identity-fresh-"));
    const fresh = createIdentityStore({ dataRootDir: freshRoot, env: {} });
    const result = await fresh.importFrom(target);
    assert.deepEqual([...result.imported].sort(), [IDENTITY_FILE_NAME, USER_FILE_NAME].sort());
    // SOUL.md 在来源里不存在：如实报告跳过了它，而不是假装"整次导入成功"。
    assert.deepEqual(result.skipped, [`${SOUL_FILE_NAME}：源文件不存在或不是普通文件`]);
    const snapshot = await fresh.snapshot();
    assert.equal(snapshot.assistantName, "小囊");
    assert.equal(snapshot.userAddress, "老板");
    await rm(freshRoot, { recursive: true, force: true });

    // 只补缺失：目标已经有 IDENTITY.md 时不覆盖。
    const fill = await store.importFrom(target, { mode: "fill-missing" });
    assert.deepEqual(fill.imported, []);
    assert.ok(fill.skipped.some((entry) => entry.startsWith(IDENTITY_FILE_NAME)));

    // 坏文件被跳过而不是让整次导入失败。
    await writeFile(join(broken, IDENTITY_FILE_NAME), "---\nname: [未闭合\n---\n\n正文\n", "utf8");
    const brokenResult = await store.importFrom(broken, { mode: "fill-missing" });
    assert.deepEqual(brokenResult.imported, []);
    assert.ok(brokenResult.skipped.some((entry) => entry.includes("frontmatter")));
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(target, { recursive: true, force: true });
    await rm(broken, { recursive: true, force: true });
  }
});

test("snapshot 走文件 + 设置页覆盖，且 setting 优先", async () => {
  const { root, store } = await makeWorkspace();
  try {
    await store.writeIdentity({ assistantName: "文件里的名字" });
    await store.writeUser({ address: "文件里的称呼" });
    await store.writeSoul({ name: "默认", prompt: "人设正文", behavior: { optionsCount: 3 } });

    const fromFiles = await store.snapshot();
    assert.equal(fromFiles.assistantName, "文件里的名字");
    assert.equal(fromFiles.assistantNameSource, "file");
    assert.equal(fromFiles.userAddress, "文件里的称呼");
    assert.equal(fromFiles.behavior.optionsCount, 3);
    assert.equal(fromFiles.soul?.prompt, "人设正文");

    const overridden = await store.snapshot({
      overlay: { assistantName: "设置页的名字", userAddress: "设置页的称呼" },
    });
    assert.equal(overridden.assistantName, "设置页的名字");
    assert.equal(overridden.assistantNameSource, "setting");
    assert.equal(overridden.userAddress, "设置页的称呼");
    assert.equal(overridden.userAddressSource, "setting");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("非普通文件（目录 / 符号链接）既不被当作身份文件读，也拒绝被写", async (t) => {
  const { root, store } = await makeWorkspace();
  const outside = await mkdtemp(join(tmpdir(), "quin-identity-outside-"));
  try {
    await store.ensure();

    // 目录顶替 SOUL.md：不是身份文件，读不到。
    await rm(join(root, "identity", SOUL_FILE_NAME), { force: true });
    await mkdir(join(root, "identity", SOUL_FILE_NAME));
    assert.equal((await store.read()).soul, null);

    // 符号链接：Windows 上建链接需要开发者模式/管理员，建不出来就跳过这一半。
    await rm(join(root, "identity", SOUL_FILE_NAME), { recursive: true, force: true });
    const outsideFile = join(outside, "secret.md");
    await writeFile(outsideFile, "外部内容", "utf8");
    try {
      await symlink(outsideFile, join(root, "identity", SOUL_FILE_NAME));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EPERM") {
        t.diagnostic("跳过符号链接部分：当前 Windows 环境不允许创建符号链接");
        return;
      }
      throw error;
    }

    assert.equal((await store.read()).soul, null, "符号链接不该被读成身份文件");
    await assert.rejects(store.writeSoul({ name: "写进去" }), /拒绝写入符号链接/);
    assert.equal(await readFile(outsideFile, "utf8"), "外部内容");
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});
