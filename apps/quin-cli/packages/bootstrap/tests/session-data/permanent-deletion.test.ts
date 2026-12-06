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
  previewSessionDeletionsWith,
} from "../../src/quin-protocol/session-data/permanent-deletion.js";
import {
  v4SessionDeletionPreviewBatchParamsSchema,
  v4SessionDeletionPreviewBatchResultSchema,
} from "@quin/shared/quin-protocol-v4";

const SESSION = "sess_alpha";
const WORKSPACE = { workspacePath: "/work/project" };

describe("session-data/permanent-deletion", () => {
  let root: string;
  let calls: string[];
  let host: SessionDeletionHost;
  let deleted: Set<string>;
  let scans: Array<{ sessionId: string; scanArtifactReferences?: boolean }>;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "quin-permanent-deletion-"));
    calls = [];
    deleted = new Set<string>();
    scans = [];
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
    const snapshotFor = (sessionId: string) =>
      deleted.has(sessionId) || sessionId !== SESSION
        ? {
            revision: `rev-${sessionId}`,
            sessionIds: [],
            forks: [],
            references: [],
            foreignRuntime: false,
            localRuntimeIds: [],
            pendingWork: false,
            deleting: false,
            completed: deleted.has(sessionId),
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
          };
    host = {
      store: {
        // 批量接口：结果按入参顺序，测试里记录每次调用的扫描判定。
        inspectSessionDeletions: async (targets) => {
          scans.push(...targets);
          return targets.map((target) => snapshotFor(target.sessionId));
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

  it("批量预检参数严格校验：至少 1 项、拒绝多余字段与非法会话 ID", () => {
    const parse = (value: unknown) => v4SessionDeletionPreviewBatchParamsSchema.safeParse(value);
    expect(parse({ items: [{ sessionId: SESSION, workspace: WORKSPACE }] }).success).toBe(true);
    expect(parse({ items: [] }).success).toBe(false);
    expect(parse({ items: [{ sessionId: SESSION, workspace: WORKSPACE }], extra: 1 }).success).toBe(
      false,
    );
    expect(parse({ items: [{ sessionId: "../x", workspace: WORKSPACE }] }).success).toBe(false);
  });

  it("批量结果按顺序返回，单项身份不一致只记该项错误", async () => {
    const batch = await previewSessionDeletionsWith(host, {
      items: [
        { sessionId: SESSION, workspace: WORKSPACE },
        { sessionId: SESSION, workspace: { workspacePath: "/work/other" } },
        { sessionId: "sess_ghost", workspace: WORKSPACE },
      ],
    });
    expect(v4SessionDeletionPreviewBatchResultSchema.parse(batch)).toEqual(batch);
    const single = await previewSessionDeletionWith(host, {
      sessionId: SESSION,
      workspace: WORKSPACE,
    });
    expect(batch.results[0]).toEqual({ preview: single });
    expect(batch.results[1]).toEqual({ error: { code: "session-data.identity-mismatch" } });
    // 会话不存在：单项预检给出 not-found，不被批量路径吞掉。
    expect(batch.results[2]).toMatchObject({ preview: { blockedReason: "not-found" } });
  });

  it("只有含产物文件的根才重查一轮引用；无产物根整批跳过引用扫描", async () => {
    await previewSessionDeletionsWith(host, {
      items: [
        { sessionId: SESSION, workspace: WORKSPACE },
        { sessionId: "sess_empty", workspace: WORKSPACE },
      ],
    });
    expect(scans).toEqual([
      { sessionId: SESSION, scanArtifactReferences: false },
      { sessionId: "sess_empty", scanArtifactReferences: false },
      { sessionId: SESSION, scanArtifactReferences: true },
    ]);
  });

  it("批量预检的中途存储异常只拖累同批失败的那个根（整批失败时逐根重查）", async () => {
    const healthy = host.store.inspectSessionDeletions;
    host.store = {
      ...host.store,
      inspectSessionDeletions: async (targets) => {
        if (targets.some((target) => target.sessionId === "sess_broken"))
          throw new Error("session-data.changed");
        return healthy(targets);
      },
    };
    const batch = await previewSessionDeletionsWith(host, {
      items: [
        { sessionId: SESSION, workspace: WORKSPACE },
        { sessionId: "sess_broken", workspace: WORKSPACE },
      ],
    });
    expect(batch.results[0]).toHaveProperty("preview.sessionId", SESSION);
    expect(batch.results[1]).toEqual({ error: { code: "session-data.changed" } });
  });
});
