export const moduleDefinition = {
  id: "managed-worktree-ui",
  requires: ["services", "shared", "ui"],
  provides: [
    "worktree-run-location",
    "fork-destination",
    "managed-worktree-descriptor",
    "worktree-creation-view",
  ],
} as const;
