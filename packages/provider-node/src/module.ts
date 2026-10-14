/**
 * provider-node 模块清单（PRD-Luan-Work.md FR-12.12：新模块从第一天进治理）。
 *
 * Node 侧的 provider 配置运行时：内置 provider 配置的下载/缓存/物化与个人配置读写。
 */
export const providernodeModule = {
  id: "provider-node",
  requires: ["provider", "shared"],
  provides: ["builtin-provider-config-source", "provider-config-runtime"],
  /** 跨模块只允许从 contract.ts 进入（口径见 rpc/src/module.ts 的注释：包名导入不参与该判定）。 */
  publicEntrypoints: ["contract.ts"],
  owner: "provider-config",
} as const;
