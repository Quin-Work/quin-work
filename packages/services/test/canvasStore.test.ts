import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  CANVAS_DOCUMENT_VERSION,
  CanvasDocumentError,
  createEmptyCanvasDocument,
  type CanvasNode,
} from "../src/canvas/canvas.js";
import { CANVAS_DIR_ENV, createCanvasStore } from "../src/canvas/canvasStore.js";

/**
 * 画布文档的落盘（PRD-Quin-Work.md FR-20.3 / 20.4 / 20.5）。
 *
 * 三条最要紧的性质：
 *   ① **读不到 ≠ 空画布**：文件不存在返回 null，内容坏掉抛错——把两者都变成空画布，
 *      用户会以为自己的画布被清空了；
 *   ② **列表不加载全文**：列表页只解析元信息（画布可能有几百个节点）；
 *   ③ **路径从源头白名单**：`..`、绝对路径、分隔符根本进不来。
 */

const WORKSPACE = "demo-0123456789abcdef";

async function makeStore(): Promise<{ root: string; store: ReturnType<typeof createCanvasStore> }> {
  const root = await mkdtemp(join(tmpdir(), "quin-canvas-"));
  const store = createCanvasStore({ dataRootDir: root, env: {} });
  return { root, store };
}

function imageNode(overrides: Partial<Extract<CanvasNode, { kind: "image" }>> = {}): CanvasNode {
  return {
    kind: "image",
    id: "node-1",
    x: 120,
    y: 80,
    width: 640,
    height: 360,
    zIndex: 1,
    artifactUri: "quin-artifact://session-1/artifact-1",
    ...overrides,
  };
}

