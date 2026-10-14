/**
 * collab 模块清单（PRD-Luan-Work.md FR-12.12：新模块从第一天进治理）。
 *
 * 与 `architecture-policy.yaml` 的条目一致：`requires` / `publicEntrypoints` / owner。
 * 这个包**不依赖本仓库的任何其它包**（只依赖 yjs 系列与 zod），是治理里最容易保持干净的一档。
 */
export const collabModule = {
  id: "collab",
  requires: [],
  provides: ["collab-protocol", "collab-room", "collab-hub"],
  /** 跨模块只允许从 contract.ts 进入。 */
  publicEntrypoints: ["contract.ts"],
  owner: "collaboration",
} as const;
