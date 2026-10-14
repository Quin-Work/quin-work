import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWhiteboardWorkspaceKey,
  createWhiteboardDocument,
  createWhiteboardPngFile,
  createWhiteboardStroke,
  dispatchWhiteboardAddToChat,
  drawWhiteboardDocument,
  isWhiteboardAddToChatEvent,
  WHITEBOARD_ADD_TO_CHAT_EVENT,
  type WhiteboardDocument,
  type WhiteboardPoint,
  type WhiteboardStroke,
} from "../src/lib/whiteboard.js";

/**
 * 白板模块的可观察契约（WhiteboardPane、whiteboardStore 与 composer 附件共用的底座）。
 *
 * 这里钉住四类事实：
 *  1. **身份键**：`workspaceIdentity?.trim() || workspacePath` 是仓库统一的身份键；
 *  2. **文档与命名**：新建文档固定 1280×800 空画布，名称在既有名字里取最小可用序号，
 *     既有名字先 trim 再比对，且不填补已占用的序号空洞；
 *  3. **绘制语义**：缩放按整幅画布生效，底色先铺满再逐笔画，橡皮擦用底色绘制，
 *     草稿笔画叠加在已提交笔画之后，空点集整条跳过，绘制不改写传入的白板；
 *  4. **加入对话事件**：守卫只认真正的 CustomEvent 加合法 payload；派发返回「是否已被消费」。
 *
 * UI 包没有浏览器环境，这里用最小 canvas 替身驱动真实绘制路径：替身只实现模块真正调用的
 * 方法，并把方法调用与样式赋值记进同一条日志——这份日志正是模块对画布「索要」的东西。
 */

type CanvasCall = [name: string, ...args: unknown[]];

interface RecordingContext {
  calls: CanvasCall[];
  context: CanvasRenderingContext2D;
}

interface AddToChatPayload {
  workspacePath: string;
  boardId: string;
  workspaceIdentity?: string;
}

function whiteboardPoint(x: number, y: number): WhiteboardPoint {
  return { x, y };
}

function whiteboardStroke(overrides: Partial<WhiteboardStroke> = {}): WhiteboardStroke {
  return {
    id: "stroke-1",
    tool: "pen",
    color: "#ff0000",
    width: 4,
    points: [whiteboardPoint(1, 2), whiteboardPoint(3, 4)],
    ...overrides,
  };
}

function whiteboardDocument(overrides: Partial<WhiteboardDocument> = {}): WhiteboardDocument {
  return {
    id: "whiteboard-1",
    name: "白板 1",
    width: 1280,
    height: 800,
    strokes: [],
    undoneStrokes: [],
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function whiteboardBoard(
  strokes: WhiteboardStroke[] = [],
): Pick<WhiteboardDocument, "height" | "strokes" | "width"> {
  return { height: 800, strokes, width: 1280 };
}

/** 记录画布的方法调用与样式赋值：样式是属性写入，不记下来就看不到「橡皮擦用底色」。 */
function createRecordingContext(): RecordingContext {
  const calls: CanvasCall[] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  const context: Record<string, unknown> = {
    save: record("save"),
    restore: record("restore"),
    setTransform: record("setTransform"),
    clearRect: record("clearRect"),
    fillRect: record("fillRect"),
    beginPath: record("beginPath"),
    moveTo: record("moveTo"),
    lineTo: record("lineTo"),
    stroke: record("stroke"),
    fill: record("fill"),
    arc: record("arc"),
  };
  for (const property of [
    "fillStyle",
    "strokeStyle",
    "lineWidth",
    "lineCap",
    "lineJoin",
    "globalCompositeOperation",
  ]) {
    let current: unknown;
    Object.defineProperty(context, property, {
      configurable: true,
      enumerable: true,
      get: () => current,
      set: (value: unknown) => {
        current = value;
        calls.push(["style", property, value]);
      },
    });
  }
  return { calls, context: context as unknown as CanvasRenderingContext2D };
}

function drawBoard(
  board: Pick<WhiteboardDocument, "height" | "strokes" | "width">,
  options?: NonNullable<Parameters<typeof drawWhiteboardDocument>[2]>,
): CanvasCall[] {
  const { calls, context } = createRecordingContext();
  drawWhiteboardDocument(context, board, options);
  return calls;
}

function callsNamed(calls: CanvasCall[], name: string): unknown[][] {
  return calls.filter(([call]) => call === name).map(([, ...args]) => args);
}

function styleValues(calls: CanvasCall[], property: string): unknown[] {
  return calls
    .filter(([call, name]) => call === "style" && name === property)
    .map((entry) => entry[2]);
}

function countCalls(calls: CanvasCall[], name: string): number {
  return calls.filter(([call]) => call === name).length;
}

/** 模块通过裸 window 派发事件；用一个真实 EventTarget 顶替，用完还原全局。 */
function withWindowStub(run: (target: EventTarget) => void): void {
  const globalScope = globalThis as unknown as { window?: EventTarget };
  const saved = globalScope.window;
  globalScope.window = new EventTarget();
  try {
    run(globalScope.window);
  } finally {
    if (saved === undefined) {
      delete globalScope.window;
    } else {
      globalScope.window = saved;
    }
  }
}

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x7f, 0x80, 0xff,
]);
const PNG_DATA_URL = "data:image/png;base64,iVBORw0KGgoAf4D/";

