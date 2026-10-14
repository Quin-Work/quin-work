import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { sanitizeToolArtifactPathSegment } from "@luan/shared/tool-artifacts";
import { createToolArtifactsService } from "../src/session/toolArtifactsService.js";

/**
 * 工具产物清单的 Host 侧实现（FR-20）。
 *
 * 它是**跨进程只读**：目录由 Agent 运行时（CLI）写，这里只读。所以断言的重点是
 * 「没产物」与「读不出来」必须分开（都返回空清单会让画布把"读不到"显示成"还没生成过"），
 * 只认真正产物的文件名（目录里可能有别的文件），以及
 * **workspace → `sess_…` 那一步换算**——磁盘上没有以 workspace 路径命名的目录，
 * 少了这一步清单会永远为空，而空清单看起来和"还没生成过"一模一样。
 */

const ID_A = "tool-result-3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const ID_B = "tool-result-3f2504e0-4f89-41d3-9a0c-0305e82c3302";
const SESSION_1 = "sess_11111111-1111-4111-8111-111111111111";
const SESSION_2 = "sess_22222222-2222-4222-8222-222222222222";
const WORKSPACE = "C:\\Users\\tester\\.luan\\workspace\\default";

/** 只回答"这个 workspace 有哪些 taskId"的替身（真实实现是任务索引）。 */
function taskScopeOf(taskIds: readonly string[]) {
  return {
    listTasks: async () => taskIds.map((taskId) => ({ taskId })),
  };
}

async function withRoot<T>(run: (root: string) => Promise<T>): Promise<T> {
  const root = await mkdtemp(join(tmpdir(), "luan-host-artifacts-"));
  try {
    return await run(root);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
}

async function seed(root: string, sessionId: string, fileName: string, content: string) {
  const sessionDir = join(root, sanitizeToolArtifactPathSegment(sessionId));
  await mkdir(sessionDir, { recursive: true });
  await writeFile(join(sessionDir, fileName), content);
}

test("会话目录不存在：空清单（不是错误）", async () => {
  await withRoot(async (root) => {
    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf([SESSION_1]),
    });
    assert.deepEqual(await service.list({ workspacePath: WORKSPACE }), []);
  });
});

test("没有会话来源：空清单，不猜目录", async () => {
  await withRoot(async (root) => {
    await seed(root, WORKSPACE, `call-1-${ID_A}.png`, "x");
    // 目录里真有个以 workspace 路径命名的目录也**不读**：那是对布局的误用，
    // 读它等于把"会话名"定义成"随便什么路径"，下次真实布局一变就静默失灵。
    const service = createToolArtifactsService({ artifactsRootDir: root });
    assert.deepEqual(await service.list({ workspacePath: WORKSPACE }), []);
  });
});

test("workspace → 会话集合：聚合该工作区所有会话的产物", async () => {
  await withRoot(async (root) => {
    await seed(root, SESSION_1, `call-1-${ID_A}.png`, "abc");
    await seed(root, SESSION_2, `call-2-${ID_B}.json`, "{}");

    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf([SESSION_1, SESSION_2]),
    });
    const listed = await service.list({ workspacePath: WORKSPACE });

    assert.deepEqual(
      listed.map((entry) => [entry.sessionId, entry.id]).sort(),
      [
        [SESSION_1, ID_A],
        [SESSION_2, ID_B],
      ].sort(),
    );
  });
});

test("别的工作区的会话不进清单", async () => {
  await withRoot(async (root) => {
    await seed(root, SESSION_1, `call-1-${ID_A}.png`, "abc");
    await seed(root, SESSION_2, `call-2-${ID_B}.png`, "abc");

    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf([SESSION_1]),
    });
    const listed = await service.list({ workspacePath: WORKSPACE });

    assert.deepEqual(
      listed.map((entry) => entry.sessionId),
      [SESSION_1],
    );
  });
});

test("只认产物文件名：别的文件不进清单，且不含磁盘路径", async () => {
  await withRoot(async (root) => {
    await seed(root, SESSION_1, `call-1-${ID_A}.png`, "abc");
    await seed(root, SESSION_1, "README.md", "not an artifact");

    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf([SESSION_1]),
    });
    const listed = await service.list({ workspacePath: WORKSPACE });

    assert.equal(listed.length, 1);
    assert.equal(listed[0]?.id, ID_A);
    assert.equal(listed[0]?.contentType, "image/png");
    assert.equal(listed[0]?.bytes, 3);
    assert.equal(listed[0]?.uri, `luan-artifact://${SESSION_1}/${ID_A}`);
    // 渲染层不该拿到 Host 的绝对路径。
    assert.equal("path" in (listed[0] as object), false);
  });
});

test("新→旧排序，且 limit 收起上限内", async () => {
  await withRoot(async (root) => {
    await seed(root, "s", `a-${ID_A}.json`, "{}");
    await new Promise((resolve) => setTimeout(resolve, 5));
    await seed(root, "s", `b-${ID_B}.json`, "{}");

    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf(["s"]),
    });
    const all = await service.list({ workspacePath: WORKSPACE });
    assert.deepEqual(
      all.map((entry) => entry.id),
      [ID_B, ID_A],
    );
    assert.equal((await service.list({ limit: 1, workspacePath: WORKSPACE })).length, 1);
  });
});

