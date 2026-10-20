// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import {
  LIBRARY_AI_EDIT_EVENT,
  LIBRARY_BATCH_ADD_TO_TASK_EVENT,
  LIBRARY_VISUALIZE_EVENT,
  buildLibraryAiEditPrompt,
  buildLibraryBatchPrompt,
  buildLibraryFolderPrompt,
  buildLibraryVisualizePrompt,
  createTaskFromLibraryBatch,
  dispatchLibraryAiEdit,
  dispatchLibraryBatchAddToTask,
  dispatchLibraryVisualize,
} from "@/library/libraryTaskBridge.js";

describe("library batch add-to-task bridge", () => {
  it("派发多选条目事件，并带 preventDefault ack 语义", () => {
    const listener = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener(LIBRARY_BATCH_ADD_TO_TASK_EVENT, listener, { once: true });

    const payload = {
      entries: [
        { entryId: "itm_a", name: "a.md" },
        { entryId: "itm_b", name: "b.txt" },
      ],
    };
    expect(dispatchLibraryBatchAddToTask(payload)).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
    const detail = (listener.mock.calls[0]![0] as CustomEvent).detail;
    expect(detail).toEqual(payload);
    expect(detail.entries).toHaveLength(2);
    expect(detail.entries.map((entry: { entryId: string }) => entry.entryId)).toEqual([
      "itm_a",
      "itm_b",
    ]);
  });

  it("派发 AI 编辑事件并生成带选区与指令的 prompt", () => {
    const listener = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener(LIBRARY_AI_EDIT_EVENT, listener, { once: true });

    const payload = {
      entryId: "itm_a",
      name: "a.md",
      selection: "原文内容",
      instruction: "改得更简洁",
    };
    expect(dispatchLibraryAiEdit(payload)).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
    expect((listener.mock.calls[0]![0] as CustomEvent).detail).toEqual(payload);

    const prompt = buildLibraryAiEditPrompt(payload);
    expect(prompt).toContain("「a.md」");
    expect(prompt).toContain("改得更简洁");
    expect(prompt).toContain("<library-selection>");
    expect(prompt).toContain("原文内容");
  });

  it("派发一键可视化事件并生成可视化 prompt", () => {
    const listener = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener(LIBRARY_VISUALIZE_EVENT, listener, { once: true });

    expect(dispatchLibraryVisualize({ entryId: "itm_a", name: "a.md" })).toBe(true);
    expect(listener).toHaveBeenCalledOnce();

    const prompt = buildLibraryVisualizePrompt({
      name: "a.md",
      revisionId: "rev-a",
      text: "内容 A",
    });
    expect(prompt).toContain("一键可视化");
    expect(prompt).toContain('item="a.md" revision="rev-a"');
    expect(prompt).toContain("内容 A");
  });

  it("把多个修订合成为一份 prompt（只创建一个任务）", () => {
    const prompt = buildLibraryFolderPrompt({
      folderName: "已选资料",
      sections: [
        { name: "a.md", revisionId: "rev-a", text: "内容 A" },
        { name: "b.txt", revisionId: "rev-b", text: "内容 B" },
      ],
    });

    expect(prompt).toContain("「已选资料」中 2 份资料");
    expect(prompt).toContain('item="a.md" revision="rev-a"');
    expect(prompt).toContain('item="b.txt" revision="rev-b"');
    expect(prompt).toContain("内容 A");
    expect(prompt).toContain("内容 B");
  });

  it("buildLibraryBatchPrompt 把多个 sections 合成为一份「已选资料」prompt", () => {
    const prompt = buildLibraryBatchPrompt([
      { name: "a.md", revisionId: "rev-a", text: "内容 A" },
      { name: "b.txt", revisionId: "rev-b", text: "内容 B" },
      { name: "c.json", revisionId: "rev-c", text: "内容 C" },
    ]);

    expect(prompt).toContain("「已选资料」中 3 份资料");
    expect(prompt.match(/<library-revision/gu)).toHaveLength(3);
    expect(prompt).toContain('item="c.json" revision="rev-c"');
  });

  it("createTaskFromLibraryBatch 对多个条目只调用一次 onCreateTask", async () => {
    // 两个条目拿到两个不同的固定修订号。
    const library = {
      snapshotRevision: vi
        .fn()
        .mockResolvedValueOnce({ revisionId: "rev-a", text: "内容 A" })
        .mockResolvedValueOnce({ revisionId: "rev-b", text: "内容 B" }),
    };
    const onCreateTask = vi.fn();

    const created = await createTaskFromLibraryBatch({
      entries: [
        { entryId: "itm_a", name: "a.md" },
        { entryId: "itm_b", name: "b.txt" },
      ],
      library,
      onCreateTask,
    });

    expect(created).toBe(true);
    expect(library.snapshotRevision).toHaveBeenCalledTimes(2);
    expect(library.snapshotRevision).toHaveBeenNthCalledWith(1, { itemId: "itm_a" });
    expect(library.snapshotRevision).toHaveBeenNthCalledWith(2, { itemId: "itm_b" });
    // 多选合成任务：回调只发生一次。
    expect(onCreateTask).toHaveBeenCalledOnce();
    const prompt = onCreateTask.mock.calls[0]![0] as string;
    expect(prompt).toContain("2 份资料");
    expect(prompt).toContain('item="a.md" revision="rev-a"');
    expect(prompt).toContain('item="b.txt" revision="rev-b"');
    expect(prompt).toContain("内容 A");
    expect(prompt).toContain("内容 B");
  });

  it("createTaskFromLibraryBatch 在空条目或快照失败时不创建任务", async () => {
    const onCreateTask = vi.fn();

    await expect(
      createTaskFromLibraryBatch({
        entries: [],
        library: { snapshotRevision: vi.fn() },
        onCreateTask,
      }),
    ).resolves.toBe(false);
    expect(onCreateTask).not.toHaveBeenCalled();

    await expect(
      createTaskFromLibraryBatch({
        entries: [{ entryId: "itm_fail", name: "fail.md" }],
        library: {
          snapshotRevision: vi.fn(async () => {
            throw new Error("snapshot failed");
          }),
        },
        onCreateTask,
      }),
    ).rejects.toThrow("snapshot failed");
    expect(onCreateTask).not.toHaveBeenCalled();
  });
});
