export const managedWorktreeSharedModule = {
  id: "managed-worktree-shared",
  requires: ["shared"],
  provides: ["managed-worktree-layout", "workspace-hook-trust-identity"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
