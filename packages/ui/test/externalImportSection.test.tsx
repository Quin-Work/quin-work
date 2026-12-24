// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExternalImportInspectResult, ExternalImportSourceStatus } from "@quin/shared";

const mocks = vi.hoisted(() => ({
  inspect: vi.fn(),
  scanSessions: vi.fn(async () => ({ candidates: [] })),
  run: vi.fn(async () => ({ sessionItems: [], skipped: [], errors: [] })),
  scanCategory: vi.fn(),
  commitCategory: vi.fn(async () => ({ committed: 1 })),
  saveProject: vi.fn(async () => ({ id: "p1" })),
  readProjects: vi.fn(async () => []),
  importExternalSessions: vi.fn(async () => ({ imported: [], skipped: [], failed: [] })),
  loadMemory: vi.fn(async () => ({ memory: { content: "" } })),
  saveMemory: vi.fn(async () => undefined),
  importProjectMemoryFile: vi.fn(async () => undefined),
  importSelected: vi.fn(async () => ({
    taskResults: [{ skillResults: [{ path: "/src/skill", status: "imported" }] }],
  })),
}));

vi.mock("@/hooks/usePlatform.js", () => ({
  usePlatform: () => ({ externalImport: mocks }),
  useOptionalPlatform: () => ({ externalImport: mocks }),
}));
vi.mock("@/hooks/useAutomationProjectOptions.js", () => ({
  useAutomationProjectOptions: () => [{ workspacePath: "D:\\ws", label: "ws" }],
}));
vi.mock("@/project-sidebar/ProjectDirectoryProvider.js", () => ({
  useOptionalProjectSelectionDirectory: () => null,
}));
vi.mock("@/hooks/useWorkspaceServices.js", () => ({
  useBaseWorkspaceServices: () => ({
    quinTaskService: { importExternalSessions: mocks.importExternalSessions },
    projectService: { readProjects: mocks.readProjects, saveProject: mocks.saveProject },
    memoryService: {
      loadMemory: mocks.loadMemory,
      saveMemory: mocks.saveMemory,
      importProjectMemoryFile: mocks.importProjectMemoryFile,
    },
    settingsSyncService: { importSelected: mocks.importSelected },
  }),
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));

import { ExternalImportSection } from "@/settings/ExternalImportSection.js";

const memoryItem = {
  kind: "memory" as const,
  key: "memory:global:note",
  title: "导入笔记",
  scope: "global" as const,
  fileName: "note.md",
  content: "笔记正文",
};

const capabilityItem = {
  kind: "capability" as const,
  key: "capability:skill:s1",
  capabilityKind: "skill" as const,
  name: "s1",
  sourcePath: "/src/skill",
  sourceScope: "global" as const,
  syncAgent: "claude-code" as const,
  targetScope: "global" as const,
};

const reasonixSource: ExternalImportSourceStatus = {
  id: "reasonix",
  detected: true,
  sourceDir: "/home/.reasonix",
  sessions: { supported: true, found: true, count: 0 },
  categories: {
    sessions: { supported: true, total: 0 },
    projects: { supported: true, total: 1 },
    automations: { supported: false, reason: "notSupported", total: 0 },
    memory: { supported: true, total: 1 },
    capabilities: { supported: false, reason: "notSupported", total: 0 },
  },
};
const inspectResult: ExternalImportInspectResult = { sources: [reasonixSource] };

beforeAll(() => {
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Object.defineProperties(HTMLElement.prototype, {
    hasPointerCapture: { configurable: true, value: () => false },
    releasePointerCapture: { configurable: true, value: () => {} },
    scrollIntoView: { configurable: true, value: () => {} },
    setPointerCapture: { configurable: true, value: () => {} },
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.inspect.mockResolvedValue(inspectResult);
  mocks.scanCategory.mockResolvedValue({
    sourceId: "reasonix",
    category: "memory",
    supported: true,
    items: [memoryItem],
    skipped: 0,
  });
});

afterEach(() => cleanup());

describe("数据导入页多类目交互", () => {
  it("默认折叠；展开后不显示「项目」类目；导入记忆后调用 saveMemory 与 commitCategory 并展示完成态", async () => {
    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    // 默认折叠：看不到类目
    expect(screen.queryByText("externalImport.category.memory")).toBeNull();
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(screen.getByText("externalImport.category.memory")).toBeTruthy());
    // 「项目」类目不再展示，且不会因为它被勾选而触发扫描
    expect(screen.queryByText("externalImport.category.projects")).toBeNull();
    expect(
      mocks.scanCategory.mock.calls.some(
        ([request]: [{ category?: string }]) => request.category === "projects",
      ),
    ).toBe(false);
    // 展开时对已勾选且 total>0 的 memory 扫描
    await waitFor(() =>
      expect(mocks.scanCategory).toHaveBeenCalledWith({
        sourceId: "reasonix",
        category: "memory",
        workspacePath: "D:\\ws",
      }),
    );
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() => expect(mocks.saveMemory).toHaveBeenCalled());
    await waitFor(() =>
      expect(mocks.commitCategory).toHaveBeenCalledWith({
        sourceId: "reasonix",
        category: "memory",
        keys: ["memory:global:note"],
      }),
    );
    await waitFor(() => expect(screen.getByText("externalImport.category.done")).toBeTruthy());
  });

  it("重新检测清空完成态并重新拉取检测结果", async () => {
    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(screen.getByText("externalImport.category.memory")).toBeTruthy());
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() => expect(screen.getByText("externalImport.category.done")).toBeTruthy());
    mocks.inspect.mockClear();
    fireEvent.click(screen.getByText("externalImport.redetect").closest("button")!);
    await waitFor(() => expect(mocks.inspect).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("externalImport.category.done")).toBeNull());
  });

  it("重新检测后来源收起，再次展开会重新扫描且完成态已清空", async () => {
    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(1));
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() => expect(screen.getByText("externalImport.category.done")).toBeTruthy());
    // 导入成功后的重扫算第 2 次调用
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(2));
    mocks.scanCategory.mockClear();
    fireEvent.click(screen.getByText("externalImport.redetect").closest("button")!);
    await waitFor(() => expect(screen.queryByText("externalImport.category.done")).toBeNull());
    // 重新检测会收起所有来源：展开面板里的类目不可见
    expect(screen.queryByText("externalImport.category.memory")).toBeNull();
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(screen.getByText("externalImport.category.memory")).toBeTruthy());
    // 再次展开触发全新扫描，且不再显示旧的完成态
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("externalImport.category.done")).toBeNull();
  });

  it("导入成功后重扫剩余条目，可继续导入直到没有剩余", async () => {
    const source: ExternalImportSourceStatus = {
      ...reasonixSource,
      categories: { ...reasonixSource.categories, memory: { supported: true, total: 3 } },
    };
    const memoryItemAt = (index: number) => ({
      ...memoryItem,
      key: `memory:global:note${index}`,
      title: `笔记${index}`,
      fileName: `note${index}.md`,
    });
    mocks.inspect.mockResolvedValue({ sources: [source] });
    mocks.scanCategory
      .mockResolvedValueOnce({
        sourceId: "reasonix", category: "memory", supported: true, skipped: 0,
        items: [memoryItemAt(1), memoryItemAt(2)],
      })
      .mockResolvedValueOnce({
        sourceId: "reasonix", category: "memory", supported: true, skipped: 0,
        items: [memoryItemAt(3)],
      })
      .mockResolvedValueOnce({
        sourceId: "reasonix", category: "memory", supported: true, skipped: 0, items: [],
      });
    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(1));
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    // 首批导入后已重扫剩余 1 条：完成态保留且可继续导入
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(importButton.disabled).toBe(false));
    expect(screen.getByText("externalImport.category.done")).toBeTruthy();
    fireEvent.click(importButton);
    // 剩余也导入完：重扫返回空，扫描结果/态被清掉，完成态保留
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(importButton.disabled).toBe(true));
    expect(screen.getByText("externalImport.category.done")).toBeTruthy();
    expect(mocks.commitCategory).toHaveBeenCalledTimes(2);
  });

  it("scanCategory 被拒绝时进入 scanFailed 态，而不是按 0 条成功渲染", async () => {
    mocks.scanCategory.mockRejectedValueOnce(new Error("scan boom"));
    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText("externalImport.category.scanFailed")).toBeTruthy(),
    );
  });

  it("切换工作区后重新检测，并把新的 workspacePath 传给 inspect", async () => {
    const { rerender } = render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(mocks.inspect).toHaveBeenCalledWith({ workspacePath: "D:\\ws" }));
    mocks.inspect.mockClear();
    rerender(<ExternalImportSection workspacePath={"D:\\other"} />);
    await waitFor(() => expect(mocks.inspect).toHaveBeenCalledWith({ workspacePath: "D:\\other" }));
  });

  it("导入时即时扫描失败计入失败报告，而不是报「已导入 0 项」", async () => {
    const source: ExternalImportSourceStatus = {
      ...reasonixSource,
      sessions: { supported: true, found: true, count: 1 },
      categories: {
        ...reasonixSource.categories,
        sessions: { supported: true, total: 1 },
        memory: { supported: true, total: 1 },
      },
    };
    mocks.inspect.mockResolvedValue({ sources: [source] });
    // 会话类目扫描就绪让来源按钮可点；记忆类目展开时与导入时扫描均失败。
    mocks.scanSessions.mockResolvedValueOnce({
      candidates: [
        {
          sourceId: "reasonix", sessionId: "s1", workspacePath: "D:\\ws", sourcePath: "/home/.reasonix/s1",
          createdAt: 1, updatedAt: 2, messageCount: 1,
        },
      ],
    });
    mocks.scanCategory.mockRejectedValue(new Error("scan boom"));
    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() =>
      expect(screen.getByText(/externalImport\.report\.errors/)).toBeTruthy(),
    );
    expect(screen.queryByText(/externalImport\.report\.importedItems/)).toBeNull();
  });

  it("导入会话前按来源工作目录幂等登记项目，并把会话目标指向该项目", async () => {
    const source: ExternalImportSourceStatus = {
      ...reasonixSource,
      sessions: { supported: true, found: true, count: 1 },
      categories: {
        ...reasonixSource.categories,
        sessions: { supported: true, total: 1 },
        memory: { supported: false, reason: "notSupported", total: 0 },
      },
    };
    mocks.inspect.mockResolvedValue({ sources: [source] });
    mocks.scanSessions.mockResolvedValueOnce({
      candidates: [
        {
          sourceId: "reasonix", sessionId: "s1", workspacePath: "D:/new-proj",
          sourcePath: "/home/.reasonix/s1", createdAt: 1, updatedAt: 2, messageCount: 2,
        },
      ],
    });
    mocks.saveProject.mockResolvedValueOnce({ id: "p1", roots: [{ rootPath: "D:/new-proj" }] });
    mocks.run.mockResolvedValueOnce({ sessionItems: [], skipped: [], errors: [] });

    render(<ExternalImportSection workspacePath={"D:/ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);
    await waitFor(() =>
      expect(mocks.saveProject).toHaveBeenCalledWith({ roots: ["D:/new-proj"], reuseExistingRoot: true }),
    );
    await waitFor(() =>
      expect(mocks.run).toHaveBeenCalledWith(
        expect.objectContaining({
          sessionTargets: [{ sessionId: "s1", workspacePath: "D:/new-proj" }],
        }),
      ),
    );
  });

  it("commitCategory 抛错不中断后续类目，仍保留完成态与导入计数", async () => {
    const source: ExternalImportSourceStatus = {
      ...reasonixSource,
      categories: {
        ...reasonixSource.categories,
        memory: { supported: true, total: 1 },
        capabilities: { supported: true, total: 1 },
      },
    };
    mocks.inspect.mockResolvedValue({ sources: [source] });
    mocks.scanCategory.mockImplementation(async ({ sourceId, category }: { sourceId: string; category: string }) => ({
      sourceId,
      category,
      supported: true,
      items: category === "memory" ? [memoryItem] : category === "capabilities" ? [capabilityItem] : [],
      skipped: 0,
    }));
    // 第一个类目提交台账失败：不得中断整批，且不得吞掉已落库的完成态与计数。
    mocks.commitCategory.mockRejectedValueOnce(new Error("台账写盘失败"));

    render(<ExternalImportSection workspacePath={"D:\\ws"} />);
    await waitFor(() => expect(screen.getByText("externalImport.source.reasonix")).toBeTruthy());
    fireEvent.click(screen.getByText("externalImport.source.reasonix").closest("button")!);
    await waitFor(() => expect(screen.getByText("externalImport.category.capabilities")).toBeTruthy());
    // 展开后 memory 与 capabilities 均触发首次扫描
    await waitFor(() => expect(mocks.scanCategory).toHaveBeenCalledTimes(2));
    const importButton = screen.getAllByText("externalImport.import")[0]!.closest("button")!;
    await waitFor(() => expect(importButton.disabled).toBe(false));
    fireEvent.click(importButton);

    // memory 提交失败后仍处理 capabilities：两个类目都保存并各提交一次
    await waitFor(() => expect(mocks.commitCategory).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(mocks.saveMemory).toHaveBeenCalled());
    expect(mocks.importSelected).toHaveBeenCalled();
    await waitFor(() => expect(screen.getAllByText("externalImport.category.done")).toHaveLength(2));
    expect(screen.getByText(/externalImport\.report\.importedItems/)).toBeTruthy();
    expect(screen.queryByText("externalImport.report.failed")).toBeNull();
  });
});
