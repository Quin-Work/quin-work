/**
 * live-config-watch 模块清单（architecture-governance managed 模块）。
 * 层：adapters。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 *
 * 上游还把 `plugin-discovery` / `workspace-plugin-declaration` 列为依赖（它们只是本模块将来的
 * 使用方，不是被本模块导入的能力），Quin 这两块都还在 `quin-cli` 的未治理范围内，因此只声明实
 * 际的代码依赖 `quin-cli`（`@quin/contracts` 的 Logger 类型）。
 */
export const liveConfigWatchModule = {
  id: "live-config-watch",
  requires: ["quin-cli"],
  provides: ["live-config-watch"],
  publicEntrypoints: ["watched-source.ts", "contract.ts"],
} as const;
