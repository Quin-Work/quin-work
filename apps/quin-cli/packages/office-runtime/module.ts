/**
 * office-runtime 模块清单（在 architecture-policy.yaml 中登记，当前为 unmanaged：
 * 查看器单文件行数超过 Quin 的 400 行上限）。层：app。
 * 修改 requires 时同步更新 architecture-policy.yaml。
 */
export const officeRuntimeModule = {
  id: "office-runtime",
  requires: [],
  provides: ["office-runtime"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
