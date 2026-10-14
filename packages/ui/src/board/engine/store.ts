/**
 * 画板文档模型：一张扁平的记录表（图形与图片资产），每次事务后产出 diff ——
 * `{ added, removed, updated: { id: [from, to] } }`。**diff 就是线格式**：
 * 同步中继、操作日志、撤销历史说的都是它。记录视为不可变，更新即整体替换，
 * 因此 `[from, to]` 对永远成立。
 *
 * 出处：移植自 Quickdraw v0.2.0（MIT）`packages/core/src/store.js`，
 * 许可与出处见本目录 `LICENSE-quickdraw.md`；按本仓库纪律做了 TS 化与中文注释，
 * 算法与公开 API（Store / newId / isDiffEmpty / invertDiff / composeDiff）保持一致，
 * 便于后续跟随上游修复。
 *
 * 依赖-free ESM：与原版一致，不引任何运行时依赖。
 */

let seq = 0;

export const newId = (prefix = "shape"): string =>
  `${prefix}:${Date.now().toString(36)}${(seq++ % 1296).toString(36).padStart(2, "0")}${Math.random()
    .toString(36)
    .slice(2, 6)}`;

/** `{ added, removed, updated: { id: [from, to] } }` —— 线格式与撤销历史共用。 */
export interface BoardDiff {
  added: Record<string, BoardRecord>;
  removed: Record<string, BoardRecord>;
  updated: Record<string, [BoardRecord, BoardRecord]>;
}

/**
 * 画板记录的最小公共形状。Quickdraw 的图形记录带 `typeName: "shape"`、图片资产带
 * `"asset"`；Luan Work 在此之上会加一种 `"artifact"`（会话产物节点，内容用 DOM 覆盖层渲染），
 * 因此这里只约束所有记录共有的字段。
 */
export interface BoardRecordBase {
  readonly id: string;
  readonly typeName: "shape" | "asset" | "artifact";
  readonly z: number;
  readonly [key: string]: unknown;
}

export type BoardRecord = BoardRecordBase & Record<string, unknown>;

const emptyDiff = (): BoardDiff => ({ added: {}, removed: {}, updated: {} });

export const isDiffEmpty = (diff: BoardDiff | null | undefined): boolean =>
  !diff ||
  (Object.keys(diff.added).length === 0 &&
    Object.keys(diff.removed).length === 0 &&
    Object.keys(diff.updated).length === 0);

export const invertDiff = (diff: BoardDiff): BoardDiff => ({
  added: { ...diff.removed },
  removed: { ...diff.added },
  updated: Object.fromEntries(
    Object.entries(diff.updated).map(([id, [from, to]]) => [id, [to, from]]),
  ),
});

/** 把先后两次 diff 压成一个等价 diff（`a` 先应用、`b` 后应用）。 */
export const composeDiff = (a: BoardDiff, b: BoardDiff): BoardDiff => {
  const out: BoardDiff = { added: { ...a.added }, removed: { ...a.removed }, updated: { ...a.updated } };
  for (const [id, record] of Object.entries(b.added)) {
    if (out.removed[id]) {
      // 先删后加：净效果是一次更新（内容相同则等价于没动）。
      const before = out.removed[id];
      delete out.removed[id];
      out.updated[id] = [before, record];
    } else {
      out.added[id] = record;
    }
  }
  for (const [id, [from, to]] of Object.entries(b.updated)) {
    if (out.added[id]) {
      out.added[id] = to;
    } else if (out.updated[id]) {
      out.updated[id] = [out.updated[id][0], to];
    } else {
      out.updated[id] = [from, to];
    }
  }
  for (const [id, record] of Object.entries(b.removed)) {
    if (out.added[id]) {
      delete out.added[id];
    } else if (out.updated[id]) {
      out.removed[id] = out.updated[id][0];
      delete out.updated[id];
    } else {
      out.removed[id] = record;
    }
  }
  return out;
};

export type BoardDiffSource = "user" | "remote";
type BoardListener = (diff: BoardDiff, source: BoardDiffSource) => void;

/** `put` / `update` 的补丁：浅合并到记录上；`props` 给了就深一层合并进 `props`。 */
export type BoardPatch = Partial<BoardRecord> & { props?: Record<string, unknown> };

