/**
 * settings-search 模块清单（architecture-governance managed 模块）。
 * 层：ui（组件、定位 hook 与索引常量）。修改 requires 时同步更新 architecture-policy.yaml
 * （检查器会校验两者一致）。
 */
export const settingsSearchModule = {
  id: "settings-search",
  requires: ["ui"],
  provides: ["settings-search"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