/**
 * `createWhiteboardPngFile` 要先 `document.createElement("canvas")` 真实走一遍绘制再取 data URL。
 * 替身只实现模块真正调用的 width / height / getContext / toDataURL，并记录调用参数。
 */
function withCanvasDocument<T>(
  options: { dataUrl?: string; hasContext?: boolean },
  run: (calls: CanvasCall[]) => T,
): T {
  const globalScope = globalThis as unknown as { document?: unknown };
  const saved = globalScope.document;
  const { calls, context } = createRecordingContext();
  const dataUrl = options.dataUrl ?? PNG_DATA_URL;
  const canvas = {
    set width(value: number) {
      calls.push(["canvas.width", value]);
    },
    set height(value: number) {
      calls.push(["canvas.height", value]);
    },
    getContext: (type: string) => {
      calls.push(["canvas.getContext", type]);
      return options.hasContext === false ? null : context;
    },
    toDataURL: (type: string) => {
      calls.push(["canvas.toDataURL", type]);
      return dataUrl;
    },
  };
  globalScope.document = {
    createElement: (tag: string) => {
      calls.push(["document.createElement", tag]);
      return canvas;
    },
  };
  try {
    return run(calls);
  } finally {
    if (saved === undefined) {
      delete globalScope.document;
    } else {
      globalScope.document = saved;
    }
  }
}

function addToChatPayload(overrides: Partial<AddToChatPayload> = {}): AddToChatPayload {
  return { workspacePath: "/workspace", boardId: "board-1", ...overrides };
}

function addToChatEvent(detail: unknown, type = WHITEBOARD_ADD_TO_CHAT_EVENT): CustomEvent {
  return new CustomEvent(type, { detail });
}

const PEN_STROKE = whiteboardStroke({ id: "stroke-pen" });
const DRAFT_STROKE = whiteboardStroke({
  id: "stroke-draft",
  color: "#00ff00",
  points: [whiteboardPoint(9, 9), whiteboardPoint(8, 8)],
});

test("工作区键：identity 去空白后优先，缺失、空串与全空白一律回落到路径", () => {
  assert.equal(buildWhiteboardWorkspaceKey({ workspacePath: "/workspace" }), "/workspace");
  assert.equal(
    buildWhiteboardWorkspaceKey({ workspacePath: "/workspace", workspaceIdentity: "  id-1  " }),
    "id-1",
  );
  assert.equal(
    buildWhiteboardWorkspaceKey({ workspacePath: "/workspace", workspaceIdentity: "id-1" }),
    "id-1",
  );
  assert.equal(
    buildWhiteboardWorkspaceKey({ workspacePath: "/workspace", workspaceIdentity: "" }),
    "/workspace",
  );
  assert.equal(
    buildWhiteboardWorkspaceKey({ workspacePath: "/workspace", workspaceIdentity: "   " }),
    "/workspace",
  );
});

