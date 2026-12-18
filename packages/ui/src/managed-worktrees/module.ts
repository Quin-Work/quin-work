export const moduleDefinition = {
  id: "managed-worktree-ui",
  requires: ["services", "shared", "ui", "settings-scope", "resource-manager"],
  provides: [
    "worktree-run-location",
    "fork-destination",
    "managed-worktree-descriptor",
    "worktree-creation-view",
    "worktrees-settings-section",
  ],
} as const;
