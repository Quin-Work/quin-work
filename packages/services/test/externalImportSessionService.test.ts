/**
 * 通用「导入会话」落库通道单测。
 *
 * 这里验证的是**来源无关**的那一半：确定性 taskId、清洗后的 snapshot、task index 行的
 * 迁移来源/时间戳，以及"目标工作区不存在"与"同一批里重复"这两类如实跳过。
 */
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExternalImportedSession, QuinTaskMeta } from "@quin/shared";
import { afterEach, describe, expect, it, vi } from "vitest";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  delete process.env.QUIN_DATA_BASE_DIR;
  vi.doUnmock("node:os");
  await new Promise((resolve) => setTimeout(resolve, 50));
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        // Windows 上偶发句柄未释放，忽略即可。
      }
    }
  }
});

function buildSession(overrides: Partial<ExternalImportedSession> = {}): ExternalImportedSession {
  return {
    sourceId: "kimi-code",
    sessionId: "session-demo",
    workspacePath: "placeholder",
    sourcePath: "/origin/wire.jsonl",
    title: "来源会话标题",
    createdAt: 1_767_323_045_000,
    updatedAt: 1_767_323_103_000,
    messages: [
      { role: "user", content: "第一句", timestamp: 1_767_323_046_000 },
      { role: "assistant", content: "第一条回复", timestamp: 1_767_323_047_000 },
    ],
    ...overrides,
  };
}

async function loadModules() {
  vi.resetModules();
  const { TaskIndexRepo } = await import("#src/session/taskIndexRepo.js");
  const { buildImportedExternalTaskFile, buildImportedExternalTaskId } = await import(
    "#src/session/external-import/buildImportedExternalTaskFile.js"
  );
  const { importExternalSessions } = await import(
    "#src/session/external-import/externalImportSessionService.js"
  );
  const { getLegacyTaskSessionSnapshotPath } = await import("#src/paths.js");
  return {
    TaskIndexRepo,
    buildImportedExternalTaskFile,
    buildImportedExternalTaskId,
    importExternalSessions,
    getLegacyTaskSessionSnapshotPath,
  };
}