test("新建白板：固定 1280×800 空画布，id 唯一且带 whiteboard 前缀，创建与更新时间同源", () => {
  const board = createWhiteboardDocument({ defaultNamePrefix: "白板", existingNames: [] });

  assert.equal(board.width, 1280);
  assert.equal(board.height, 800);
  assert.deepEqual(board.strokes, []);
  assert.deepEqual(board.undoneStrokes, []);
  assert.equal(board.createdAt, board.updatedAt);
  assert.match(
    board.id,
    /^whiteboard:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
  assert.equal(board.name, "白板 1");

  const other = createWhiteboardDocument({ defaultNamePrefix: "白板", existingNames: [] });
  assert.notEqual(other.id, board.id);
  assert.equal(other.name, board.name);
});

test("命名：前缀 trim 后拼接序号，空白前缀回落 Whiteboard，只让位已占用的连续序号", () => {
  const nameOf = (defaultNamePrefix: string, existingNames: readonly string[]) =>
    createWhiteboardDocument({ defaultNamePrefix, existingNames }).name;

  assert.equal(nameOf("白板", []), "白板 1");
  assert.equal(nameOf("白板", ["白板 1"]), "白板 2");
  assert.equal(nameOf("白板", ["白板 1", "白板 2"]), "白板 3");
  assert.equal(nameOf("白板", ["  白板 1  "]), "白板 2");
  assert.equal(nameOf("白板", ["白板 1", "白板 1"]), "白板 2");
  assert.equal(nameOf("白板", ["  白板 2  "]), "白板 1");
  assert.equal(nameOf("白板", ["Whiteboard 1"]), "白板 1");
  assert.equal(nameOf("", []), "Whiteboard 1");
  assert.equal(nameOf("   ", []), "Whiteboard 1");
  assert.equal(nameOf("  白板  ", []), "白板 1");
});

test("新建笔画：字段原样透传、id 唯一；工具与线宽不做运行时校验", () => {
  const points = [whiteboardPoint(1, 2), whiteboardPoint(3, 4)];
  const stroke = createWhiteboardStroke({ tool: "pen", color: "#111827", width: 4, points });

  assert.match(stroke.id, /^stroke:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.equal(stroke.tool, "pen");
  assert.equal(stroke.color, "#111827");
  assert.equal(stroke.width, 4);
  assert.deepEqual(stroke.points, points);

  const other = createWhiteboardStroke({ tool: "pen", color: "#111827", width: 4, points });
  assert.notEqual(other.id, stroke.id);

  const blank = createWhiteboardStroke({ tool: "eraser", color: "", width: 0, points: [] });
  assert.deepEqual(blank, { id: blank.id, tool: "eraser", color: "", width: 0, points: [] });
});

test("绘制画布：整幅先清屏再铺底色，尺寸取自白板，默认 1 倍与白底，收尾恢复上下文", () => {
  assert.deepEqual(drawBoard(whiteboardBoard()), [
    ["save"],
    ["setTransform", 1, 0, 0, 1, 0, 0],
    ["clearRect", 0, 0, 1280, 800],
    ["style", "fillStyle", "#ffffff"],
    ["fillRect", 0, 0, 1280, 800],
    ["restore"],
  ]);
  assert.deepEqual(drawBoard(whiteboardBoard(), { scale: 2 }), [
    ["save"],
    ["setTransform", 2, 0, 0, 2, 0, 0],
    ["clearRect", 0, 0, 1280, 800],
    ["style", "fillStyle", "#ffffff"],
    ["fillRect", 0, 0, 1280, 800],
    ["restore"],
  ]);
  assert.deepEqual(drawBoard(whiteboardBoard(), { backgroundColor: "#123456" }), [
    ["save"],
    ["setTransform", 1, 0, 0, 1, 0, 0],
    ["clearRect", 0, 0, 1280, 800],
    ["style", "fillStyle", "#123456"],
    ["fillRect", 0, 0, 1280, 800],
    ["restore"],
  ]);

  const smallCalls = drawBoard({ height: 20, strokes: [], width: 10 });
  assert.deepEqual(callsNamed(smallCalls, "clearRect"), [[0, 0, 10, 20]]);
  assert.deepEqual(callsNamed(smallCalls, "fillRect"), [[0, 0, 10, 20]]);
  assert.equal(countCalls(smallCalls, "save"), countCalls(smallCalls, "restore"));
});

test("绘制笔画：多点连成折线，单点画实心圆，空点集整条跳过", () => {
  const penCalls = drawBoard(whiteboardBoard([PEN_STROKE]));

  assert.deepEqual(callsNamed(penCalls, "moveTo"), [[1, 2]]);
  assert.deepEqual(callsNamed(penCalls, "lineTo"), [[3, 4]]);
  assert.deepEqual(callsNamed(penCalls, "arc"), []);
  assert.equal(countCalls(penCalls, "stroke"), 1);
  assert.equal(countCalls(penCalls, "fill"), 0);

  const dot = whiteboardStroke({ id: "stroke-dot", width: 4, points: [whiteboardPoint(7, 8)] });
  const dotCalls = drawBoard(whiteboardBoard([dot]));

  assert.deepEqual(callsNamed(dotCalls, "arc"), [[7, 8, 2, 0, Math.PI * 2]]);
  assert.equal(countCalls(dotCalls, "fill"), 1);
  assert.equal(countCalls(dotCalls, "stroke"), 0);
  assert.deepEqual(callsNamed(dotCalls, "moveTo"), []);

  const empty = whiteboardStroke({ id: "stroke-empty", points: [] });
  assert.deepEqual(drawBoard(whiteboardBoard([empty])), drawBoard(whiteboardBoard()));
  assert.deepEqual(
    drawBoard(whiteboardBoard([empty, PEN_STROKE])),
    drawBoard(whiteboardBoard([PEN_STROKE])),
  );
  // 空点集连一次 save 都不该产生，否则上下文栈会随着空笔画越攒越深。
  assert.equal(countCalls(drawBoard(whiteboardBoard([empty, empty])), "save"), 1);
});

test("绘制笔画样式：钢笔用自身颜色与圆角笔头，橡皮擦改用底色完整覆盖", () => {
  const penCalls = drawBoard(whiteboardBoard([PEN_STROKE]));

  assert.deepEqual(styleValues(penCalls, "strokeStyle"), ["#ff0000"]);
  assert.deepEqual(styleValues(penCalls, "fillStyle"), ["#ffffff", "#ff0000"]);
  assert.deepEqual(styleValues(penCalls, "lineWidth"), [4]);
  assert.deepEqual(styleValues(penCalls, "lineCap"), ["round"]);
  assert.deepEqual(styleValues(penCalls, "lineJoin"), ["round"]);
  assert.deepEqual(styleValues(penCalls, "globalCompositeOperation"), ["source-over"]);

  const eraser = whiteboardStroke({
    id: "stroke-eraser",
    tool: "eraser",
    color: "#ff0000",
    width: 9,
  });
  const eraserCalls = drawBoard(whiteboardBoard([eraser]));

  assert.deepEqual(styleValues(eraserCalls, "strokeStyle"), ["#ffffff"]);
  assert.deepEqual(styleValues(eraserCalls, "lineWidth"), [9]);
  assert.equal(styleValues(eraserCalls, "strokeStyle").includes("#ff0000"), false);
  assert.equal(styleValues(eraserCalls, "fillStyle").includes("#ff0000"), false);

  const customCalls = drawBoard(whiteboardBoard([eraser]), { backgroundColor: "#123456" });
  assert.deepEqual(styleValues(customCalls, "strokeStyle"), ["#123456"]);
  assert.equal(styleValues(customCalls, "strokeStyle").includes("#ff0000"), false);
});

test("绘制顺序：草稿笔画叠加在已提交笔画之后，撤销栈里的笔画不参与绘制，输入不被改写", () => {
  const board = whiteboardDocument({ strokes: [PEN_STROKE] });
  const calls = drawBoard(board, { draftStroke: DRAFT_STROKE });

  assert.deepEqual(callsNamed(calls, "moveTo"), [
    [1, 2],
    [9, 9],
  ]);
  assert.deepEqual(styleValues(calls, "strokeStyle"), ["#ff0000", "#00ff00"]);
  assert.deepEqual(drawBoard(board, { draftStroke: null }), drawBoard(board));

  const undoneDoc = whiteboardDocument({ strokes: [], undoneStrokes: [PEN_STROKE] });
  assert.deepEqual(drawBoard(undoneDoc), drawBoard(whiteboardBoard()));
  assert.equal(undoneDoc.strokes.length, 0);
  assert.deepEqual(undoneDoc.undoneStrokes, [PEN_STROKE]);

  assert.equal(board.strokes.length, 1);
  assert.equal(board.strokes[0], PEN_STROKE);
});

test("加入对话事件守卫：同名 CustomEvent 携带合法 payload 才算，额外字段不影响判定", () => {
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent(addToChatPayload())), true);
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent(addToChatPayload({ workspaceIdentity: "id-1" }))),
    true,
  );
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent(addToChatPayload({ workspaceIdentity: "" }))),
    true,
  );
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent({ ...addToChatPayload(), extra: 1 })),
    true,
  );
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent({ ...addToChatPayload(), workspacePath: " " })),
    true,
  );
});

