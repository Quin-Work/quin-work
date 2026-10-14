import type { BoardRecord } from "../store.js";

/**
 * 记录的可见性（FR-20.33 的"从画布移除" + FR-20.22 的"折叠分组"）。
 *
 * **看不见有两条理由，但都不是删除**：记录还在文档里、还跟着快照落盘、还能被恢复——
 * "先收起来"和"删掉"是两件事（后者要能撤销，前者要能反悔）。两个标记都写在记录自己身上
 * （`hidden` / `groupCollapsed`），而不是另存一份清单：多一份清单就多一处会与记录失同步的地方
 * （撤销、远端、换文档都会碰上）。
 *
 * 这个判断只写一次、只在这一个地方写：渲染、命中、框选、吸附候选、导出与产物覆盖层
 * 都从这里取答案——"看不见的东西不该被点到、吸到或导出去"这件事必须处处一致。
 */

export function isHidden(record: BoardRecord): boolean {
  return record.hidden === true || record.groupCollapsed === true;
}

export function isVisible(record: BoardRecord): boolean {
  return !isHidden(record);
}