test("任务索引读不到：空清单（不抛异常）", async () => {
  await withRoot(async (root) => {
    await seed(root, SESSION_1, `call-1-${ID_A}.png`, "abc");
    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: {
        listTasks: async () => {
          throw new Error("index unavailable");
        },
      },
    });
    assert.deepEqual(await service.list({ workspacePath: WORKSPACE }), []);
  });
});

/**
 * 默认根目录必须跟着 **Agent 写入时用的 storage.dir** 走。
 *
 * 这组用例是用真夹具（临时 HOME + 临时 config.json）跑的：`resolveUserHomeDir`
 * 读 `process.env.HOME`/`USERPROFILE`，所以把 HOME 指到临时目录就等于换了一台机器。
 * 之所以值得专门测：根目录拼错的表现是"清单为空"，与"还没生成过"完全同形——
 * 上一版正是这样静默失效的。
 */
async function withFakeHome<T>(
  run: (home: string, env: NodeJS.ProcessEnv) => Promise<T>,
): Promise<T> {
  const home = await mkdtemp(join(tmpdir(), "luan-home-"));
  const previousHome = process.env.HOME;
  const previousUserProfile = process.env.USERPROFILE;
  const previousStorageDir = process.env.LUAN_STORAGE_DIR;
  delete process.env.LUAN_STORAGE_DIR;
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    return await run(home, process.env);
  } finally {
    if (previousHome === undefined) delete process.env.HOME;
    else process.env.HOME = previousHome;
    if (previousUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = previousUserProfile;
    if (previousStorageDir !== undefined) process.env.LUAN_STORAGE_DIR = previousStorageDir;
    await rm(home, { force: true, recursive: true });
  }
}

test("默认根：没有配置文件时用 <home>/.luan/cli/artifacts", async () => {
  await withFakeHome(async (home) => {
    const root = join(home, ".luan", "cli", "artifacts");
    await seed(root, SESSION_1, `call-1-${ID_A}.png`, "abc");
    // 故意不带 artifactsRootDir：走默认解析。
    const service = createToolArtifactsService({ taskScope: taskScopeOf([SESSION_1]) });
    const listed = await service.list({ workspacePath: WORKSPACE });
    assert.deepEqual(
      listed.map((entry) => entry.id),
      [ID_A],
    );
  });
});

test("默认根：config.json 改过 storage.dir 时跟着改（不再静默读空）", async () => {
  await withFakeHome(async (home) => {
    const customRoot = join(home, "custom-storage");
    await mkdir(join(home, ".luan", "cli"), { recursive: true });
    await writeFile(
      join(home, ".luan", "cli", "config.json"),
      JSON.stringify({ storage: { dir: customRoot } }),
    );
    await seed(join(customRoot, "cli", "artifacts"), SESSION_1, `call-1-${ID_A}.png`, "abc");
    // 默认位置也放一份，用来证明读的是配置指定的那一份、不是"两个都读"。
    await seed(join(home, ".luan", "cli", "artifacts"), SESSION_1, `call-2-${ID_B}.png`, "abc");

    const service = createToolArtifactsService({ taskScope: taskScopeOf([SESSION_1]) });
    const listed = await service.list({ workspacePath: WORKSPACE });
    assert.deepEqual(
      listed.map((entry) => entry.id),
      [ID_A],
    );
  });
});

test("默认根：LUAN_STORAGE_DIR 优先于 config.json（与运行时写入方同优先级）", async () => {
  await withFakeHome(async (home) => {
    const configRoot = join(home, "from-config");
    const envRoot = join(home, "from-env");
    await mkdir(join(home, ".luan", "cli"), { recursive: true });
    await writeFile(
      join(home, ".luan", "cli", "config.json"),
      JSON.stringify({ storage: { dir: configRoot } }),
    );
    await seed(join(configRoot, "cli", "artifacts"), SESSION_1, `call-1-${ID_B}.png`, "abc");
    await seed(join(envRoot, "cli", "artifacts"), SESSION_1, `call-1-${ID_A}.png`, "abc");

    process.env.LUAN_STORAGE_DIR = envRoot;
    const service = createToolArtifactsService({ taskScope: taskScopeOf([SESSION_1]) });
    const listed = await service.list({ workspacePath: WORKSPACE });
    assert.deepEqual(
      listed.map((entry) => entry.id),
      [ID_A],
    );
  });
});

test("read：按 artifactId 反查文件并返回字节（FR-16.6 产物回传要用）", async () => {
  await withRoot(async (root) => {
    await seed(root, SESSION_1, `call-9-${ID_A}.png`, "PNGDATA");
    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf([SESSION_1]),
    });

    const [item] = await service.list({ workspacePath: WORKSPACE });
    assert.ok(item);
    const bytes = await service.read({ item });
    assert.equal(new TextDecoder().decode(bytes ?? new Uint8Array()), "PNGDATA");
  });
});

test("read：产物已被清理时返回 null（按读不到处理，不重试）", async () => {
  await withRoot(async (root) => {
    const service = createToolArtifactsService({
      artifactsRootDir: root,
      taskScope: taskScopeOf([SESSION_1]),
    });
    const bytes = await service.read({
      item: {
        bytes: 1,
        contentType: "image/png",
        id: ID_B,
        mtimeMs: 1,
        sessionId: SESSION_1,
        uri: `luan-artifact://${SESSION_1}/${ID_B}`,
      },
    });
    assert.equal(bytes, null);
  });
});
