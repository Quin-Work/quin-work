import {
  DEFAULT_STYLES,
  contentBoundsOf,
  fitCameraForContent,
  pannedCamera,
  screenToPage,
  zoomedCameraAt,
  type BoardCamera,
  type BoardStyles,
  type BoardViewSize,
} from "./camera.js";
import type { BoardGridId } from "../palette.js";
import { themeOf, GEO_IDS, type BoardTheme } from "../palette.js";
import { BoardStore } from "../store.js";
import type { BoardBounds } from "../geometry.js";
import {
  CURSOR_BY_TOOL,
  isToolId,
  selectionAfterToolChange,
  applyStyleToSelection,
  mergedStylesOf,
  type BoardStyleKey,
  type BoardToolId,
} from "./tools.js";
import type { BoardShapeRecord } from "../shapes/types.js";
import { attachPointerHandlers } from "./pointer.js";
import { attachKeyboardHandlers } from "./keyboard.js";
import { renderEditorScene } from "./sceneRender.js";
import {
  bringSelectionToFront,
  deleteSelectionRecords,
  duplicateSelectionRecords,
  hitTestAt,
  sendSelectionToBack,
} from "./selection.js";
import { isVisible } from "./visibility.js";
import { expandSelectionToGroups } from "./groups.js";
import { pruneExpiredScribbles } from "./sessionInk.js";

/**
 * 画板编辑器（需求：按源码复刻 Quickdraw 为 Luan 自己的引擎）。
 *
 * 出处：移植/重构自 Quickdraw v0.2.0 `editor.js`。与上游的差异（都是**有意**的，见 SPEC）：
 * - 相机/样式/选择/渲染顺序的**规则**抽成了纯函数（`editor/camera.ts`、`editor/tools.ts`、
 *   `editor/selection.ts`、`editor/grid.ts`），本类只做状态与 DOM/rAF 编排；
 * - 工具条不移植（上游 buildUI 的 DOM dock）：Luan 用自己的 React 工具条（SPEC 第五节）；
 * - 文字用 textarea 编辑、图片粘贴、远端涂鸦、录制画布：**延后**（SPEC 账本）。
 *
 * 会话（session）= 一次指针手势的状态机：panning/pinch/drawing/erasing/lineish/
 * geo-create/marquee/pressing/translating。每次手势一个撤销批次（store.beginBatch）。
 */

export interface EditorOptions {
  readonly container: HTMLElement;
  readonly store?: BoardStore | undefined;
  readonly theme?: "light" | "dark" | undefined;
  readonly grid?: BoardGridId | undefined;
  readonly readonly?: boolean | undefined;
  readonly camera?: BoardCamera | undefined;
  /** 拖动吸附与辅助线（FR-20.20）：缺省开着——它是"手感"里最值钱的一条，关掉是显式选择。 */
  readonly snap?: boolean | undefined;
  readonly styles?: Partial<BoardStyles> | undefined;
  readonly geoKind?: (typeof GEO_IDS)[number] | undefined;
  /**
   * 产物覆盖层的回调：渲染循环把"每个 artifact 记录应显示在哪"交给宿主。
   * Luan 的产物卡片是 React 组件，无法画进 canvas 2D —— 它们按相机变换绝对定位在板上方。
   */
  readonly onArtifactLayout?:
    | ((items: readonly { id: string; x: number; y: number; z: number }[]) => void)
    | undefined;
}

export type BoardSession =
  | { readonly type: "panning"; readonly last: { x: number; y: number } }
  | {
      readonly type: "pinch";
      readonly dist: number;
      readonly center: { x: number; y: number };
      readonly cam: BoardCamera;
    }
  | { readonly type: "drawing"; readonly id: string; readonly last: { x: number; y: number } }
  | { readonly type: "scribbling"; readonly id: string }
  | {
      readonly type: "erasing";
      readonly hits: Set<string>;
      readonly trail: number[];
      readonly last: { x: number; y: number };
    }
  | { readonly type: "lineish"; readonly id: string; readonly start: { x: number; y: number } }
  | { readonly type: "geo-create"; readonly id: string; readonly start: { x: number; y: number } }
  | {
      readonly type: "marquee";
      readonly origin: { x: number; y: number };
      readonly base: readonly string[];
      readonly additive: boolean;
      rect: BoardBounds | null;
    }
  | {
      readonly type: "pressing";
      readonly page: { x: number; y: number };
      readonly start: { x: number; y: number };
      readonly hit: BoardShapeRecord | null;
      readonly additive: boolean;
      readonly added: boolean;
    }
  | {
      readonly type: "translating";
      readonly ids: readonly string[];
      readonly originals: Map<string, { x: number; y: number }>;
      readonly start: { x: number; y: number };
      readonly last: { x: number; y: number };
      readonly alt: boolean;
      readonly copies: readonly string[];
      /** 移动内容的并集包围盒（未加位移）：吸附要看"移动中的整体"，而不是单个形状。 */
      readonly movingBounds: BoardBounds | null;
      /** 吸附候选（除自己以外的全部记录包围盒）：拖动开始时算一次，拖动中不再变。 */
      readonly others: readonly BoardBounds[];
    };

