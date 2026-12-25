import assert from "node:assert/strict";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { DEFAULT_ASSISTANT_NAME } from "@quin/shared/persona";
import { createIdentityService } from "../src/identity/identityService.js";

/**
 * 称呼与身份的 Host 服务面（PRD-Quin-Work.md FR-19.6 / 19.7 / 19.9 / 19.25）。
 *
 * 这一层要证明的是"**搬运**没搬丢东西"：文件真相来自 `@quin/identity`，
 * 服务只负责路径解析、写完回读与订阅转发。所以每个用例都真的落到临时目录上。
 */

const FILES = ["IDENTITY.md", "SOUL.md", "USER.md"];

async function makeService(): Promise<{
  root: string;
  service: ReturnType<typeof createIdentityService>;
}> {
  const root = await mkdtemp(join(tmpdir(), "quin-identity-service-"));
  const service = createIdentityService({ dataRootDir: root, env: {} });
  return { root, service };
}

test("读身份不建文件；目录落在 <dataRootDir>/identity", async () => {
  const { root, service } = await makeService();
  try {
    const view = await service.readIdentity();

    assert.equal(view.directory, join(root, "identity"));
    assert.deepEqual(view.files, { identity: null, soul: null, user: null });
    assert.equal(view.snapshot.assistantName, DEFAULT_ASSISTANT_NAME);
    assert.equal(view.snapshot.assistantNameSource, "default");
    assert.equal(view.snapshot.userAddress, undefined);
    await assert.rejects(readdir(join(root, "identity")), /ENOENT/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ensureIdentityFiles 补齐三个文件，第二次调用不再新建", async () => {
  const { root, service } = await makeService();
  try {
    const first = await service.ensureIdentityFiles();
    assert.deepEqual([...first.created].sort(), [...FILES].sort());
    assert.equal(first.view.snapshot.assistantName, DEFAULT_ASSISTANT_NAME);

    const second = await service.ensureIdentityFiles();
    assert.deepEqual(second.created, []);
    assert.deepEqual((await readdir(join(root, "identity"))).sort(), [...FILES].sort());
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("写入三类文件后立刻回读，来源标成 file", async () => {
  const { root, service } = await makeService();
  try {
    const identity = await service.writeIdentity({
      assistantName: "小小囊",
      introduction: "我是小小囊。",
    });
    assert.equal(identity.view.snapshot.assistantName, "小小囊");
    assert.equal(identity.view.snapshot.assistantNameSource, "file");
    assert.equal(identity.view.snapshot.selfIntroduction, "我是小小囊。");

    const soul = await service.writeSoul({ name: "深夜模式", prompt: "少寒暄，多给结论。" });
    assert.equal(soul.view.snapshot.soul?.name, "深夜模式");
    assert.equal(soul.view.snapshot.soul?.prompt, "少寒暄，多给结论。");

    const user = await service.writeUser({ address: "老板", relationship: "colleague" });
    assert.equal(user.view.snapshot.userAddress, "老板");
    assert.equal(user.view.snapshot.relationship?.id, "colleague");
    assert.equal(user.view.snapshot.persona.userName, "老板");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("设置页显式值优先于文件（FR-19.25）", async () => {
  const { root, service } = await makeService();
  try {
    await service.writeIdentity({ assistantName: "文件名字" });
    await service.writeUser({ address: "文件称呼" });

    const fromFile = await service.readIdentity();
    assert.equal(fromFile.snapshot.assistantName, "文件名字");
    assert.equal(fromFile.snapshot.userAddress, "文件称呼");

    const overridden = await service.readIdentity({ overlay: { assistantName: "设置名字" } });
    assert.equal(overridden.snapshot.assistantName, "设置名字");
    assert.equal(overridden.snapshot.assistantNameSource, "setting");
    // 只覆盖了名字：称呼仍来自文件。
    assert.equal(overridden.snapshot.userAddress, "文件称呼");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("把值写成 null 会清掉该项，而不是留空值", async () => {
  const { root, service } = await makeService();
  try {
    await service.writeUser({ address: "老板", profile: "画像" });
    const cleared = await service.writeUser({ address: null, profile: null });

    assert.equal(cleared.view.snapshot.userAddress, undefined);
    assert.equal(cleared.view.snapshot.userAddressSource, "unset");
    assert.ok(!cleared.view.files.user?.includes("address:"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("人设的越权与越界项随着视图一起返回（FR-19.24：必须可见）", async () => {
  const { root, service } = await makeService();
  try {
    await service.writeSoul({
      name: "试验人设",
      behavior: { sandbox: "off", optionsCount: 99, proactiveness: "high" },
    });
    const view = await service.readIdentity();
    const { behavior, behaviorDropped, behaviorClamped } = view.snapshot;

    assert.equal(behavior.proactiveness, "high");
    assert.equal(behavior.optionsCount, 5);
    assert.equal(behavior.destructiveStillRequiresApproval, true);
    assert.deepEqual(behaviorClamped, [{ key: "optionsCount", from: "99", to: "5" }]);
    assert.equal(behaviorDropped[0]?.key, "sandbox");
    assert.equal(behaviorDropped[0]?.reason, "hard_bottom_line");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("工具优先序只在给出可用工具时才保留（FR-19.21）", async () => {
  const { root, service } = await makeService();
  try {
    await service.writeSoul({ behavior: { preferredToolOrder: ["Grep", "Bash"] } });

    const withoutTools = await service.readIdentity();
    assert.equal(withoutTools.snapshot.behavior.preferredToolOrder, undefined);
    assert.equal(withoutTools.snapshot.behaviorDropped[0]?.reason, "unauthorized_tool");

    const withTools = await service.readIdentity({ availableTools: ["Grep", "Read"] });
    assert.deepEqual(withTools.snapshot.behavior.preferredToolOrder, ["Grep"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("导出带走已有文件，导入可只补缺失", async () => {
  const { root, service } = await makeService();
  const target = await mkdtemp(join(tmpdir(), "quin-identity-export-"));
  const fresh = await mkdtemp(join(tmpdir(), "quin-identity-fresh-"));
  try {
    await service.writeIdentity({ assistantName: "小囊", introduction: "介绍" });
    await service.writeUser({ address: "老板" });

    const exported = await service.exportIdentity({ targetDirectory: target });
    assert.equal(exported.directory, target);
    assert.deepEqual([...exported.exported].sort(), ["IDENTITY.md", "USER.md"]);

    const freshService = createIdentityService({ dataRootDir: fresh, env: {} });
    const imported = await freshService.importIdentity({ sourceDirectory: target });
    assert.deepEqual([...imported.imported].sort(), ["IDENTITY.md", "USER.md"]);
    assert.deepEqual(imported.skipped, ["SOUL.md：源文件不存在或不是普通文件"]);

    const fill = await service.importIdentity({ sourceDirectory: target, mode: "fill-missing" });
    assert.deepEqual(fill.imported, []);
    assert.ok(fill.skipped.some((entry) => entry.startsWith("IDENTITY.md")));
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(target, { recursive: true, force: true });
    await rm(fresh, { recursive: true, force: true });
  }
});

test("外部改文件触发事件，退订之后不再触发", async () => {
  const { root, service } = await makeService();
  try {
    await service.ensureIdentityFiles();
    let notifications = 0;
    // 订阅走 RPC 事件通道（`onXxx` 属性），不是"把回调当参数传"——后者过不了 RPC 边界。
    const subscription = service.onIdentityChange(() => {
      notifications += 1;
    });
    // 事件是懒挂监听的（首个订阅者出现才建 watcher），要等它真的就绪再改文件。
    await delay(200);

    await writeFile(
      join(root, "identity", "SOUL.md"),
      "---\nname: 外部改的\n---\n\n外部正文\n",
      "utf8",
    );
    // 服务层用默认去抖窗口（200ms）：等待时间必须比它长，否则测的是「还没到点」。
    await delay(400);
    assert.equal(notifications, 1);

    subscription.dispose();
    await writeFile(
      join(root, "identity", "SOUL.md"),
      "---\nname: 再次外部改\n---\n\n再改\n",
      "utf8",
    );
    await delay(400);
    assert.equal(notifications, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("QUIN_IDENTITY_DIR 覆盖身份目录（自定义路径的用户）", async () => {
  const root = await mkdtemp(join(tmpdir(), "quin-identity-service-"));
  const custom = await mkdtemp(join(tmpdir(), "quin-identity-custom-"));
  try {
    const service = createIdentityService({
      dataRootDir: root,
      env: { QUIN_IDENTITY_DIR: custom },
    });
    const view = await service.readIdentity();

    assert.equal(view.directory, custom);
    await service.writeIdentity({ assistantName: "自定义目录" });
    assert.deepEqual((await readdir(custom)).sort(), ["IDENTITY.md"]);
    await assert.rejects(readdir(join(root, "identity")), /ENOENT/);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(custom, { recursive: true, force: true });
  }
});
