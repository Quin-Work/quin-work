import { describe, expect, it } from "vitest";
import { cliSessionDataModule } from "../../src/quin-protocol/session-data/module.js";
import { executeSessionDeletionWith, previewSessionDeletionWith } from "../../src/quin-protocol/session-data/permanent-deletion.js";
import type { SessionDeletionHost } from "../../src/quin-protocol/session-data/contract.js";

// 行为用例在 packages/bootstrap/tests/v4-session-deletion.test.ts（走真实 store + 文件端口）。
describe("cli-session-data contract", () => {
  it("declares its module manifest", () => {
    expect(cliSessionDataModule.id).toBe("cli-session-data");
  });

  it("预览不写库：只返回明细与 revision", async () => {
    const writes: string[] = [];
    const host = {
      store: {
        inspectSessionDeletions: async (targets) =>
          targets.map(() => ({
            revision: "r1",
            sessionIds: ["s1"],
            forks: [],
            references: [],
            foreignRuntime: false,
            localRuntimeIds: [],
            pendingWork: false,
            deleting: false,
            completed: false,
          })),
        beginSessionDeletion: async () => {
          writes.push("begin");
        },
        completeSessionDeletion: async () => {
          writes.push("complete");
        },
      },
      files: { listSessionFiles: async () => [] },
      busy: () => false,
      release: async () => {},
      forget: () => {},
    } as unknown as SessionDeletionHost;

    const preview = await previewSessionDeletionWith(host, {
      sessionId: "s1",
      workspace: { workspacePath: "/w" },
    });
    expect(preview.sessionIds).toEqual(["s1"]);
    expect(preview.blockedReason).toBeUndefined();
    expect(writes).toEqual([]);

    // revision 不符 → blocked，仍然不写。
    const result = await executeSessionDeletionWith(host, {
      sessionId: "s1",
      workspace: { workspacePath: "/w" },
      revision: "stale",
      operationId: "op-1",
    });
    expect(result).toMatchObject({ status: "blocked", reason: "changed" });
    expect(writes).toEqual([]);
  });
});
