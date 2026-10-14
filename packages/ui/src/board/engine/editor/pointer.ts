import { ZOOM_MAX, ZOOM_MIN } from "./camera.js";
import { clamp } from "../geometry.js";
import { shapesSortedForRender } from "./selection.js";
import type { BoardShapeRecord } from "../shapes/types.js";

import {
  beginDraw,
  extendDraw,
  endDraw,
  beginErase,
  extendErase,
  endErase,
  beginScribble,
  extendScribble,
  endScribble,
  beginTextShape,
} from "./sessionInk.js";
import {
  beginPathShape,
  dragLineish,
  endPathShape,
  beginGeo,
  dragGeo,
  endGeo,
} from "./sessionShapes.js";
import type { BoardEditor } from "./Editor.js";
import { CURSOR_BY_TOOL } from "./tools.js";
import {
  beginSelect,
  beginPressDrag,
  dragTranslate,
} from "./sessionSelect.js";

/**
 * 指针手势（会话状态机）。出处：移植/重构自 Quickdraw v0.2.0 `editor.js` 的
 * _bind / _pointerDown / _pointerMove / _pointerUp 与各会话实现段。
 *
 * 会话 = 一次指针手势的状态机：panning / pinch / drawing / erasing / lineish /
 * geo-create / marquee / pressing / translating。每个手势一个撤销批次。
 *
 * 三条上游规则（照抄，都有真实的手感依据）：
 * - **第二根手指落下的瞬间，刚起笔的一笔回滚**——那是缩放的开始，不是墨迹；
 * - **offset 只在处理成功后推进**（这里是"只在手势完成后才结束批次"），失败宁可重试也不丢消息；
 * - **快捷键/拖动都不会让 space 平移卡住**：失焦时 spaceHeld 复位。
 */

export function attachPointerHandlers(editor: BoardEditor): void {
  const container = editor.container;
  const onDown = (event: PointerEvent): void => pointerDown(editor, event);
  const onMove = (event: PointerEvent): void => pointerMove(editor, event);
  const onUp = (event: PointerEvent): void => pointerUp(editor, event);
  const onWheel = (event: WheelEvent): void => wheelZoom(editor, event);
  container.addEventListener("pointerdown", onDown);
  container.addEventListener("pointermove", onMove);
  container.addEventListener("pointerup", onUp);
  container.addEventListener("pointercancel", onUp);
  container.addEventListener("wheel", onWheel, { passive: false });
  // 双击文字/便签 = 重新进入就地编辑（与官方一致）。
  container.addEventListener("dblclick", (event: MouseEvent) => {
    if (editor.readonlyOption) return;
    const rect = editor.container.getBoundingClientRect();
    const page = editor.screenToPage(event.clientX - rect.left, event.clientY - rect.top);
    const hit = editor.hitTest(page.x, page.y);
    if (hit === null) return;
    const shape = editor.store.get(hit.id);
    if (shape !== undefined && (shape.type === "text" || shape.type === "note")) {
      editor.requestTextEdit(hit.id);
    }
  });
  container.addEventListener(
    "blur",
    () => {
      // 失焦时宿主可能收回空格键——不能留下一个卡住的 space 平移。
      editor.spaceHeld = false;
    },
    { once: false },
  );
}

