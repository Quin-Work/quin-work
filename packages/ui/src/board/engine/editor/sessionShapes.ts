import { newId, type BoardRecord } from "../store.js";
import type { BoardEditor, BoardSession } from "./Editor.js";

export function beginPathShape(
  editor: BoardEditor,
  type: "arrow" | "line",
  page: { x: number; y: number },
): void {
  const id = newId();
  editor.store.beginBatch();
  editor.store.put({
    id,
    typeName: "shape",
    type,
    x: page.x,
    y: page.y,
    rot: 0,
    z: editor.store.maxZ() + 1,
    props: {
      dx: 0,
      dy: 0,
      size: editor.styles.size,
      color: editor.styles.color,
      dash: editor.styles.dash,
    },
  } as unknown as BoardRecord);
  editor.session = { type: "lineish", id, start: page };
}

export function dragLineish(
  editor: BoardEditor,
  session: Extract<BoardSession, { type: "lineish" }>,
  page: { x: number; y: number },
): void {
  editor.store.update(session.id, {
    props: { dx: page.x - session.start.x, dy: page.y - session.start.y },
  });
}

export function endPathShape(
  editor: BoardEditor,
  session: Extract<BoardSession, { type: "lineish" }>,
): void {
  const shape = editor.store.get(session.id);
  const props = (shape?.props ?? {}) as { dx?: number; dy?: number };
  // 一条没画出长度的线 = 误触，删掉。
  if (Math.hypot(props.dx ?? 0, props.dy ?? 0) < 2) editor.store.remove([session.id]);
  editor.store.endBatch();
  editor.session = null;
}

export function beginGeo(editor: BoardEditor, page: { x: number; y: number }): void {
  const id = newId();
  editor.store.beginBatch();
  editor.store.put({
    id,
    typeName: "shape",
    type: "geo",
    x: page.x,
    y: page.y,
    rot: 0,
    z: editor.store.maxZ() + 1,
    props: {
      geo: editor.geoKind,
      w: 1,
      h: 1,
      color: editor.styles.color,
      size: editor.styles.size,
      dash: editor.styles.dash,
      fill: editor.styles.fill,
    },
  } as unknown as BoardRecord);
  editor.session = { type: "geo-create", id, start: page };
}

export function dragGeo(
  editor: BoardEditor,
  session: Extract<BoardSession, { type: "geo-create" }>,
  page: { x: number; y: number },
): void {
  editor.store.transact(() => {
    editor.store.update(session.id, {
      x: Math.min(session.start.x, page.x),
      y: Math.min(session.start.y, page.y),
      props: {
        w: Math.max(1, Math.abs(page.x - session.start.x)),
        h: Math.max(1, Math.abs(page.y - session.start.y)),
      },
    });
  });
}

export function endGeo(editor: BoardEditor, session: Extract<BoardSession, { type: "geo-create" }>): void {
  const shape = editor.store.get(session.id);
  const props = (shape?.props ?? {}) as { w?: number; h?: number };
  if ((props.w ?? 0) < 3 || (props.h ?? 0) < 3) editor.store.remove([session.id]);
  editor.store.endBatch();
  editor.session = null;
}

