/**
 * identity 模块清单（PRD-Quin-Work.md FR-12.12：新模块从第一天进治理）。
 *
 * 与 `architecture-policy.yaml` 里的条目保持一致：`requires` / `publicEntrypoints` / owner。
 * 这里只放**声明**，不放实现——它存在的意义是让治理脚本能读到"这个模块允许依赖谁、对外只开放哪些入口"。
 */
export const identityModule = {
  id: "identity",
  requires: ["shared"],
  provides: ["identity-documents", "identity-resolution"],
  /** 对外只允许从 contract.ts 进入（`index.ts` 仍是包级入口，供包内与既有调用方使用）。 */
  publicEntrypoints: ["contract.ts"],
  owner: "product-identity",
} as const;