test("加入对话事件守卫：非 CustomEvent、事件名不同或必填项缺失、为空、类型不符都被拒绝", () => {
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent(addToChatPayload())), true);

  assert.equal(isWhiteboardAddToChatEvent(new Event(WHITEBOARD_ADD_TO_CHAT_EVENT)), false);
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent(addToChatPayload(), "other:event")),
    false,
  );
  assert.equal(isWhiteboardAddToChatEvent(addToChatPayload() as unknown as Event), false);
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent(null)), false);
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent("board-1")), false);
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent([])), false);
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent({})), false);
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent({ workspacePath: "/workspace", boardId: "" })),
    false,
  );
  assert.equal(
    isWhiteboardAddToChatEvent(addToChatEvent({ workspacePath: "", boardId: "board-1" })),
    false,
  );
  assert.equal(isWhiteboardAddToChatEvent(addToChatEvent({ workspacePath: "/workspace" })), false);
  assert.equal(
    isWhiteboardAddToChatEvent(
      addToChatEvent({ workspacePath: "/workspace", boardId: "board-1", workspaceIdentity: 7 }),
    ),
    false,
  );
});

test("派发加入对话事件：无 window 返回 false；有 window 时派发可取消事件并原样携带 payload", () => {
  assert.equal(typeof window, "undefined");
  const payload = addToChatPayload({ workspaceIdentity: "id-1" });
  assert.equal(dispatchWhiteboardAddToChat(payload), false);

  withWindowStub((target) => {
    const received: Event[] = [];
    target.addEventListener(WHITEBOARD_ADD_TO_CHAT_EVENT, (event) => {
      received.push(event);
    });

    assert.equal(dispatchWhiteboardAddToChat(payload), false);
    assert.equal(received.length, 1);
    const dispatched = received[0];
    assert.equal(dispatched?.type, WHITEBOARD_ADD_TO_CHAT_EVENT);
    assert.equal(dispatched?.cancelable, true);
    assert.equal(isWhiteboardAddToChatEvent(dispatched as Event), true);
    assert.equal((dispatched as CustomEvent<unknown>).detail, payload);

    target.addEventListener(WHITEBOARD_ADD_TO_CHAT_EVENT, (event) => {
      event.preventDefault();
    });
    assert.equal(dispatchWhiteboardAddToChat(payload), true);
    assert.equal(received.length, 2);
  });

  assert.equal(dispatchWhiteboardAddToChat(payload), false);
});

