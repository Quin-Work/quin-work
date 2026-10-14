import assert from "node:assert/strict";
import test from "node:test";
import { boardListNodes } from "../src/board/boardListNodes.js";
import {
  UNKNOWN_KIND_LABEL_ID,
  buildBoardNodeListMarkdown,
  shapeKindLabelId,
} from "../src/board/boardNodeList.js";
import { setBoardTextMeasurer } from "../src/board/engine/shapes/textLayout.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 节点清单（FR-20.26）的用例：Markdown 骨架、阅读顺序、选中过滤，
 * 以及"记录 → 清单条目"的归一（产物从条目取句柄，形状从自身取字）。
 */

const label = (id: string): string => `<${id}>`;

// 文字/便签的包围盒要靠文本度量：node 环境里没有 canvas，注入一个确定性的假度量器
// （与 boardShapes.test.ts 同款做法）。
setBoardTextMeasurer({
  font: "10px sans-serif",
  measureText: (text: string) => ({ width: text.length * 8 }),
});

test("Markdown 骨架与旧画布一致：标题 / 时间 · 条数 / 条目", () => {
  const markdown = buildBoardNodeListMarkdown({
    canvasName: "我的画布",
    exportedAt: "2026-09-23T00:00:00.000Z",
    nodes: [
      {
        bounds: { h: 10, w: 10, x: 0, y: 0 },
        handle: "/tmp/a.png",
        id: "artifact:a",
        kindLabel: "图片",
        sizeBytes: 2048,
        title: "截图",
      },
    ],
  });
  assert.equal(
    markdown,
    [
      "# 我的画布",
      "",
      "2026-09-23T00:00:00.000Z · 1",
      "",
      "- 截图 (图片)",
      "  - /tmp/a.png",
      "  - 2048 bytes",
      "",
    ].join("\n"),
  );
});

test("顺序 = 阅读顺序（上→下、左→右），不是传入顺序", () => {
  const markdown = buildBoardNodeListMarkdown({
    exportedAt: "t",
    nodes: [
      { bounds: { h: 10, w: 10, x: 500, y: 0 }, id: "b", kindLabel: "", title: "右上" },
      { bounds: { h: 10, w: 10, x: 0, y: 0 }, id: "a", kindLabel: "", title: "左上" },
      { bounds: { h: 10, w: 10, x: 0, y: 300 }, id: "c", kindLabel: "", title: "下面" },
    ],
  });
  const order = markdown
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2));
  assert.deepEqual(order, ["左上", "右上", "下面"]);
});

test("选中导出：只写选中的那些", () => {
  const markdown = buildBoardNodeListMarkdown({
    exportedAt: "t",
    nodes: [
      { bounds: { h: 1, w: 1, x: 0, y: 0 }, id: "a", kindLabel: "", title: "A" },
      { bounds: { h: 1, w: 1, x: 0, y: 1 }, id: "b", kindLabel: "", title: "B" },
    ],
    onlyIds: ["b"],
  });
  assert.equal(markdown.includes("A"), false);
  assert.equal(markdown.includes("B"), true);
});

test("形状类型 → 文案 key：认识的走工具条同款说法，认不出的给其他", () => {
  assert.equal(shapeKindLabelId("draw"), "canvas.board.tool.draw");
  assert.equal(shapeKindLabelId("note"), "canvas.board.tool.note");
  assert.equal(shapeKindLabelId("image"), "canvas.toolArtifact.image");
  assert.equal(shapeKindLabelId("mystery"), UNKNOWN_KIND_LABEL_ID);
});

test("产物条目：标题取记录、句柄与种类取它对应的条目", () => {
  const store = new BoardStore();
  store.put({
    id: "artifact:a",
    typeName: "artifact",
    h: 100,
    sourceId: "a",
    title: "会议纪要",
    w: 200,
    x: 0,
    y: 0,
    z: 1,
  });
  const nodes = boardListNodes({
    items: [
      {
        height: 100,
        id: "a",
        render: () => null,
        source: { kindLabel: "Markdown", path: "/tmp/notes.md", sizeBytes: 512 },
        title: "会议纪要",
        width: 200,
      },
    ],
    label,
    store,
  });
  assert.deepEqual(nodes, [
    {
      bounds: { h: 100, w: 200, x: 0, y: 0 },
      handle: "/tmp/notes.md",
      id: "artifact:a",
      kindLabel: "Markdown",
      sizeBytes: 512,
      title: "会议纪要",
    },
  ]);
});

test("形状条目：单行字进标题，多行只把余下的写进备注", () => {
  const store = new BoardStore();
  store.put({
    id: "shape:n",
    typeName: "shape",
    props: { text: "买菜\n牛奶\n鸡蛋" },
    rot: 0,
    type: "note",
    x: 10,
    y: 20,
    z: 1,
  });
  store.put({
    id: "shape:g",
    typeName: "shape",
    props: { h: 40, label: "", w: 40 },
    rot: 0,
    type: "geo",
    x: 0,
    y: 0,
    z: 2,
  });
  const nodes = boardListNodes({ items: [], label, store });
  assert.deepEqual(
    nodes.find((node) => node.id === "shape:g"),
    {
      bounds: { h: 40, w: 40, x: 0, y: 0 },
      id: "shape:g",
      kindLabel: "<canvas.board.tool.geo>",
      title: "<canvas.board.tool.geo>",
    },
  );
  // 便签的包围盒依赖文本度量（上面注入的假度量器），所以只钉"标题取第一行、余下进备注"。
  const note = nodes.find((node) => node.id === "shape:n");
  assert.equal(note?.kindLabel, "<canvas.board.tool.note>");
  assert.equal(note?.title, "买菜");
  assert.equal(note?.note, "买菜\n牛奶\n鸡蛋");
});
