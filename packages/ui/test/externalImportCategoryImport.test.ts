import { describe, expect, it, vi } from "vitest";
import type {
  ExternalImportAutomationItem,
  ExternalImportCapabilityItem,
  ExternalImportMemoryItem,
  ExternalImportProjectItem,
} from "@quin/shared";
import { PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE } from "@quin/services";
import {
  buildAutomationCreatePayload,
  importExternalAutomations,
  importExternalCapabilities,
  importExternalMemory,
  importExternalProjects,
} from "@/settings/externalImportCategoryImport.js";

const NOW = new Date(2026, 11, 23, 10, 30, 0).getTime();

describe("外部导入落库编排", () => {
  it("项目：已登记的按路径键复用，不存在的跳过，新建走 reuseExistingRoot", async () => {
    const items: ExternalImportProjectItem[] = [
      { kind: "project", key: "d:/done", path: "D:/done", name: "done", exists: true },
      { kind: "project", key: "d:/new", path: "D:/new", name: "new", exists: true },
      { kind: "project", key: "d:/gone", path: "D:/gone", name: "gone", exists: false },
    ];
    const saveProject = vi.fn(async (input: { roots?: string[] }) => ({
      id: "p1",
      roots: (input.roots ?? []).map((rootPath) => ({ rootPath, position: 0, isPrimary: true })),
    }));
    const result = await importExternalProjects({
      items,
      projectService: {
        readProjects: async () => [
          { roots: [{ rootPath: "d:\\done\\", position: 0, isPrimary: true }] },
        ] as never,
        saveProject: saveProject as never,
      },
    });
    expect(result).toMatchObject({ imported: 2, created: 1, reused: 1, skipped: 1, failed: 0 });
    expect(saveProject).toHaveBeenCalledWith({ roots: ["D:/new"], reuseExistingRoot: true });
    expect(result.importedKeys).toEqual(["d:/done", "d:/new"]);
  });

  it("自动化：一次/间隔/每日按 Quin cron + scheduleRule 映射，创建后立刻暂停", async () => {
    const item: ExternalImportAutomationItem = {
      kind: "automation",
      key: "s1",
      title: "每天早上",
      prompt: "做总结",
      trigger: { kind: "daily", hour: 9, minute: 5 },
      workspacePath: "D:/other",
    };
    const payload = buildAutomationCreatePayload(item, {
      nowMs: NOW,
      workspacePath: "D:/current",
      workspaceOptions: [{ workspacePath: "D:/current", label: "current" }],
    });
    expect("skipReason" in payload).toBe(false);
    if ("skipReason" in payload) return;
    expect(payload.workspacePath).toBe("D:/current");
    expect(payload.create.cronExpr).toBe("5 9 * * *");
    expect(payload.create.scheduleRule).toMatchObject({ unit: "daily", interval: 1, hour: 9, minute: 5 });
    expect(payload.create.recurring).toBe(true);

    const once = buildAutomationCreatePayload(
      { ...item, trigger: { kind: "once", atMs: NOW + 3_600_000 } },
      { nowMs: NOW, workspacePath: "D:/current", workspaceOptions: [] },
    );
    if ("skipReason" in once) throw new Error("once 不应跳过");
    expect(once.create.recurring).toBe(false);
    expect(once.create.maxRuns).toBe(1);

    const interval = buildAutomationCreatePayload(
      { ...item, trigger: { kind: "interval", intervalMinutes: 5 } },
      { nowMs: NOW, workspacePath: "D:/current", workspaceOptions: [] },
    );
    if ("skipReason" in interval) throw new Error("interval 不应跳过");
    expect(interval.create.cronExpr).toBe("*/5 * * * *");
    expect(interval.create.scheduleRule).toMatchObject({ unit: "minute", interval: 5 });

    const expired = buildAutomationCreatePayload(
      { ...item, trigger: { kind: "once", atMs: NOW - 1 } },
      { nowMs: NOW, workspacePath: "D:/current", workspaceOptions: [] },
    );
    expect(expired).toEqual({ skipReason: "expired" });
  });

  it("自动化导入：create 后立即 setAutomationEnabled(false)，达到 20 上限的剩余条目计 skipped", async () => {
    const createAutomation = vi
      .fn()
      .mockResolvedValueOnce({ automationId: "a1" })
      .mockRejectedValueOnce(new Error("AUTOMATION_CREATE_LIMIT_REACHED"));
    const setAutomationEnabled = vi.fn(async () => undefined);
    const item: ExternalImportAutomationItem = {
      kind: "automation",
      key: "k1",
      title: "t",
      prompt: "p",
      trigger: { kind: "interval", intervalMinutes: 10 },
    };
    const result = await importExternalAutomations({
      items: [item, { ...item, key: "k2" }, { ...item, key: "k3" }],
      agentService: { createAutomation, setAutomationEnabled } as never,
      currentWorkspacePath: "D:/current",
      workspaceOptions: [{ workspacePath: "D:/current", label: "current" }],
      nowMs: NOW,
    });
    expect(createAutomation).toHaveBeenCalledTimes(2);
    expect(setAutomationEnabled).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      automationId: "a1",
      enabled: false,
    });
    expect(result).toMatchObject({ imported: 1, skipped: 2, failed: 0, importedKeys: ["k1"] });
  });

  it("自动化导入：暂停失败时按 failed 计数并补偿删除已创建任务", async () => {
    const createAutomation = vi.fn(async () => ({ automationId: "a9" }));
    const setAutomationEnabled = vi.fn(async () => {
      throw new Error("setAutomationEnabled 失败");
    });
    const deleteAutomation = vi.fn(async () => undefined);
    const item: ExternalImportAutomationItem = {
      kind: "automation",
      key: "k-fail",
      title: "t",
      prompt: "p",
      trigger: { kind: "interval", intervalMinutes: 10 },
    };
    const result = await importExternalAutomations({
      items: [item],
      agentService: { createAutomation, setAutomationEnabled, deleteAutomation } as never,
      currentWorkspacePath: "D:/current",
      currentWorkspaceIdentity: "wid-1",
      workspaceOptions: [{ workspacePath: "D:/current", label: "current" }],
      nowMs: NOW,
    });
    expect(deleteAutomation).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      workspaceIdentity: "wid-1",
      automationId: "a9",
    });
    expect(result).toMatchObject({ imported: 0, skipped: 0, failed: 1, importedKeys: [] });
  });

  it("自动化导入：补偿删除本身失败也仍计入 failed", async () => {
    const createAutomation = vi.fn(async () => ({ automationId: "a10" }));
    const setAutomationEnabled = vi.fn(async () => {
      throw new Error("暂停失败");
    });
    const deleteAutomation = vi.fn(async () => {
      throw new Error("删除也失败");
    });
    const item: ExternalImportAutomationItem = {
      kind: "automation",
      key: "k-fail-2",
      title: "t",
      prompt: "p",
      trigger: { kind: "interval", intervalMinutes: 10 },
    };
    const result = await importExternalAutomations({
      items: [item],
      agentService: { createAutomation, setAutomationEnabled, deleteAutomation } as never,
      currentWorkspacePath: "D:/current",
      workspaceOptions: [{ workspacePath: "D:/current", label: "current" }],
      nowMs: NOW,
    });
    expect(deleteAutomation).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      automationId: "a10",
    });
    expect(result).toMatchObject({ imported: 0, skipped: 0, failed: 1, importedKeys: [] });
  });

  it("记忆：全局先加载再追加保存；项目记忆走 importProjectMemoryFile 新建，已存在跳过、其它失败", async () => {
    const loadMemory = vi.fn(async () => ({ memory: { content: "旧内容", enabled: true } }));
    const saveMemory = vi.fn(async () => undefined);
    const importProjectMemoryFile = vi.fn(
      async (params: { fileName: string }): Promise<{ created: true; updatedAt: number }> => {
        if (params.fileName === "exists.md") {
          throw Object.assign(new Error("Project Memory file already exists: exists.md"), {
            code: PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE,
          });
        }
        if (params.fileName === "boom.md") {
          throw new Error("磁盘写入失败");
        }
        return { created: true, updatedAt: 123 };
      },
    );
    const items: ExternalImportMemoryItem[] = [
      { kind: "memory", key: "g1", title: "全局", scope: "global", fileName: "a.md", content: "新事实" },
      {
        kind: "memory",
        key: "p1",
        title: "项目",
        scope: "project",
        workspacePath: "D:/w",
        workspaceId: "w-0123456789abcdef",
        fileName: "fact.md",
        content: "---\nmetadata:\n  type: project\n---\n正文",
      },
      {
        kind: "memory",
        key: "p2",
        title: "已有",
        scope: "project",
        workspaceId: "w-0123456789abcdef",
        fileName: "exists.md",
        content: "x",
      },
      {
        kind: "memory",
        key: "p3",
        title: "失败项",
        scope: "project",
        workspaceId: "w-0123456789abcdef",
        fileName: "boom.md",
        content: "x",
      },
    ];
    const result = await importExternalMemory({
      items,
      currentWorkspacePath: "D:/current",
      memoryService: {
        loadMemory,
        saveMemory,
        importProjectMemoryFile,
      } as never,
    });
    expect(saveMemory).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      agentId: "claude",
      config: { content: "旧内容\n\n## 全局\n\n新事实", enabled: true },
    });
    expect(importProjectMemoryFile).toHaveBeenCalledWith({
      workspaceId: "w-0123456789abcdef",
      fileName: "fact.md",
      content: "---\nmetadata:\n  type: project\n---\n正文",
    });
    expect(importProjectMemoryFile).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({
      imported: 2,
      skipped: 1,
      failed: 1,
      importedKeys: ["g1", "p1"],
    });
  });

  it("记忆：底层 EEXIST 也按已存在计入 skipped", async () => {
    const importProjectMemoryFile = vi.fn(async () => {
      throw Object.assign(new Error("file exists"), { code: "EEXIST" });
    });
    const result = await importExternalMemory({
      items: [
        {
          kind: "memory",
          key: "p1",
          title: "重复",
          scope: "project",
          workspaceId: "w-0123456789abcdef",
          fileName: "fact.md",
          content: "x",
        },
      ],
      currentWorkspacePath: "D:/current",
      memoryService: {
        loadMemory: vi.fn(),
        saveMemory: vi.fn(),
        importProjectMemoryFile,
      } as never,
    });
    expect(result).toMatchObject({ imported: 0, skipped: 1, failed: 0, importedKeys: [] });
  });

  it("能力：按 agent+category 分组调用 importSelected(copy)，逐条按状态计 imported/skipped/failed 并透传 workspaceIdentity", async () => {
    const importSelected = vi.fn(async () => ({
      successCount: 1,
      skippedCount: 1,
      failedCount: 1,
      taskResults: [
        {
          agent: "codexCli",
          category: "skills",
          status: "success",
          importedCount: 1,
          skippedCount: 1,
          failedCount: 1,
          skillResults: [
            { name: "skill-a", path: "/r/skills/skill-a", sourceScope: "global", status: "imported" },
            { name: "skill-b", path: "/r/skills/skill-b", sourceScope: "global", status: "skipped", skipReason: "targetExists" },
            { name: "skill-c", path: "/r/skills/skill-c", sourceScope: "global", status: "failed" },
          ],
        },
      ],
    }));
    const items: ExternalImportCapabilityItem[] = [
      {
        kind: "capability",
        key: "k1",
        capabilityKind: "skill",
        name: "skill-a",
        sourcePath: "/r/skills/skill-a",
        sourceScope: "global",
        syncAgent: "codexCli",
        targetScope: "global",
      },
      {
        kind: "capability",
        key: "k2",
        capabilityKind: "skill",
        name: "skill-b",
        sourcePath: "/r/skills/skill-b",
        sourceScope: "global",
        syncAgent: "codexCli",
        targetScope: "global",
      },
      {
        kind: "capability",
        key: "k3",
        capabilityKind: "skill",
        name: "skill-c",
        sourcePath: "/r/skills/skill-c",
        sourceScope: "global",
        syncAgent: "codexCli",
        targetScope: "global",
      },
    ];
    const result = await importExternalCapabilities({
      items,
      workspacePath: "D:/current",
      workspaceIdentity: "wid-1",
      settingsSyncService: { importSelected } as never,
    });
    expect(importSelected).toHaveBeenCalledWith({
      workspacePath: "D:/current",
      workspaceIdentity: "wid-1",
      selections: [
        {
          agent: "codexCli",
          category: "skills",
          sourceScope: "global",
          targetScope: "global",
          importMode: "copy",
          skillPaths: ["/r/skills/skill-a", "/r/skills/skill-b", "/r/skills/skill-c"],
        },
      ],
    });
    expect(result.importedKeys).toEqual(["k1"]);
    expect(result).toMatchObject({ imported: 1, skipped: 1, failed: 1 });
  });
});
