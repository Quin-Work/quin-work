import { boundsUnion, type BoardBounds } from "../geometry.js";
import { recordBounds } from "./snap.js";
import type { BoardRecord, BoardStore } from "../store.js";

/**
 * 分组（FR-20.22）。与旧画布 `canvasGroups.ts` 同一套语义，但**组只写在记录自己身上**（`groupId`）：
 * 旧画布另存一份 groups 表，多一份表就多一处会与记录失同步的地方（撤销、远端、删除记录都要对账）。
 *
 * 三条与旧画布一致的取舍：
 * - **一条记录只属于一个组**（扁平，不做嵌套）：画布的用途是"把这几张放一起看"，一层就够；
 * - **组不记几何**：位置只存在记录上，组框由成员算出来——于是"移动整组"就等于"移动成员"
 *   （选中一个成员时选择会扩到整组，拖动自然带着全组走）；
 * - **折叠不改坐标**：折叠只影响"要不要渲染成员"，成员还在原处，展开后关系不变。
 */

/** 成组的下限：一条记录不成组（留着只会让"编组/解组"的语义变模糊）。 */
export const MIN_GROUP_MEMBERS = 2;

/** 记录属于哪个组（空串与 undefined 等价，都表示"没有组"）。 */
export function groupIdOf(record: BoardRecord): string | null {
  const value = record.groupId;
  return typeof value === "string" && value !== "" ? value : null;
}

/** 组是不是被折叠了（折叠标记写在成员记录上）。 */
export function isGroupCollapsed(record: BoardRecord): boolean {
  return record.groupCollapsed === true;
}

/**
 * **显式**被"从画布移除"的记录（FR-20.33）。
 * 与 `visibility.isHidden` 的差别：那里把"折叠"也算作看不见，这里不算——
 * 折叠的成员仍然算组员（要能画框、要能展开），只有真的移除才退出组。
 */
function isRemoved(record: BoardRecord): boolean {
  return record.hidden === true;
}

/** 组 id → 成员 id（被移除的成员不算：组框与整组选择都该跟着"从画布移除"一起收敛）。 */
export function groupMembers(store: BoardStore): Map<string, string[]> {
  const members = new Map<string, string[]>();
  for (const record of store.all()) {
    if (isRemoved(record)) continue;
    const groupId = groupIdOf(record);
    if (groupId === null) continue;
    const list = members.get(groupId);
    if (list === undefined) members.set(groupId, [record.id]);
    else list.push(record.id);
  }
  return members;
}

/** 被折叠的组 id（画布上要显示"这一格里收着几件"）。 */
export function collapsedGroupIds(store: BoardStore): string[] {
  const collapsed: string[] = [];
  for (const [groupId, memberIds] of groupMembers(store)) {
    const any = memberIds.some((memberId) => {
      const record = store.get(memberId);
      return record !== undefined && isGroupCollapsed(record);
    });
    if (any) collapsed.push(groupId);
  }
  return collapsed;
}

/** 选中项落在哪些组里（折叠入口据此决定是否可用）。 */
export function groupIdsOfSelection(store: BoardStore, ids: readonly string[]): string[] {
  const groups = new Set<string>();
  for (const id of ids) {
    const record = store.get(id);
    if (record === undefined) continue;
    const groupId = groupIdOf(record);
    if (groupId !== null) groups.add(groupId);
  }
  return [...groups];
}

/**
 * 选择扩展：**选中组里任一成员 = 选中整组**（与旧画布 `expandSelectionToGroups` 同义）。
 * 没有组的选择原样返回（保持调用方的顺序，`[]` 依然是 `[]`）。
 */
export function expandSelectionToGroups(store: BoardStore, ids: readonly string[]): string[] {
  if (ids.length === 0) return [];
  const members = groupMembers(store);
  const byMember = new Map<string, string[]>();
  for (const list of members.values()) {
    for (const member of list) byMember.set(member, list);
  }
  const next: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      next.push(id);
    }
    for (const member of byMember.get(id) ?? []) {
      if (seen.has(member)) continue;
      seen.add(member);
      next.push(member);
    }
  }
  return next;
}

export interface BoardGroupFrame {
  readonly bounds: BoardBounds;
  readonly collapsed: boolean;
  readonly id: string;
  /** 可见成员数（折叠时画在框角上）。 */
  readonly memberCount: number;
}

/** 组框：每个组按成员的并集给一个包围盒（组里只剩一件可见时也照样画，它仍然是个组）。 */
export function groupFrames(store: BoardStore): BoardGroupFrame[] {
  const collapsed = new Set(collapsedGroupIds(store));
  const frames: BoardGroupFrame[] = [];
  for (const [id, memberIds] of groupMembers(store)) {
    let bounds: BoardBounds | null = null;
    for (const memberId of memberIds) {
      const record = store.get(memberId);
      if (record === undefined) continue;
      // 包围盒走 `recordBounds`：形状要按类型算（笔画看 pts、几何看 props.w/h），产物卡片才是 x/y/w/h。
      const box = recordBounds(record);
      if (box !== null) bounds = boundsUnion(bounds, box);
    }
    if (bounds !== null) {
      frames.push({ bounds, collapsed: collapsed.has(id), id, memberCount: memberIds.length });
    }
  }
  return frames;
}

/** 新组 id：`group:<n>`，n = 现有组号最大值 + 1（确定性、可测，不依赖随机数或时间）。 */
export function nextGroupId(store: BoardStore): string {
  let max = 0;
  for (const record of store.all()) {
    const groupId = groupIdOf(record);
    if (groupId === null) continue;
    const match = /^group:(\d+)$/u.exec(groupId);
    if (match === null) continue;
    max = Math.max(max, Number(match[1]));
  }
  return `group:${max + 1}`;
}

/** 选中的记录里有没有"已经成组"的（解组入口据此决定是否可用）。 */
export function hasGroupedSelection(store: BoardStore, ids: readonly string[]): boolean {
  for (const id of ids) {
    const record = store.get(id);
    if (record !== undefined && groupIdOf(record) !== null) return true;
  }
  return false;
}
