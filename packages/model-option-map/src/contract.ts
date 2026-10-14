/**
 * model-option-map 模块的公开契约（PRD-Quin-Work.md FR-12.5 / 12.12）。
 *
 * **跨模块只允许从这里 import**：包内的 `tokenizer.ts` / `parser.ts` / `evaluator.ts` 是实现细节
 * （先分词、再解析、再求值这条链，顺序改变属于模块内部自由）。包级入口 `index.ts` 继续存在，
 * 供本包与已接线调用方使用；**新代码从契约进入**，`forbidDeepImports` 据此判定。
 *
 * 用 re-export 而不是手抄清单：手抄一份导出清单会让"加一个导出要改两处"，漏抄的表现是
 * 类型对得上、运行到就报 undefined。契约层划定的是边界，不是复制清单。
 */

export * from "./compiler.js";
export * from "./evaluator.js";
export * from "./merge-patch.js";
export * from "./option-maps.js";
export * from "./tokenizer.js";
export * from "./types.js";
