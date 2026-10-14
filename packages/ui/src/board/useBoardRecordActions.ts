import { useMemo } from "react";
import {
  MIN_GROUP_MEMBERS,
  groupIdOf,
  groupIdsOfSelection,
  nextGroupId,
} from "./engine/editor/groups.js";
import type { BoardEditor } from "./engine/editor/Editor.js";
import { selectionAllLocked } from "./engine/editor/locks.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 记录级动作：从画布移除 / 恢复（FR-20.33）、编组 / 解组 / 折叠 / 展开（FR-20.22）。
 *
 * 为什么单独一个 hook：这些动作共享同一套前提（"选中的是什么"与"文档里现在有什么"），
 * 而画板主文件顶着 400 行的仓库上限。放在一起也让"哪些标记写在记录自己身上"一目了然：
 * `hidden`（移除）、`groupCollapsed`（折叠）、`groupId`（分组）——三类都不另存清单。
 */
export interface BoardRecordActions {
  readonly collapseSelection: () => void;
  readonly expandAllGroups: () => void;
  readonly groupSelection: () => void;
  /** 有没有被折叠的组（顶栏据此决定"展开全部分组"出不出来）。 */
  readonly hasCollapsedGroups: boolean;
  /** 被"从画布移除"的记录数（恢复入口写着"还有几项"）。 */
  readonly hiddenCount: number;
  readonly hideSelection: () => void;
  readonly restoreHidden: () => void;
  /** 选中的记录是不是全都锁着（顶栏据此显示"锁定位置"还是"解锁"）。 */
  readonly selectionAllLocked: boolean;
  readonly toggleLock: () => void;
  readonly ungroupSelection: () => void;
}

export function useBoardRecordActions(options: {
  readonly editor: BoardEditor | null;
  readonly selection: readonly string[];
  readonly store: BoardStore;
  readonly version: number;
}): BoardRecordActions {
  const { editor, selection, store, version } = options;

  // 只算**显式移除**：折叠的组有自己的展开入口，混进"恢复"里会让两件事互相干扰。
  const hiddenIds = useMemo(
    () =>
      store
        .all()
        .filter((record) => record.hidden === true)
        .map((record) => record.id),
    [store, version],
  );
  const hasCollapsedGroups = useMemo(
    () => store.all().some((record) => record.groupCollapsed === true),
    [store, version],
  );

  const hideSelection = (): void => {
    if (selection.length === 0) return;
    store.transact(() => {
      for (const id of selection) store.update(id, { hidden: true });
    });
    // 藏起来的东西不该还留在选区里：否则选中描边会继续画在一个看不见的框上。
    editor?.setSelection([]);
  };

  const restoreHidden = (): void => {
    if (hiddenIds.length === 0) return;
    store.transact(() => {
      for (const id of hiddenIds) store.update(id, { hidden: false });
    });
  };

  const groupSelection = (): void => {
    if (selection.length < MIN_GROUP_MEMBERS) return;
    const groupId = nextGroupId(store);
    store.transact(() => {
      for (const id of selection) store.update(id, { groupId });
    });
  };

  const ungroupSelection = (): void => {
    if (selection.length === 0) return;
    store.transact(() => {
      for (const id of selection) store.update(id, { groupId: "" });
    });
  };

  const collapseSelection = (): void => {
    const groups = new Set(groupIdsOfSelection(store, selection));
    if (groups.size === 0) return;
    store.transact(() => {
      for (const record of store.all()) {
        const groupId = groupIdOf(record);
        if (groupId === null || !groups.has(groupId)) continue;
        store.update(record.id, { groupCollapsed: true });
      }
    });
    // 折叠后成员就看不见了：选区里留着它们只会让选中描边画在看不见的地方。
    editor?.setSelection([]);
  };

  /** 展开**全部**折叠的组：折叠后成员既看不见也选不中，没有"先选中再展开"这条路可走。 */
  const expandAllGroups = (): void => {
    store.transact(() => {
      for (const record of store.all()) {
        if (record.groupCollapsed !== true) continue;
        store.update(record.id, { groupCollapsed: false });
      }
    });
  };

  /**
   * 锁定 / 解锁（FR-20.14）。**锁住的是位置，不是存在**：锁上的记录仍然会被框选、被导出、
   * 被引用，只是拖动 / 方向键微调 / 对齐分布整理都会跳过它。
   */
  const toggleLock = (): void => {
    if (selection.length === 0) return;
    const locked = !selectionAllLocked(store, selection);
    store.transact(() => {
      for (const id of selection) store.update(id, { locked });
    });
  };

  return {
    collapseSelection,
    expandAllGroups,
    groupSelection,
    hasCollapsedGroups,
    hiddenCount: hiddenIds.length,
    hideSelection,
    restoreHidden,
    selectionAllLocked: selectionAllLocked(store, selection),
    toggleLock,
    ungroupSelection,
  };
}