function eventPoint(editor: BoardEditor, event: PointerEvent): { x: number; y: number } {
  const rect = editor.container.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function pointerDown(editor: BoardEditor, event: PointerEvent): void {
  if (editor.readonlyOption || event.button === 2) return;
  editor.container.focus({ preventScroll: true });
  const screen = eventPoint(editor, event);
  editor.pointers.set(event.pointerId, screen);
  editor.pointerTypes.set(event.pointerId, event.pointerType);
  const page = editor.screenToPage(screen.x, screen.y);

  // 第二根手指 → 捏合；刚起笔的一笔回滚。
  if (editor.pointers.size === 2) {
    abortSessionForPinch(editor);
    const points = [...editor.pointers.values()];
    const [a, b] = points as [{ x: number; y: number }, { x: number; y: number }];
    editor.session = {
      type: "pinch",
      dist: Math.hypot(a.x - b.x, a.y - b.y),
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      cam: { ...editor.camera },
    };
    return;
  }
  if (editor.pointers.size > 2 || editor.session?.type === "pinch") return;

  if (event.button === 1 || editor.spaceHeld || editor.tool === "hand") {
    editor.session = { type: "panning", last: screen };
    return;
  }

  switch (editor.tool) {
    case "draw":
    case "highlight":
      beginDraw(editor, event, page);
      return;
    case "laser":
      // 激光笔迹只存在于本地（editor.scribbles），不进 store、不进撤销批次。
      beginScribble(editor, page);
      return;
    case "text":
    case "note": {
      // 点按即建形；编辑覆盖层由宿主经 text-edit 事件打开（引擎不持有 textarea）。
      const id = beginTextShape(editor, editor.tool as "text" | "note", page);
      editor.requestTextEdit(id);
      return;
    }
    case "eraser":
      beginErase(editor, page);
      return;
    case "arrow":
    case "line":
      beginPathShape(editor, editor.tool, page);
      return;
    case "geo":
      beginGeo(editor, page);
      return;
    case "select":
      beginSelect(editor, event, screen, page);
      return;
    default:
      return;
  }
}

export function pointerMove(editor: BoardEditor, event: PointerEvent): void {
  if (editor.readonlyOption) return;
  if (editor.pointers.has(event.pointerId)) {
    editor.pointers.set(event.pointerId, eventPoint(editor, event));
  }
  const session = editor.session;
  if (session === null) return;
  const screen = eventPoint(editor, event);
  const page = editor.screenToPage(screen.x, screen.y);

  switch (session.type) {
    case "pinch": {
      const points = [...editor.pointers.values()];
      if (points.length < 2) return;
      const [a, b] = points as [{ x: number; y: number }, { x: number; y: number }];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const z = clamp(session.cam.z * (dist / session.dist), ZOOM_MIN, ZOOM_MAX);
      const pinned = {
        x: session.center.x / session.cam.z - session.cam.x,
        y: session.center.y / session.cam.z - session.cam.y,
      };
      editor.setCamera({ z, x: center.x / z - pinned.x, y: center.y / z - pinned.y });
      return;
    }
    case "panning":
      editor.container.style.cursor = "grabbing";
      editor.pan(screen.x - session.last.x, screen.y - session.last.y);
      (session as { last: { x: number; y: number } }).last = screen;
      return;
    case "drawing":
      extendDraw(editor, event, session, page);
      return;
    case "scribbling":
      extendScribble(editor, session, page);
      return;
    case "erasing":
      extendErase(editor, session, page);
      return;
    case "lineish":
      dragLineish(editor, session, page);
      return;
    case "geo-create":
      dragGeo(editor, session, page);
      return;
    case "marquee": {
      (session as { rect: BoardBoundsLike | null }).rect = {
        x: Math.min(session.origin.x, page.x),
        y: Math.min(session.origin.y, page.y),
        w: Math.abs(page.x - session.origin.x),
        h: Math.abs(page.y - session.origin.y),
      };
      const rect = session.rect;
      if (rect === null) return;
      const hits = shapesSortedForRender(editor.store)
        .filter((shape) => marqueeSelect(shape, rect))
        .map((shape) => shape.id);
      editor.setSelection(session.additive ? [...new Set([...session.base, ...hits])] : hits);
      return;
    }
    case "translating":
      dragTranslate(editor, session, page);
      return;
    case "pressing": {
      if (Math.hypot(screen.x - session.start.x, screen.y - session.start.y) > 4) {
        // 按住后拖动 = 开始搬动（alt = 拖出副本）。单独成方法避免收窄问题（见下）。
        editor.session = null;
        beginPressDrag(editor, session.page, event.altKey, page);
      }
      return;
    }
  }
}

export function pointerUp(editor: BoardEditor, event: PointerEvent): void {
  editor.pointers.delete(event.pointerId);
  editor.pointerTypes.delete(event.pointerId);
  const session = editor.session;
  if (session === null) return;
  if (session.type === "pinch") {
    if (editor.pointers.size < 2) editor.session = null;
    return;
  }
  switch (session.type) {
    case "panning":
      editor.container.style.cursor = CURSOR_BY_TOOL[editor.tool] ?? "default";
      editor.session = null;
      return;
    case "drawing":
      endDraw(editor, session);
      return;
    case "scribbling":
      endScribble(editor);
      return;
    case "erasing":
      endErase(editor, session);
      return;
    case "lineish":
      endPathShape(editor, session);
      return;
    case "geo-create":
      endGeo(editor, session);
      return;
    case "marquee":
      editor.session = null;
      editor.requestRender();
      return;
    case "translating":
      editor.store.endBatch();
      // 辅助线只在拖动过程中存在：松手还留着会让人以为那两条线是内容。
      editor.guides = {};
      editor.requestRender();
      editor.session = null;
      return;
    case "pressing": {
      if (session.hit !== null) {
        editor.setSelection(
          session.additive
            ? session.added
              ? [...editor.selection]
              : editor.toggled(session.hit.id)
            : [session.hit.id],
        );
      } else if (!session.additive) {
        editor.setSelection([]);
      }
      editor.session = null;
      return;
    }
  }
}

export function wheelZoom(editor: BoardEditor, event: WheelEvent): void {
  event.preventDefault();
  const screen = eventPoint(editor, event as unknown as PointerEvent);
  const mult = event.deltaY < 0 ? 1.08 : 1 / 1.08;
  editor.zoomAt(screen.x, screen.y, mult);
}

// ---- 各工具的会话实现 -------------------------------------------------------

function abortSessionForPinch(editor: BoardEditor): void {
  const session = editor.session;
  if (session === null) return;
  if (session.type === "drawing" || session.type === "lineish" || session.type === "geo-create") {
    editor.store.remove([session.id]);
    editor.store.endBatch();
  } else if (session.type === "translating" || session.type === "erasing") {
    editor.store.endBatch();
  } else if (session.type === "scribbling") {
    // 第二根手指落下 = 缩放开始，不是新笔迹：本地笔迹直接丢弃即可。
    editor.scribbles = editor.scribbles.filter((entry) => entry.id !== session.id);
  }
  editor.guides = {};
  editor.session = null;
}

/** 框选/搬动共用的线条命中（marquee 用）：包围盒相交即选中。 */
function marqueeSelect(shape: BoardShapeRecord, rect: { x: number; y: number; w: number; h: number }): boolean {
  const page = {
    x: shape.x as number,
    y: shape.y as number,
    w: ((shape.props as { w?: number }).w ?? 0) as number,
    h: ((shape.props as { h?: number }).h ?? 0) as number,
  };
  return (
    page.x < rect.x + rect.w &&
    page.x + page.w > rect.x &&
    page.y < rect.y + rect.h &&
    page.y + page.h > rect.y
  );
}

interface BoardBoundsLike {
  x: number;
  y: number;
  w: number;
  h: number;
}
