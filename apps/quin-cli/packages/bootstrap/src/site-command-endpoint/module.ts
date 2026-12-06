/**
 * site-command-endpoint 模块清单（architecture-governance managed 模块）。
 * 层：bootstrap。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 */
export const siteCommandEndpointModule = {
  id: "site-command-endpoint",
  requires: ["shared", "quin-cli"],
  provides: ["site-command-endpoint"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