export class BoardStore {
  private readonly records = new Map<string, BoardRecord>();
  private readonly listeners = new Set<{ fn: BoardListener; source: BoardDiffSource | "all" }>();
  private readonly historyListeners = new Set<() => void>();
  private undos: BoardDiff[] = [];
  private redos: BoardDiff[] = [];
  /** 打开中的手势批次：一笔/一次拖动的多次事务在这里被压成一个撤销项。 */
  private batch: BoardDiff | null = null;
  private tx: { diff: BoardDiff; source: BoardDiffSource } | null = null;
  private applyingHistory = false;

  get(id: string): BoardRecord | undefined {
    return this.records.get(id);
  }

  has(id: string): boolean {
    return this.records.has(id);
  }

  ids(): string[] {
    return [...this.records.keys()];
  }

  all(): BoardRecord[] {
    return [...this.records.values()];
  }

  /** 除图片资产之外的记录（画板要画的东西）。 */
  shapes(): BoardRecord[] {
    return this.all().filter((record) => record.typeName !== "asset");
  }

  asset(id: string): BoardRecord | null {
    const record = this.records.get(id);
    return record !== undefined && record.typeName === "asset" ? record : null;
  }

  get size(): number {
    return this.records.size;
  }

  /**
   * 订阅文档变化，回调拿到 `(diff, source)`。
   * `source` 过滤：只听本地编辑（`"user"`）、只听远端应用（`"remote"`）或全部（默认 `"all"`）。
   */
  listen(fn: BoardListener, { source = "all" }: { source?: BoardDiffSource | "all" } = {}) {
    const listener = { fn, source };
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(diff: BoardDiff, source: BoardDiffSource): void {
    for (const listener of Array.from(this.listeners)) {
      if (listener.source !== "all" && listener.source !== source) continue;
      try {
        listener.fn(diff, source);
      } catch (error) {
        // 监听器出错不能打断文档本身；与原版一致只告警。
        console.warn("board listener failed", error);
      }
    }
  }

  /**
   * `canUndo/canRedo` 可能变化时触发——包括**手势批次结束**这种不产生文档 diff 的时刻。
   * 工具条要听这里而不是文档变化，否则按钮状态会停在旧值。
   */
  listenHistory(fn: () => void) {
    this.historyListeners.add(fn);
    return () => {
      this.historyListeners.delete(fn);
    };
  }

  private notifyHistory(): void {
    for (const fn of Array.from(this.historyListeners)) {
      try {
        fn();
      } catch (error) {
        console.warn("board history listener failed", error);
      }
    }
  }

  /** 所有变更都在事务里发生；嵌套调用共享最外层事务，一次最外层事务只产出一个 diff。 */
  transact(fn: () => void, source: BoardDiffSource = "user"): void {
    if (this.tx !== null) {
      fn();
      return;
    }
    this.tx = { diff: emptyDiff(), source };
    try {
      fn();
    } finally {
      const { diff } = this.tx;
      this.tx = null;
      if (!isDiffEmpty(diff)) {
        if (source === "user" && !this.applyingHistory) {
          if (this.batch !== null) {
            this.batch = composeDiff(this.batch, diff);
          } else {
            this.undos.push(diff);
            if (this.undos.length > 256) this.undos.shift();
          }
          this.redos.length = 0;
        }
        this.emit(diff, source);
        if (source === "user") this.notifyHistory();
      }
    }
  }

  put(record: BoardRecord, source: BoardDiffSource = "user"): void {
    this.transact(() => {
      const previous = this.records.get(record.id);
      this.records.set(record.id, record);
      const diff = this.tx?.diff;
      if (diff === undefined) return;
      if (previous) {
        const updatedPair = diff.updated[record.id];
        if (diff.added[record.id]) diff.added[record.id] = record;
        else if (updatedPair) diff.updated[record.id] = [updatedPair[0], record];
        else diff.updated[record.id] = [previous, record];
      } else if (diff.removed[record.id]) {
        // 这支分支成立的前提是记录存在于 diff.removed 里（上面的 if 已收窄）。
        const before = diff.removed[record.id] as BoardRecord;
        delete diff.removed[record.id];
        diff.updated[record.id] = [before, record];
      } else {
        diff.added[record.id] = record;
      }
    }, source);
  }

  update(id: string, patch: BoardPatch, source: BoardDiffSource = "user"): void {
    const previous = this.records.get(id);
    if (previous === undefined) return;
    const next = {
      ...previous,
      ...patch,
      ...(patch.props
        ? { props: { ...(previous.props as Record<string, unknown>), ...patch.props } }
        : {}),
    } as BoardRecord;
    this.put(next, source);
  }

  remove(idList: readonly string[], source: BoardDiffSource = "user"): void {
    this.transact(() => {
      for (const id of idList) {
        const previous = this.records.get(id);
        if (previous === undefined) continue;
        this.records.delete(id);
        const diff = this.tx?.diff;
        if (diff === undefined) continue;
        if (diff.added[id]) delete diff.added[id];
        else if (diff.updated[id]) {
          diff.removed[id] = diff.updated[id][0];
          delete diff.updated[id];
        } else {
          diff.removed[id] = previous;
        }
      }
    }, source);
  }

  /** 把一份 diff 应用到文档上（默认 `remote`：会广播、不进本地撤销历史）。 */
  applyDiff(diff: BoardDiff, source: BoardDiffSource = "remote"): void {
    this.transact(() => {
      for (const record of Object.values(diff.added)) this.put(record, source);
      for (const [, [, to]] of Object.entries(diff.updated)) this.put(to, source);
      this.remove(Object.keys(diff.removed), source);
    }, source);
  }

  // ---- 历史：一个手势一条记录 ---------------------------------------------

  /** `beginBatch/endBatch` 括住一个手势（一笔、一次拖动、一次文字编辑），多次事务撤销为一次。 */
  beginBatch(): void {
    if (this.batch === null) this.batch = emptyDiff();
  }

  endBatch(): void {
    const closed = this.batch;
    this.batch = null;
    if (closed !== null && !isDiffEmpty(closed)) {
      this.undos.push(closed);
      if (this.undos.length > 256) this.undos.shift();
      this.redos.length = 0;
      this.notifyHistory();
    }
  }

  get canUndo(): boolean {
    return this.undos.length > 0;
  }

  get canRedo(): boolean {
    return this.redos.length > 0;
  }

  /** 撤销以 `user` diff 的形式应用——对端与操作日志看到的与普通编辑一致；历史栈先动再应用。 */
  undo(): void {
    this.endBatch();
    const diff = this.undos.pop();
    if (diff === undefined) return;
    this.redos.push(diff);
    this.applyingHistory = true;
    try {
      this.applyDiff(invertDiff(diff), "user");
    } finally {
      this.applyingHistory = false;
    }
    this.notifyHistory();
  }

  redo(): void {
    const diff = this.redos.pop();
    if (diff === undefined) return;
    this.undos.push(diff);
    this.applyingHistory = true;
    try {
      this.applyDiff(diff, "user");
    } finally {
      this.applyingHistory = false;
    }
    this.notifyHistory();
  }

  // ---- 快照 ----------------------------------------------------------------

  /** 快照信封与中继/操作日志一直携带的形状一致：`{ document: { store: { id: record } } }`。 */
  getSnapshot(): { document: { store: Record<string, BoardRecord> } } {
    return { document: { store: Object.fromEntries(this.records) } };
  }

  /** 整体替换文档（默认 `remote`：不可撤销，但会广播）。 */
  loadSnapshot(
    snapshot: { document?: { store?: Record<string, BoardRecord> } } | null | undefined,
    source: BoardDiffSource = "remote",
  ): void {
    const records = snapshot?.document?.store ?? {};
    this.transact(() => {
      this.remove(this.ids(), source);
      for (const record of Object.values(records)) {
        if (record && record.id) this.put(record, source);
      }
    }, source);
    // 这是**换文档**不是编辑：基于旧文档的撤销历史全部失效（diff 引用的记录已不存在），
    // 残留的 canUndo/canRedo 会让新画板的按钮亮着。
    this.undos.length = 0;
    this.redos.length = 0;
    this.batch = null;
    this.notifyHistory();
  }

  clear(source: BoardDiffSource = "user"): void {
    this.remove(this.ids(), source);
  }

  maxZ(): number {
    let z = 0;
    for (const record of this.records.values()) {
      if (record.z > z) z = record.z;
    }
    return z;
  }

  minZ(): number {
    let z = 0;
    for (const record of this.records.values()) {
      if (record.z < z) z = record.z;
    }
    return z;
  }
}
