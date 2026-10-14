/**
 * `@quin/identity` —— 称呼与身份（PRD-Quin-Work.md FR-19）。
 *
 * 分层：
 * - `types.ts`：文件名的单一来源、关系档位预设；
 * - `documents.ts`：frontmatter 解析 / 就地改键 / 模板；
 * - `behavior.ts`：行为策略白名单、硬底线与丢弃记录（FR-19.20 / 19.21）；
 * - `scan.ts`：自由文本的软策略扫描（FR-19.19）；
 * - `resolve.ts`：四要素解析与字段级优先级（FR-19.1 ~ 19.5 / 19.25）；
 * - `store.ts`：目录解析、读写与导入导出（FR-19.6 / 19.9）；
 * - `storeWatch.ts`：外部变更监听（FR-19.7），独立成文件是为了让 store 回到行数上限内。
 *
 * 顺序上的取舍：先有"文件说了什么"的单一真相（这里），再有注入与界面。
 */

export * from "./types.js";
export * from "./behavior.js";
export * from "./scan.js";
export * from "./documents.js";
export * from "./resolve.js";
export * from "./store.js";
export * from "./storeWatch.js";
