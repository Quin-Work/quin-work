/**
 * sqlite-migrations 模块清单。
 * 依赖声明需与 architecture-policy.yaml 保持一致（该模块暂按存量模块不纳入治理）。
 */
export const sqliteMigrationsModule = {
  id: "sqlite-migrations",
  requires: [],
  provides: ["sqlite-migrations"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