export interface BoardEditorEvents {
  change: [];
  camera: [];
  tool: [];
  theme: [];
  grid: [];
  selection: [];
  history: [];
  styles: [];
  /** 文字/便签建形或双击命中：宿主据此打开就地编辑覆盖层。 */
  "text-edit": [shapeId: string];
}

export class BoardEditor {
  readonly container: HTMLElement;
  readonly store: BoardStore;
  readonly canvas: HTMLCanvasElement;
  readonly overlay: HTMLCanvasElement;
  theme: BoardTheme;
  grid: BoardGridId;
  readonlyOption: boolean;
  camera: BoardCamera;
  styles: BoardStyles;
  geoKind: (typeof GEO_IDS)[number];
  tool: BoardToolId = "draw";
  selection = new Set<string>();
  session: BoardSession | null = null;
  spaceHeld = false;
  /** 拖动吸附开关（FR-20.20）。 */
  snap: boolean;
  /** 当前要画的辅助线（页面坐标；拖动结束时清空）。 */
  guides: { x?: number | undefined; y?: number | undefined } = {};
  /** 激光笔笔迹（本地）；2.5 秒后淡出，从不入库。 */
  scribbles: { id: string; points: { x: number; y: number }[]; at: number }[] = [];

  private readonly events = new Map<string, Set<(...args: unknown[]) => void>>();
  private raf = 0;
  readonly pointers = new Map<number, { x: number; y: number }>();
  readonly pointerTypes = new Map<number, string>();
  private destroyed = false;
  private resizeObserver: ResizeObserver | null = null;
  readonly onArtifactLayout: EditorOptions["onArtifactLayout"];
  private readonly unsubs: (() => void)[] = [];
  readonly bound: { remove: () => void }[] = [];

  constructor(options: EditorOptions) {
    this.container = options.container;
    this.store = options.store ?? new BoardStore();
    this.theme = themeOf(options.theme ?? "light");
    this.grid = options.grid ?? "lines";
    this.readonlyOption = options.readonly === true;
    this.camera = options.camera ?? { x: 0, y: 0, z: 1 };
    this.styles = { ...DEFAULT_STYLES, ...options.styles };
    this.geoKind = options.geoKind ?? "rectangle";
    this.snap = options.snap !== false;
    this.onArtifactLayout = options.onArtifactLayout;

    this.container.classList.add("qd-root");
    this.container.tabIndex = 0;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "qd-canvas";
    this.overlay = document.createElement("canvas");
    this.overlay.className = "qd-overlay";
    this.container.prepend(this.overlay);
    this.container.prepend(this.canvas);

    attachPointerHandlers(this);
    attachKeyboardHandlers(this);
    this.unsubs.push(
      this.store.listen(() => {
        this.pruneSelection();
        this.requestRender();
        this.emit("change");
      }),
      this.store.listenHistory(() => this.emit("history")),
    );
    this.resizeObserver = new ResizeObserver(() => this.requestRender());
    this.resizeObserver.observe(this.container);
    this.requestRender();
  }

  // ---- 事件 -----------------------------------------------------------------

  on<K extends keyof BoardEditorEvents>(event: K, fn: (...args: BoardEditorEvents[K]) => void): () => void {
    const set = this.events.get(event) ?? new Set();
    this.events.set(event, set);
    set.add(fn as (...args: unknown[]) => void);
    return () => {
      set.delete(fn as (...args: unknown[]) => void);
    };
  }

