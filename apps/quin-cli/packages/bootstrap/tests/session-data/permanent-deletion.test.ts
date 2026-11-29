// 会话永久删除协议层：预览的三段明细、文件清单合并、执行顺序与幂等。
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SessionId } from "@quin/contracts";
import { createNodeSessionDataFiles } from "@quin/adapters/storage";
import type { SessionDeletionHost } from "../../src/quin-protocol/session-data/contract.js";
import {
  executeSessionDeletionWith,
  previewSessionDeletionWith,
} from "../../src/quin-protocol/session-data/permanent-deletion.js";

const SESSION = "sess_alpha";
const WORKSPACE = { workspacePath: "/work/project" };

describe("session-data/permanent-deletion", () => {
  let root: string;
  let calls: string[];
  let host: SessionDeletionHost;
  let deleted: Set<string>;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "quin-permanent-deletion-"));
    calls = [];
    deleted = new Set<string>();
    // 造磁盘事实：一个正文日志 + 一个被保留的附件（文件名含 artifact id）。
    await mkdir(join(root, "sessions", SESSION), { recursive: true });
    await writeFile(join(root, "sessions", SESSION, "transcript.json"), "1234567890");
    await mkdir(join(root, "artifacts", SESSION), { recursive: true });
    await writeFile(join(root, "artifacts", SESSION, "chart-9f2.png"), "12345");
    await writeFile(join(root, "artifacts", SESSION, "own-1.png"), "123");

    const files = createNodeSessionDataFiles({
      cliStorageRoot: root,
      memoryRoot: ({ workspacePath }) => join(root, "memories", "projects", workspacePath, "memory"),
    });
    host = {
      store: {
        inspectSessionDeletion: async () =>
          deleted.has(SESSION)
            ? {
                revision: "rev-deleted",
                sessionIds: [],
                forks: [],
                references: [],
                foreignRuntime: false,
                localRuntimeIds: [],
                pendingWork: false,
                deleting: false,
                completed: true,
              }
            : {
                workspacePath: WORKSPACE.workspacePath,
                revision: "rev-1",
                sessionIds: [SESSION],
                forks: [],
                references: [
                  // 树外会话引用了 chart-9f2：删除时保留这个附件。
                  {
                    sessionId: SESSION,
                    artifactId: "chart-9f2",
                    referrers: [{ sessionId: "sess_other", title: "别的会话" }],
                  },
                ],
                foreignRuntime: false,
                localRuntimeIds: [],
                pendingWork: false,
                deleting: false,
                completed: false,
              },
        beginSessionDeletion: async (_id, _revision, operationId) => {
          calls.push(`begin:${operationId}`);
        },
        completeSessionDeletion: async () => {
          calls.push("complete");
          deleted.add(SESSION);
        },
      },
      files,
      busy: () => false,
      loaded: () => true,
      release: async (id) => {
        calls.push(`release:${id}`);
      },
      forget: (id) => {
        calls.push(`forget:${id}`);
      },
    };
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("预览合并磁盘清单：被引用的附件标为保留，其余计入将删除", async () => {
    const preview = await previewSessionDeletionWith(host, {
      sessionId: SESSION,
      workspace: WORKSPACE,
    });

    expect(preview.sessionIds).toEqual([SESSION]);
    expect(preview.retainedArtifacts.map((ref) => ref.fileName)).toEqual(["chart-9f2.png"]);
    // transcript(10) + own-1(3) 计入删除；chart-9f2(5) 保留。
    expect(preview.deletedFiles).toBe(2);
    expect(preview.blockedReason).toBeUndefined();
    expect(preview.incomplete).toBe(false);
    expect(calls).toEqual([]);
  });

  it("执行按 begin → release → complete → forget 排序，并真的删掉非保留文件", async () => {
    const preview = await previewSessionDeletionWith(host, {
      sessionId: SESSION,
      workspace: WORKSPACE,
    });
    const result = await executeSessionDeletionWith(host, {
      sessionId: SESSION,
      workspace: WORKSPACE,
      revision: preview.revision,
      operationId: "op-1",
    });

    expect(result).toMatchObject({ status: "deleted", retainedArtifacts: 1 });
    expect(calls).toEqual([
      "begin:op-1",
      `release:${SESSION}`,
      "complete",
      `forget:${SESSION}`,
    ]);
    // 附件仍在，正文与独占附件已删。
    const remaining = await host.files.listSessionFiles!(SESSION);
    expect(remaining.map((file) => file.name)).toEqual(["chart-9f2.png"]);
  });

  it("revision 过期时不写任何东西", async () => {
    const result = await executeSessionDeletionWith(host, {
      sessionId: SESSION,
      workspace: WORKSPACE,
      revision: "stale",
      operationId: "op-2",
    });
    expect(result).toMatchObject({ status: "blocked", reason: "changed" });
    expect(calls).toEqual([]);
  });

  it("工作区身份不一致时拒绝（不能借用别的 workspace 的权限删）", async () => {
    await expect(
      previewSessionDeletionWith(host, {
        sessionId: SESSION,
        workspace: { workspacePath: "/work/other" },
      }),
    ).rejects.toThrow(/session-data\.identity-mismatch/);
  });

  it("已完成的会话再次执行直接返回 deleted，不重复走流程", async () => {
    deleted.add(SESSION as SessionId as never);
    const result = await executeSessionDeletionWith(host, {
      sessionId: SESSION,
      workspace: WORKSPACE,
      revision: "rev-deleted",
      operationId: "op-3",
    });
    expect(result.status).toBe("deleted");
    expect(calls).toEqual([]);
  });
});
