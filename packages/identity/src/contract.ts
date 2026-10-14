/**
 * identity 模块的公开契约（PRD-Quin-Work.md FR-12.5 / 12.12）。
 *
 * **跨模块只允许从这里 import**：其余文件（`documents.ts`、`store.ts` 的实现细节、
 * `scan.ts` 的规则表…）属于模块内部，直接引用会绕过治理（`forbidDeepImports` 按 publicEntrypoints 判定）。
 *
 * 为什么这里用 re-export 而不是逐个手抄名字：identity 的对外面就是"四要素解析 + 身份文件读写 +
 * 行为白名单/扫描"这几份，逐个转抄一份名字清单会让**加一个导出要改两处**，而漏抄的表现是
 * "类型对得上、运行到就报 undefined"。契约层要做的是划定边界，不是复制清单。
 */

export * from "./types.js";
export * from "./resolve.js";
export * from "./scan.js";
export * from "./behavior.js";
export * from "./store.js";
export * from "./storeWatch.js";
