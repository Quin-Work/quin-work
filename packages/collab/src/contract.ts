/**
 * collab 模块的公开契约（PRD-Luan-Work.md FR-12.5 / 12.12）。
 *
 * **跨模块只允许从这里 import**：`packages/collab/src/` 下的具体文件（`room-registry.ts`、
 * `persistence.ts` 的实现细节等）属于模块内部。包级子路径导出（`@luan/collab/room` 等）仍然存在，
 * 供本包与已接线的调用方使用；**新代码从契约进入**，`forbidDeepImports` 会据此判定。
 *
 * 为什么用 re-export 而不是手抄名字清单：手抄一份导出清单会让"加一个导出要改两处"，
 * 漏抄的表现是类型对得上、运行到就报 undefined。契约层要划定的是边界，不是复制清单。
 */

export * from "./client.js";
export * from "./hub.js";
export * from "./persistence.js";
export * from "./protocol.js";
export * from "./room.js";
export * from "./room-registry.js";