  protected emit(event: keyof BoardEditorEvents, ...args: unknown[]): void {
    const set = this.events.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try {
        fn(...args);
      } catch (error) {
        console.warn("board event failed", error);
      }
    }
  }

  // ---- 相机（公式在 editor/camera.ts，这里是 DOM 编排） ----------------------

  viewSize(): BoardViewSize {
    return { w: this.container.clientWidth || 1, h: this.container.clientHeight || 1 };
  }

  screenToPage(sx: number, sy: number): { x: number; y: number } {
    return screenToPage(this.camera, sx, sy);
  }

  pageToScreen(px: number, py: number): { x: number; y: number } {
    const screen = { x: (px + this.camera.x) * this.camera.z, y: (py + this.camera.y) * this.camera.z };
    return screen;
  }

  pan(dxScreen: number, dyScreen: number): void {
    this.setCamera(pannedCamera(this.camera, dxScreen, dyScreen));
  }

  zoomAt(sx: number, sy: number, mult: number): void {
    this.setCamera(zoomedCameraAt(this.camera, sx, sy, mult));
  }

  setCamera(camera: BoardCamera): void {
    this.camera = { ...camera };
    this.requestRender();
    this.emit("camera");
  }

  fitContent(margin = 0.08): void {
    const fit = fitCameraForContent(
      contentBoundsOf(
        this.store
          .shapes()
          // 隐藏的记录不参与"适应内容"：用户刚把它们收起来，镜头却为它们腾地方会很怪。
          .filter(isVisible)
          .map((record) => (record.typeName === "shape" ? (record as unknown as BoardShapeRecord) : null))
          .filter((shape): shape is BoardShapeRecord => shape !== null),
      ),
      this.viewSize(),
      { margin },
    );
    if (fit) this.setCamera(fit);
  }

  // ---- 工具 / 样式 / 选择（规则在 tools.ts / selection.ts） ------------------

  setTool(tool: string): void {
    if (!isToolId(tool)) return;
    this.tool = tool;
    // 光标跟工具走：画笔类是十字线、抓手是手型、文字/便签是输入光标（对齐 Quickdraw）。
    this.container.style.cursor = CURSOR_BY_TOOL[tool] ?? "default";
    const selection = selectionAfterToolChange(this.tool, [...this.selection]);
    this.setSelection(selection);
    this.emit("tool");
    this.requestRender();
  }

  setGeoKind(kind: (typeof GEO_IDS)[number]): void {
    if (GEO_IDS.includes(kind)) {
      this.geoKind = kind;
      this.emit("tool");
    }
  }

  /** 新形状默认样式的增量更新；有选中时同步套用到选中（对齐官方：样式改动即时生效）。 */
  setStyles(patch: Partial<BoardStyles>): void {
    this.styles = { ...this.styles, ...patch };
    const styleStore = this.store as unknown as Parameters<typeof applyStyleToSelection>[0];
    for (const [key, value] of Object.entries(patch)) {
      applyStyleToSelection(styleStore, [...this.selection], key as BoardStyleKey, String(value));
    }
    this.emit("styles");
    this.requestRender();
  }

  /** 文字/便签的就地编辑请求（宿主据此打开覆盖层；引擎不持有 textarea）。 */
  requestTextEdit(shapeId: string): void {
    this.emit("text-edit", shapeId);
  }

  setTheme(id: "light" | "dark"): void {
    const theme = themeOf(id);
    if (theme === this.theme) return;
    this.theme = theme;
    this.container.dataset.qdTheme = theme.id;
    this.requestRender();
    this.emit("theme");
  }

  setGrid(grid: BoardGridId): void {
    if (grid === this.grid) return;
    this.grid = grid;
    this.requestRender();
    this.emit("grid");
  }

  /** 吸附开关（FR-20.20）：关掉时顺手清掉辅助线，否则那两条线会一直留在屏幕上。 */
  setSnap(enabled: boolean): void {
    if (enabled === this.snap) return;
    this.snap = enabled;
    if (!enabled) this.guides = {};
    this.requestRender();
  }

  setStyle(key: BoardStyleKey, value: string): void {
    this.styles = { ...this.styles, [key]: value } as BoardStyles;
    if (this.selection.size > 0) {
      applyStyleToSelection(
        {
          get: (id) => {
            const record = this.store.get(id);
            if (record === undefined || record.typeName !== "shape") return undefined;
            return { type: record.type as unknown, props: record.props as unknown };
          },
          transact: (fn) => this.store.transact(fn),
          update: (id, patch) => this.store.update(id, patch),
        },
        [...this.selection],
        key,
        value,
      );
    }
    this.emit("styles");
  }

  currentStyles(): Record<string, string | null> {
    const selected: { type: string; props: Record<string, unknown> }[] = [];
    for (const id of this.selection) {
      const shape = this.store.get(id);
      if (shape === undefined || shape.typeName !== "shape") continue;
      selected.push({
        type: String(shape.type),
        props: shape.props as Record<string, unknown>,
      });
    }
    return mergedStylesOf(selected, this.styles as unknown as Record<string, string>);
  }

  setSelection(ids: readonly string[]): void {
    // 选择是"用户想动的东西"：选中组里任一成员就等于选中整组（FR-20.22）。
    // 扩展放在这个唯一入口上，于是命中、框选、改工具后的清理、宿主里的卡片点击全都一致。
    this.selection = new Set(expandSelectionToGroups(this.store, ids));
    this.requestRender();
    this.emit("selection");
  }

  /** 文档变化后清理失效的选中 id（形状被删除/撤销掉时，选择不能指向不存在的记录）。 */
  private pruneSelection(): void {
    let dirty = false;
    for (const id of this.selection) {
      if (!this.store.has(id)) {
        this.selection.delete(id);
        dirty = true;
      }
    }
    if (dirty) this.emit("selection");
  }

  selectionBounds(): BoardBounds | null {
    let bounds: BoardBounds | null = null;
    for (const id of this.selection) {
      const shape = this.store.get(id);
      if (shape === undefined || shape.typeName !== "shape") continue;
      const page = {
        x: shape.x as number,
        y: shape.y as number,
        w: (shape.props as { w?: number }).w ?? 0,
        h: (shape.props as { h?: number }).h ?? 0,
      };
      bounds =
        bounds === null
          ? page
          : {
              x: Math.min(bounds.x, page.x),
              y: Math.min(bounds.y, page.y),
              w: Math.max(bounds.x + bounds.w, page.x + page.w) - Math.min(bounds.x, page.x),
              h: Math.max(bounds.y + bounds.h, page.y + page.h) - Math.min(bounds.y, page.y),
            };
    }
    return bounds;
  }

  deleteSelection(): void {
    if (this.selection.size === 0) return;
    deleteSelectionRecords(this.store, [...this.selection]);
    this.setSelection([]);
  }

  duplicateSelection(offset = 16): void {
    const ids = duplicateSelectionRecords(this.store, [...this.selection], offset);
    this.setSelection(ids);
  }

  bringToFront(): void {
    bringSelectionToFront(this.store, [...this.selection]);
    this.requestRender();
  }

  sendToBack(): void {
    sendSelectionToBack(this.store, [...this.selection]);
    this.requestRender();
  }

  hitTest(px: number, py: number): BoardShapeRecord | null {
    return hitTestAt(this.store, this.camera, px, py);
  }

  // ---- 渲染调度 -------------------------------------------------------------

  requestRender(): void {
    if (this.raf !== 0 || this.destroyed) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.render();
    });
  }

  render(): void {
    if (this.destroyed) return;
    const { w, h } = this.viewSize();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const surface of [this.canvas, this.overlay]) {
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (surface.width !== targetW || surface.height !== targetH) {
        surface.width = targetW;
        surface.height = targetH;
      }
    }
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    renderEditorScene(this, ctx, w, h, dpr);
    // 激光笔迹存活期间持续重绘，让淡出动画走完；没有笔迹时不产生空转帧。
    if (pruneExpiredScribbles(this, Date.now())) this.requestRender();
  }

  /** 场景绘制：纸面 + 网格（计划）+ 可见形状（含擦除 ghost）。 */
  /** alt 单击的切换语义：已在选择中则移除，否则加入。 */
  toggled(id: string): string[] {
    const next = new Set(this.selection);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return [...next];
  }


  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    for (const unsub of this.unsubs) unsub();
    this.resizeObserver?.disconnect();
    for (const binding of this.bound) binding.remove();
    this.canvas.remove();
    this.overlay.remove();
    this.container.classList.remove("qd-root");
  }
}