test("目录落在 <dataRoot>/canvas/<workspaceLabel>，环境变量可覆盖", async () => {
  const { root, store } = await makeStore();
  try {
    const directory = store.directoryFor(WORKSPACE);
    // 目录名走既有工作区标签规则：去掉尾部 `-<16 位哈希>`，留下可读前缀。
    assert.equal(directory, join(root, "canvas", "demo"));

    const custom = createCanvasStore({
      dataRootDir: root,
      env: { [CANVAS_DIR_ENV]: join(root, "x") },
    });
    assert.equal(custom.directoryFor(WORKSPACE), join(root, "x", "demo"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("新建空画布：视口是 1:1，节点为空，版本与时间戳齐备", async () => {
  const { root, store } = await makeStore();
  try {
    const created = await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "产物对比" });

    assert.equal(created.version, CANVAS_DOCUMENT_VERSION);
    assert.equal(created.name, "产物对比");
    assert.deepEqual(created.viewport, { x: 0, y: 0, zoom: 1 });
    assert.deepEqual(created.nodes, []);
    assert.equal(created.id, "board-1");

    const readBack = await store.read(WORKSPACE, "board-1");
    assert.deepEqual(readBack, created);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("写入后读回：节点、视口、层级、分组、备注都对得上", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "对比" });
    const current = (await store.read(WORKSPACE, "board-1"))!;
    const written = await store.write({
      ...current,
      viewport: { x: -320.5, y: 64, zoom: 0.55 },
      nodes: [
        imageNode({ groupId: "group-1", locked: true, note: "蓝绿发布截图", tags: ["部署"] }),
        imageNode({
          id: "node-2",
          kind: "video",
          artifactUri: "quin-artifact://s/a2",
          posterUri: "quin-artifact://s/p2",
          zIndex: 3,
        }),
        {
          kind: "group",
          id: "group-1",
          x: 0,
          y: 0,
          width: 800,
          height: 500,
          zIndex: 0,
          memberIds: ["node-1"],
        },
      ] as CanvasNode[],
    });

    assert.equal(written.nodes.length, 3);
    const readBack = (await store.read(WORKSPACE, "board-1"))!;
    assert.deepEqual(readBack.viewport, { x: -320.5, y: 64, zoom: 0.55 });
    const image = readBack.nodes.find((node) => node.id === "node-1") as Extract<
      CanvasNode,
      { kind: "image" }
    >;
    assert.equal(image.locked, true);
    assert.equal(image.note, "蓝绿发布截图");
    assert.deepEqual(image.tags, ["部署"]);
    assert.equal(image.groupId, "group-1");
    // 写入会刷新 updatedAt，但不动 createdAt。
    assert.equal(readBack.createdAt, current.createdAt);
    assert.notEqual(readBack.updatedAt, current.updatedAt);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("读不到 ≠ 空画布：缺失返回 null，坏文件抛错", async () => {
  const { root, store } = await makeStore();
  try {
    assert.equal(await store.read(WORKSPACE, "missing"), null);

    const directory = store.directoryFor(WORKSPACE);
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "坏文件" });
    await writeFile(join(directory, "board-1.json"), "{ 这不是 JSON", "utf8");
    await assert.rejects(store.read(WORKSPACE, "board-1"), CanvasDocumentError);

    await writeFile(
      join(directory, "board-1.json"),
      JSON.stringify({ version: 1, id: "board-1" }),
      "utf8",
    );
    await assert.rejects(store.read(WORKSPACE, "board-1"), /画布文档格式不对/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("列表只给元信息，且按更新时间倒序", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "第一张" });
    const first = (await store.read(WORKSPACE, "board-1"))!;
    await store.write({ ...first, nodes: [imageNode()] });
    await store.create({ workspaceId: WORKSPACE, id: "board-2", name: "第二张" });

    const listed = await store.list(WORKSPACE);
    assert.equal(listed.length, 2);
    // 元信息里没有 nodes 字段（列表不加载全文）。
    assert.equal("nodes" in listed[0]!, false);
    assert.equal(listed.find((entry) => entry.id === "board-1")?.nodeCount, 1);
    // 第二张更晚创建，排前面。
    assert.equal(listed[0]?.id, "board-2");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("重命名只改名字，节点与视口原样", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "旧名字" });
    const current = (await store.read(WORKSPACE, "board-1"))!;
    await store.write({ ...current, nodes: [imageNode()] });

    const renamed = await store.rename(WORKSPACE, "board-1", "新名字");
    assert.equal(renamed.name, "新名字");
    assert.equal(renamed.nodes.length, 1);
    assert.deepEqual(renamed.viewport, current.viewport);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("删除幂等：第一次 true，第二次 false", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "待删" });

    assert.equal(await store.remove(WORKSPACE, "board-1"), true);
    assert.equal(await store.remove(WORKSPACE, "board-1"), false);
    assert.deepEqual(await store.list(WORKSPACE), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("非法 id 与越界路径被直接拒绝（不靠拼完再检查）", async () => {
  const { root, store } = await makeStore();
  try {
    for (const bad of ["../escape", "a/b", "C:\\temp\\x", "", ".hidden", "x".repeat(80)]) {
      await assert.rejects(
        store.create({ workspaceId: WORKSPACE, id: bad, name: "坏 id" }),
        CanvasDocumentError,
      );
    }
    await assert.rejects(store.read(WORKSPACE, "../escape"), CanvasDocumentError);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("同 id 重复创建被拒（不静默覆盖别人的画布）", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "第一张" });
    await assert.rejects(
      store.create({ workspaceId: WORKSPACE, id: "board-1", name: "第二张" }),
      /画布 id 已存在/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("写坏内容被拒：非法节点形状不会落盘", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "校验" });
    const current = (await store.read(WORKSPACE, "board-1"))!;

    await assert.rejects(
      store.write({
        ...current,
        // 图像节点没有 artifactUri：判别联合里这是非法组合。
        nodes: [{ kind: "image", id: "n", x: 0, y: 0, width: 10, height: 10, zIndex: 1 }] as never,
      }),
      CanvasDocumentError,
    );
    // 文件保持原样（没有被写坏）。
    assert.deepEqual((await store.read(WORKSPACE, "board-1"))!.nodes, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("空画布工厂函数是唯一的文档构造入口", () => {
  const document = createEmptyCanvasDocument({
    id: "board-1",
    name: "空",
    workspaceId: WORKSPACE,
    now: new Date("2026-01-02T03:04:05.000Z"),
  });

  assert.equal(document.createdAt, "2026-01-02T03:04:05.000Z");
  assert.equal(document.updatedAt, document.createdAt);
  assert.equal(document.version, CANVAS_DOCUMENT_VERSION);
});

test("落盘是 JSON 文本（人可读、可版本化、可手改）", async () => {
  const { root, store } = await makeStore();
  try {
    await store.create({ workspaceId: WORKSPACE, id: "board-1", name: "可读" });
    const raw = await readFile(join(store.directoryFor(WORKSPACE), "board-1.json"), "utf8");

    assert.ok(raw.includes('\n  "name": "可读"'));
    assert.deepEqual((await readdir(store.directoryFor(WORKSPACE))).sort(), ["board-1.json"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