test("导出 PNG：按白板尺寸建 canvas、以 image/png 取 data URL，字节完整还原并补 .png 后缀", async () => {
  const board = whiteboardDocument({ name: "白板 1" });

  const file = withCanvasDocument({}, (calls) => {
    const created = createWhiteboardPngFile(board);

    assert.deepEqual(callsNamed(calls, "document.createElement"), [["canvas"]]);
    assert.deepEqual(callsNamed(calls, "canvas.width"), [[1280]]);
    assert.deepEqual(callsNamed(calls, "canvas.height"), [[800]]);
    assert.deepEqual(callsNamed(calls, "canvas.getContext"), [["2d"]]);
    assert.deepEqual(callsNamed(calls, "canvas.toDataURL"), [["image/png"]]);
    assert.deepEqual(callsNamed(calls, "fillRect"), [[0, 0, 1280, 800]]);
    assert.equal(created.name, "白板 1.png");
    assert.equal(created.type, "image/png");
    assert.equal(created.size, PNG_BYTES.length);
    return created;
  });

  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), PNG_BYTES);
});

test("导出 PNG 文件名：非法字符并成连字符、控制字符删除，首尾点去掉，净化后为空回落 whiteboard", () => {
  const nameOf = (name: string) =>
    withCanvasDocument({}, () => createWhiteboardPngFile(whiteboardDocument({ name })).name);

  assert.equal(nameOf("白板 1"), "白板 1.png");
  assert.equal(nameOf('a<b>c:d"e/f\\g|h?i*j'), "a-b-c-d-e-f-g-h-i-j.png");
  assert.equal(nameOf("a<<<b"), "a-b.png");
  assert.equal(nameOf("a\u0001b"), "ab.png");
  assert.equal(nameOf("a\u001fb"), "ab.png");
  assert.equal(nameOf("a\u007fb"), "a\u007fb.png");
  assert.equal(nameOf("  spaced  "), "spaced.png");
  assert.equal(nameOf("..a..b.."), "a..b.png");
  assert.equal(nameOf(".hidden."), "hidden.png");
  assert.equal(nameOf("..."), "whiteboard.png");
  assert.equal(nameOf(""), "whiteboard.png");
  assert.equal(nameOf("   "), "whiteboard.png");
});

test("导出 PNG：拿不到 2d 上下文或 data URL 不含逗号时抛错，而不是产出空文件", () => {
  withCanvasDocument({}, () => {
    assert.equal(createWhiteboardPngFile(whiteboardDocument()).type, "image/png");
  });

  withCanvasDocument({ hasContext: false }, () => {
    assert.throws(() => createWhiteboardPngFile(whiteboardDocument()), {
      message: "Canvas context is unavailable.",
    });
  });

  withCanvasDocument({ dataUrl: "not-a-data-url" }, () => {
    assert.throws(() => createWhiteboardPngFile(whiteboardDocument()), {
      message: "Whiteboard image data is invalid.",
    });
  });
});
