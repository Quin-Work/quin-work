/**
 * project-storage 模块清单。
 * 依赖声明需与 architecture-policy.yaml 保持一致（该模块暂按存量模块不纳入治理）。
 */
export const projectStorageModule = {
  id: "project-storage",
  requires: ["shared", "sqlite-migrations", "services", "session"],
  provides: ["project-storage"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
