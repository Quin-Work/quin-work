/**
 * rpc 模块的公开契约（PRD-Quin-Work.md FR-12.5 / 12.12）。
 *
 * 与 `index.ts` 的关系：`index.ts` 是**包级入口**（`@quin/rpc`，带各层架构说明的长注释），
 * 这份 `contract.ts` 是**跨模块契约**的落点。两者导出同一批符号，区别只在用途——
 * 契约是"外部可以依赖什么"的单一答案，包级入口继续服务已经写好的 `@quin/rpc` 导入。
 *
 * 为什么用 re-export 而不是手抄清单：手抄会让"加一个导出要改两处"，漏抄的表现是
 * 类型对得上、运行到就报 undefined。契约层划定的是边界，不是复制清单。
 */

export * from "./buffer.js";
export * from "./channels.js";
export * from "./foundation.js";
export * from "./ipc.js";
export * from "./logging-middleware.js";
export * from "./network-telemetry-middleware.js";
export * from "./persistent-protocol.js";
export * from "./protocol.js";
export * from "./proxy-channel.js";
export * from "./remote.js";
export * from "./serialization.js";
