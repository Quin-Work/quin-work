/**
 * windows-git-bash-discovery 模块清单（architecture-governance managed 模块）。
 * 层：adapters。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 *
 * 只依赖 node 内建模块 + 本包的注入点；不依赖 shared 的其它导出，但模块位于 shared 之内，
 * 与 `credential-security` 同一口径声明 `requires: ["shared"]`。
 */
export const windowsGitBashDiscoveryModule = {
  id: "windows-git-bash-discovery",
  requires: ["shared"],
  provides: ["windows-git-bash-discovery"],
  publicEntrypoints: ["contract.ts", "discovery.ts"],
} as const;
