/**
 * model-option-map 模块清单（PRD-Quin-Work.md FR-12.12：新模块从第一天进治理）。
 *
 * 这个包是**纯函数库**（option map 的解析/编译/求值/合并补丁），不依赖仓库内任何其它包，
 * 也不碰任何 IO —— 治理里最不可能漂移的那一档。
 */
export const modelOptionMapModule = {
  id: "model-option-map",
  requires: [],
  provides: ["option-map-language"],
  /** 跨模块只允许从 contract.ts 进入。 */
  publicEntrypoints: ["contract.ts"],
  owner: "provider-config",
} as const;
