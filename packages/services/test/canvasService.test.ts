import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CanvasDocumentError } from "../src/canvas/canvas.js";
import { createCanvasService } from "../src/canvas/canvasService.js";

/**
 * 画布服务面（PRD-Quin-Work.md FR-20.3 / 20.4）。
 *
 * 这一层要证明的是"搬运没搬丢"：业务规则在 store 里（那边有 12 例），
 * 这里验证服务签名、自动 id、以及把 store 的结果原样传出去。
 */

const WORKSPACE = "demo-0123456789abcdef";

async function makeService(now?: () => Date) {
  const root = await mkdtemp(join(tmpdir(), "quin-canvas-service-"));
  const service = createCanvasService({
    dataRootDir: root,
    env: {},
    ...(now === undefined ? {} : { now }),
  });
  return { root, service };
}

test("创建默认 id：可读、带时间戳、满足路径白名单", async () => {
  const { root, service } = await makeService(() => new Date("2026-03-04T05:06:07.000Z"));
  try {
    const created = await service.createCanvas({ workspaceId: WORKSPACE, name: "产物对比" });

    assert.match(created.id, /^canvas-20260304050607-[a-z0-9]{4}$/u);
    assert.equal(created.name, "产物对比");
    assert.deepEqual(await service.listCanvases({ workspaceId: WORKSPACE }), [
      {
        createdAt: created.createdAt,
        id: created.id,
        name: "产物对比",
        nodeCount: 0,
        updatedAt: created.updatedAt,
      },
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("读不存在的画布返回 null（不是空画布）", async () => {
  const { root, service } = await makeService();
  try {
    assert.equal(await service.readCanvas({ workspaceId: WORKSPACE, canvasId: "missing" }), null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("写入后读回一致；重命名与删除走服务面", async () => {
  const { root, service } = await makeService();
  try {
    const created = await service.createCanvas({
      workspaceId: WORKSPACE,
      id: "board-1",
      name: "旧",
    });
    const written = await service.writeCanvas({
      document: {
        ...created,
        viewport: { x: 12, y: -8, zoom: 0.5 },
        nodes: [
          {
            kind: "image",
            id: "n1",
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            zIndex: 0,
            artifactUri: "quin-artifact://s/a",
          },
        ],
      },
    });
    assert.equal(written.nodes.length, 1);

    const renamed = await service.renameCanvas({
      workspaceId: WORKSPACE,
      canvasId: "board-1",
      name: "新",
    });
    assert.equal(renamed.name, "新");
    assert.equal(renamed.nodes.length, 1);

    assert.deepEqual(await service.deleteCanvas({ workspaceId: WORKSPACE, canvasId: "board-1" }), {
      deleted: true,
    });
    assert.deepEqual(await service.deleteCanvas({ workspaceId: WORKSPACE, canvasId: "board-1" }), {
      deleted: false,
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("非法 id 由服务面如实拒绝（不吞掉错误）", async () => {
  const { root, service } = await makeService();
  try {
    await assert.rejects(
      service.createCanvas({ workspaceId: WORKSPACE, id: "../escape", name: "坏" }),
      CanvasDocumentError,
    );
    await assert.rejects(
      service.readCanvas({ workspaceId: WORKSPACE, canvasId: "../escape" }),
      CanvasDocumentError,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("画布目录按工作区隔离，且可直接交给「打开目录」", async () => {
  const { root, service } = await makeService();
  try {
    const first = await service.canvasDirectory({ workspaceId: WORKSPACE });
    const second = await service.canvasDirectory({ workspaceId: "other-ffffffffffffffff" });

    assert.equal(first.directory, join(root, "canvas", "demo"));
    assert.equal(second.directory, join(root, "canvas", "other"));
    assert.notEqual(first.directory, second.directory);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
