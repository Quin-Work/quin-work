import assert from "node:assert/strict";
import test from "node:test";
import {
  CANVAS_DOCUMENT_VERSION,
  canvasDocumentSchema,
  type CanvasDocument,
} from "../src/canvas/canvas.js";

/**
 * 画布文档的两处**后加**字段（PRD-Luan-Work.md FR-20.14 / FR-20.4）。
 *
 * 加它们是因为界面态要落进文档（见 `packages/ui/src/app-shell/canvas/canvasDocMapping.ts`）：
 * 节点标题的本地覆盖、以及"隐藏名单 + 副本关系"这一节界面态。两条约束必须被钉住：
 *
 * - **可选**：老文档（或手写的文档）没有 `ui`、节点没有 `title` 也要能读——
 *   否则一次升级会让所有既有画布打不开；
 * - **仍然 strict**：多写一个键就报错，而不是被静默丢掉（静默丢字段等于"改了没生效"）。
 */

function baseDocument(extra: Record<string, unknown> = {}): unknown {
  return {
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "canvas-1",
    name: "画布",
    nodes: [],
    updatedAt: "2026-01-01T00:00:00.000Z",
    version: CANVAS_DOCUMENT_VERSION,
    viewport: { x: 0, y: 0, zoom: 1 },
    workspaceId: "ws",
    ...extra,
  };
}

test("老文档仍然可读：没有 ui 节、节点没有 title 都是合法的", () => {
  const document = canvasDocumentSchema.parse(baseDocument());
  assert.equal(document.ui, undefined);
  assert.equal(document.nodes.length, 0);
});

test("节点标题覆盖与界面态都能落盘，并逐字读回", () => {
  const parsed = canvasDocumentSchema.parse(
    baseDocument({
      nodes: [
        {
          artifactUri: "luan-artifact://s/1",
          fit: "contain",
          height: 50,
          id: "n1",
          kind: "image",
          title: "封面 v2",
          width: 100,
          x: 1,
          y: 2,
          zIndex: 0,
        },
      ],
      ui: { copies: { "n1#1": "n1" }, hidden: ["n1#1"] },
    }),
  ) satisfies CanvasDocument;
  const node = parsed.nodes[0];
  assert.equal(node !== undefined && "title" in node ? node.title : undefined, "封面 v2");
  assert.deepEqual(parsed.ui, { copies: { "n1#1": "n1" }, hidden: ["n1#1"] });
});

test("多写一个键（节点或界面态）都被拒，不被静默丢掉", () => {
  assert.equal(
    canvasDocumentSchema.safeParse(baseDocument({ ui: { 额外: 1 } })).success,
    false,
    "界面态多一个键要报错",
  );
  assert.equal(
    canvasDocumentSchema.safeParse(baseDocument({ nodes: [], 额外: true })).success,
    false,
    "文档多一个键要报错",
  );
});

test("分组：组只记成员与折叠，成员少于两个要报错（一个条目不成组）", () => {
  const withGroups = canvasDocumentSchema.parse(
    baseDocument({
      ui: {
        copies: {},
        groups: { g1: { collapsed: true, memberIds: ["a", "b"], name: "对比组" } },
        hidden: [],
      },
    }),
  );
  assert.deepEqual(withGroups.ui?.groups?.["g1"], {
    collapsed: true,
    memberIds: ["a", "b"],
    name: "对比组",
  });

  assert.equal(
    canvasDocumentSchema.safeParse(
      baseDocument({ ui: { copies: {}, groups: { g1: { memberIds: ["a"] } }, hidden: [] } }),
    ).success,
    false,
    "一个成员不成组：让它存进去，画布上就会出现一个框不住的虚框",
  );
});
