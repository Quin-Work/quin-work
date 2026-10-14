import { newId, type BoardRecord } from "../store.js";
import type { BoardEditor, BoardSession } from "./Editor.js";

export function beginDraw(
  editor: BoardEditor,
  event: PointerEvent,
  page: { x: number; y: number },
): void {
  const type = editor.tool;
  const id = newId();
  editor.store.beginBatch();
  const shape = {
    id,
    typeName: "shape",
    type,
    x: page.x,
    y: page.y,
    rot: 0,
    z: editor.store.maxZ() + 1,
    props: {
      pts: [0, 0, event.pressure || 0.5],
      color: editor.styles.color,
      size: editor.styles.size,
      ...(type === "draw" ? { dash: editor.styles.dash } : {}),
      done: false,
      ...(event.pointerType === "pen" ? { isPen: true } : {}),
    },
  } as unknown as BoardRecord;
  editor.store.put(shape);
  editor.session = { type: "drawing", id, last: page };
}

export function extendDraw(
  editor: BoardEditor,
  event: PointerEvent,
  session: Extract<BoardSession, { type: "drawing" }>,
  page: { x: number; y: number },
): void {
  const shape = editor.store.get(session.id);
  if (shape === undefined) {
    editor.session = null;
    return;
  }
  // 太近的点跳过：既省内存，也让轮廓的 streamline 有话可说。
  const minDistance = 1.25 / editor.camera.z;
  if (Math.hypot(page.x - session.last.x, page.y - session.last.y) < minDistance) return;
  (session as { last: { x: number; y: number } }).last = page;
  const props = shape.props as { pts: number[] };
  const pts = props.pts.slice();
  const rect = editor.container.getBoundingClientRect();
  const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  const local = editor.screenToPage(screen.x, screen.y);
  pts.push(local.x - (shape.x as number), local.y - (shape.y as number), event.pressure || 0.5);
  editor.store.update(session.id, { props: { pts } });
}

export function endDraw(editor: BoardEditor, session: Extract<BoardSession, { type: "drawing" }>): void {
  if (editor.store.get(session.id) !== undefined) {
    editor.store.update(session.id, { props: { done: true } });
  }
  editor.store.endBatch();
  editor.session = null;
}

export function beginErase(editor: BoardEditor, page: { x: number; y: number }): void {
  editor.session = { type: "erasing", hits: new Set(), trail: [page.x, page.y], last: page };
  eraseAt(editor, page);
  editor.requestRender();
}

export function extendErase(
  editor: BoardEditor,
  session: Extract<BoardSession, { type: "erasing" }>,
  page: { x: number; y: number },
): void {
  // 沿扫过的线段采样，快速滑动不会从形状中间"隧道"穿过去。
  const steps = Math.max(
    1,
    Math.ceil(Math.hypot(page.x - session.last.x, page.y - session.last.y) / (6 / editor.camera.z)),
  );
  for (let index = 1; index <= steps; index += 1) {
    eraseAt(editor, {
      x: session.last.x + ((page.x - session.last.x) * index) / steps,
      y: session.last.y + ((page.y - session.last.y) * index) / steps,
    });
  }
  session.trail.push(page.x, page.y);
  if (session.trail.length > 40) session.trail.splice(0, session.trail.length - 40);
  (session as { last: { x: number; y: number } }).last = page;
  editor.requestRender();
}

export function eraseAt(editor: BoardEditor, page: { x: number; y: number }): void {
  const hit = editor.hitTest(page.x, page.y);
  if (hit !== null && editor.session?.type === "erasing") editor.session.hits.add(hit.id);
}

export function endErase(editor: BoardEditor, session: Extract<BoardSession, { type: "erasing" }>): void {
  const hits = [...session.hits];
  editor.session = null;
  if (hits.length > 0) editor.store.remove(hits);
  editor.requestRender();
}

// ---- 激光笔（laser）：本地笔迹，按寿命淡出，从不入库 -------------------------
/** 激光笔迹的寿命（毫秒）；与 `Editor.scribbles` 的注释约定一致。 */
export const SCRIBBLE_LIFETIME_MS = 2500;
/** 末段淡出时长：先全亮，最后这一段线性透明到消失。 */
export const SCRIBBLE_FADE_MS = 700;

export function beginScribble(editor: BoardEditor, page: { x: number; y: number }): void {
  const id = newId();
  editor.scribbles.push({ id, points: [{ x: page.x, y: page.y }], at: Date.now() });
  editor.session = { type: "scribbling", id };
  editor.requestRender();
}

export function extendScribble(
  editor: BoardEditor,
  session: Extract<BoardSession, { type: "scribbling" }>,
  page: { x: number; y: number },
): void {
  const scribble = editor.scribbles.find((entry) => entry.id === session.id);
  if (scribble === undefined) {
    editor.session = null;
    return;
  }
  const last = scribble.points.at(-1);
  // 激光笔只求跟手：按屏幕 2px 折算采点密度（与画笔的 streamline/压感无关）。
  const minDistance = 2 / editor.camera.z;
  if (last !== undefined && Math.hypot(page.x - last.x, page.y - last.y) < minDistance) return;
  scribble.points.push({ x: page.x, y: page.y });
  editor.requestRender();
}

export function endScribble(editor: BoardEditor): void {
  // 松手不清笔迹：让它按寿命在渲染循环里自然淡出。
  editor.session = null;
  editor.requestRender();
}

/** 裁掉超过寿命的笔迹；返回是否仍有存活笔迹（渲染循环据此继续重绘淡出动画）。 */
export function pruneExpiredScribbles(editor: BoardEditor, now: number): boolean {
  if (editor.scribbles.length === 0) return false;
  const alive = editor.scribbles.filter((entry) => now - entry.at < SCRIBBLE_LIFETIME_MS);
  if (alive.length !== editor.scribbles.length) editor.scribbles = alive;
  return alive.length > 0;
}

/**
 * 文字 / 便签：点按即建形（空文本），随后由宿主打开就地编辑覆盖层。
 *
 * 一个手势一个撤销批次的纪律在这里同样成立：建形与后续输入共享同一个批次——
 * 批次由宿主在编辑收尾（提交或取消）时关闭；空文本收尾 = 误触，删形并结束批次。
 */
export function beginTextShape(
  editor: BoardEditor,
  tool: "text" | "note",
  page: { x: number; y: number },
): string {
  const id = newId();
  editor.store.put({
    id,
    typeName: "shape",
    type: tool,
    x: page.x,
    y: page.y,
    rot: 0,
    z: editor.store.maxZ() + 1,
    props: {
      text: "",
      font: editor.styles.font,
      size: editor.styles.size,
      ...(tool === "text"
        ? { autosize: false, w: 240, align: "start" }
        : // 便签默认黄（对齐官方 sticky 默认色），不受当前笔色影响。
          { color: "yellow" }),
      ...(tool === "text" ? { color: editor.styles.color } : {}),
    },
  } as unknown as BoardRecord);
  return id;
}

