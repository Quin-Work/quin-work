/**
 * client 模块的公开契约（PRD-Quin-Work.md FR-12.5 / 12.12）。
 *
 * **跨模块只允许从这里 import**；包级入口 `index.ts` 继续服务既有调用方，两者导出同一批符号。
 * 用 re-export 而不是手抄清单：手抄会让"加一个导出要改两处"，漏抄的表现是类型对得上、运行到就报 undefined。
 */

export * from "./messageport.js";
export * from "./remoteServiceAccess.js";
export * from "./websocket.js";