describe("外部来源会话落库通道", () => {
  it("taskId 由「来源 + 目标工作区 + 来源会话 id」确定，重复导入命中同一条", async () => {
    process.env.QUIN_DATA_BASE_DIR = makeTempDir("quin-external-import-data-");
    const { buildImportedExternalTaskFile, buildImportedExternalTaskId } = await loadModules();

    const workspacePath = makeTempDir("quin-external-import-ws-");
    const first = buildImportedExternalTaskId("kimi-code", workspacePath, "session-demo");
    const second = buildImportedExternalTaskId("kimi-code", workspacePath, "session-demo");
    const otherSource = buildImportedExternalTaskId("codex", workspacePath, "session-demo");

    expect(first).toBe(second);
    expect(first).not.toBe(otherSource);
    expect(first.startsWith("kimi-code-import-")).toBe(true);

    const sessionFile = buildImportedExternalTaskFile(buildSession({ workspacePath }));
    expect(sessionFile.meta).toMatchObject({
      taskId: first,
      migrationSource: "kimiCode",
      workspacePath,
      status: "completed",
      createdAt: 1_767_323_045_000,
      updatedAt: 1_767_323_103_000,
    });
    // 来源端运行态不进 Quin snapshot；正文与迁移来源标记保留。
    expect(sessionFile.meta).not.toHaveProperty("mode");
    expect(sessionFile.meta).not.toHaveProperty("model");
    expect(sessionFile.meta).not.toHaveProperty("provider");
    expect(sessionFile.messages).toHaveLength(2);
  });

  it("落库后 task index 带上迁移来源与来源会话的真实时间戳", async () => {
    process.env.QUIN_DATA_BASE_DIR = makeTempDir("quin-external-import-data-");
    const { TaskIndexRepo, importExternalSessions, getLegacyTaskSessionSnapshotPath } =
      await loadModules();

    const workspacePath = makeTempDir("quin-external-import-ws-");
    const session = buildSession({ workspacePath });
    const repo = new TaskIndexRepo();
    const importedTaskIds: string[] = [];

    const report = await importExternalSessions({
      taskIndexRepo: repo,
      sessions: [session],
      workspacePath,
      workspaceIdentity: "identity-demo",
      createImportedSession: async (item): Promise<QuinTaskMeta> => ({
        taskId: (await import("#src/session/external-import/buildImportedExternalTaskFile.js"))
          .buildImportedExternalTaskId(item.sourceId, item.workspacePath, item.sessionId),
        traceId: "trace-demo",
        title: "占位",
        workspacePath: item.workspacePath,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        mode: "default",
        status: "completed",
      }),
      onTaskImported: (meta) => importedTaskIds.push(meta.taskId),
    });

    expect(report.failed).toEqual([]);
    expect(report.skipped).toEqual([]);
    expect(report.imported).toHaveLength(1);
    expect(importedTaskIds).toEqual([report.imported[0]?.taskId]);

    const taskId = report.imported[0]?.taskId ?? "";
    expect(
      existsSync(getLegacyTaskSessionSnapshotPath(workspacePath, taskId, "identity-demo")),
    ).toBe(true);

    const listed = await repo.listTaskMetas({ workspacePath, workspaceIdentity: "identity-demo" });
    expect(listed).toEqual([
      expect.objectContaining({
        taskId,
        migrationSource: "kimiCode",
        createdAt: 1_767_323_045_000,
        updatedAt: 1_767_323_103_000,
      }),
    ]);
  });

  it("会话落到它的目标工作区，而不是用户当前所在的 workspace", async () => {
    process.env.QUIN_DATA_BASE_DIR = makeTempDir("quin-external-import-data-");
    const { TaskIndexRepo, importExternalSessions } = await loadModules();

    const currentWorkspace = makeTempDir("quin-external-import-current-");
    const targetWorkspace = makeTempDir("quin-external-import-target-");
    const repo = new TaskIndexRepo();

    // 用户是在 current 里点的「从应用导入」，但这条会话的原路径匹配到了 target。
    const report = await importExternalSessions({
      taskIndexRepo: repo,
      sessions: [buildSession({ workspacePath: targetWorkspace })],
      workspacePath: currentWorkspace,
      workspaceIdentity: "identity-current",
      createImportedSession: async (item): Promise<QuinTaskMeta> => ({
        taskId: (await import("#src/session/external-import/buildImportedExternalTaskFile.js"))
          .buildImportedExternalTaskId(item.sourceId, item.workspacePath, item.sessionId),
        traceId: "trace-demo",
        title: "占位",
        workspacePath: item.workspacePath,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        mode: "default",
        status: "completed",
      }),
      onTaskImported: () => {},
    });

    expect(report.imported).toHaveLength(1);
    // 关键：只出现在目标工作区的列表里，不会因为"用户当时开着 current"就落到 current。
    expect(
      await repo.listTaskMetas({
        workspacePath: currentWorkspace,
        workspaceIdentity: "identity-current",
      }),
    ).toEqual([]);
    expect(await repo.listTaskMetas({ workspacePath: targetWorkspace })).toEqual([
      expect.objectContaining({ taskId: report.imported[0]?.taskId }),
    ]);
  });

  it("导入后补齐 CLI 事实并归入同根项目，任务进入项目树", async () => {
    process.env.QUIN_DATA_BASE_DIR = makeTempDir("quin-external-import-project-");
    const { TaskIndexRepo, buildImportedExternalTaskId, importExternalSessions } =
      await loadModules();
    const workspacePath = makeTempDir("quin-external-import-project-ws-");
    const repo = new TaskIndexRepo();
    await repo.ensureReady();
    const database = await repo.getOrganizationDatabase();
    const backupDirectory = makeTempDir("quin-external-import-project-backup-");
    const { projectStorage } = await import("#src/project-storage/index.js");
    await projectStorage.migrate(database, {
      hostId: "local",
      backupDirectories: [backupDirectory],
    });
    const project = projectStorage
      .repository(database, "local")
      .saveProject({ roots: [workspacePath], reuseExistingRoot: true });

    const report = await importExternalSessions({
      taskIndexRepo: repo,
      sessions: [buildSession({ workspacePath })],
      createImportedSession: async (item) => ({
        taskId: buildImportedExternalTaskId(item.sourceId, item.workspacePath, item.sessionId),
        traceId: "trace-demo",
        title: item.title ?? "导入任务",
        workspacePath: item.workspacePath,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        mode: "default",
        provider: "glm",
        status: "completed",
      }),
      onTaskImported: () => {},
    });
    expect(report.failed).toEqual([]);
    expect(report.imported).toHaveLength(1);

    const tree = (await repo.getProjectRepository()).readTree();
    expect(tree.tasks).toEqual([
      expect.objectContaining({
        taskId: report.imported[0]?.taskId,
        projectId: project.id,
        title: "来源会话标题",
      }),
    ]);
  });

  it("目标工作区不存在与同批重复都如实进 skipped，而不是假装导入成功", async () => {
    process.env.QUIN_DATA_BASE_DIR = makeTempDir("quin-external-import-data-");
    const { TaskIndexRepo, importExternalSessions } = await loadModules();

    const missingWorkspace = join(tmpdir(), "quin-external-import-missing-workspace");
    const repo = new TaskIndexRepo();

    const report = await importExternalSessions({
      taskIndexRepo: repo,
      sessions: [
        buildSession({ sessionId: "session-a", workspacePath: missingWorkspace }),
        // 同一批里同一条来源会话出现两次：第二次不该再落一遍索引行。
        buildSession({ sessionId: "session-a", workspacePath: missingWorkspace }),
      ],
      onTaskImported: () => {
        throw new Error("不应有任务落库");
      },
    });

    expect(report.imported).toEqual([]);
    expect(report.skipped).toEqual([
      expect.objectContaining({ sessionId: "session-a", reason: "workspace_path_missing" }),
      expect.objectContaining({ sessionId: "session-a", reason: "duplicate_in_batch" }),
    ]);
  });

  it("没有 createImportedSession 时退回 legacy snapshot 落库路径", async () => {
    process.env.QUIN_DATA_BASE_DIR = makeTempDir("quin-external-import-data-");
    const { TaskIndexRepo, importExternalSessions, getLegacyTaskSessionSnapshotPath } =
      await loadModules();

    const workspacePath = makeTempDir("quin-external-import-ws-");
    const repo = new TaskIndexRepo();
    const report = await importExternalSessions({
      taskIndexRepo: repo,
      sessions: [buildSession({ workspacePath })],
      onTaskImported: () => {},
    });

    expect(report.imported).toHaveLength(1);
    const taskId = report.imported[0]?.taskId ?? "";
    const snapshotPath = getLegacyTaskSessionSnapshotPath(workspacePath, taskId);
    const persisted = JSON.parse(readFileSync(snapshotPath, "utf-8")) as {
      meta: { migrationSource?: string };
      messages: unknown[];
    };
    expect(persisted.meta.migrationSource).toBe("kimiCode");
    expect(persisted.messages).toHaveLength(2);
  });

  it("同一工作区的不同路径写法（尾部斜杠/重复斜杠）生成相同 taskId", async () => {
    const { buildImportedExternalTaskId } = await loadModules();
    const workspacePath = makeTempDir("quin-external-import-normalize-");
    const variant = `${workspacePath}${workspacePath.includes("\\") ? "\\" : "/"}.${workspacePath.includes("\\") ? "\\" : "/"}`;
    expect(buildImportedExternalTaskId("qoder", workspacePath, "session-a")).toBe(
      buildImportedExternalTaskId("qoder", variant, "session-a"),
    );
    if (process.platform === "win32") {
      expect(buildImportedExternalTaskId("qoder", workspacePath, "session-a")).toBe(
        buildImportedExternalTaskId("qoder", workspacePath.toUpperCase(), "session-a"),
      );
    }
  });
});
