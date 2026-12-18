import { describe, expect, it } from "vitest";
import { createFileSystemError } from "@quin/contracts";
import { performFileMutation } from "../src/tool/executor/timeout.js";
import type { FileMutationRecord, ToolExecutionContext } from "../src/tool/types.js";

const MUTATION: FileMutationRecord = {
  path: "/w/a.ts",
  beforeContent: "before",
  afterContent: "after",
  existedBefore: true,
  structuredPatch: [],
};

function contextWith(read: () => Promise<unknown>): {
  context: ToolExecutionContext;
  recorded: FileMutationRecord[];
} {
  const recorded: FileMutationRecord[] = [];
  const context = {
    abortSignal: new AbortController().signal,
    traceId: "trace",
    toolCallId: "call",
    fileSystemPort: {
      readTextFile: async () => await read(),
    },
    recordFileMutation: (mutation: FileMutationRecord) => recorded.push(mutation),
  } as unknown as ToolExecutionContext;
  return { context, recorded };
}

describe("performFileMutation", () => {
  it("写入成功时把副作用登记给 runtime", async () => {
    const { context, recorded } = contextWith(async () => {
      throw new Error("should not read");
    });

    await expect(performFileMutation(context, MUTATION, async () => "ok")).resolves.toBe("ok");
    expect(recorded).toEqual([MUTATION]);
  });

  it("写入报错但读回确认预期内容时登记已写入", async () => {
    const { context, recorded } = contextWith(async () => ({
      content: "after",
      encoding: "utf8" as const,
      lineEndings: "LF" as const,
      path: "/w/a.ts",
      revision: { id: "r2" },
    }));

    await expect(
      performFileMutation(context, MUTATION, async () => {
        throw createFileSystemError({ code: "io_error", message: "rename interrupted" });
      }),
    ).rejects.toThrow("rename interrupted");
    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.afterContent).toBe("after");
    expect(recorded[0]?.checkpointMissing).toBeUndefined();
  });

  it("读回得到外部内容时记为缺口，不能当作本工具的撤销材料", async () => {
    const { context, recorded } = contextWith(async () => ({
      content: "external",
      encoding: "utf8" as const,
      lineEndings: "LF" as const,
      path: "/w/a.ts",
      revision: { id: "r2" },
    }));

    await expect(
      performFileMutation(context, MUTATION, async () => {
        throw createFileSystemError({ code: "io_error", message: "boom" });
      }),
    ).rejects.toThrow("boom");
    expect(recorded[0]?.checkpointMissing).toBe(true);
  });

  it("读回文件不存在与读回失败都记为缺口，不能冒充确定的撤销材料", async () => {
    const deleted = contextWith(async () => {
      throw createFileSystemError({ code: "not_found", message: "gone" });
    });
    await expect(
      performFileMutation(deleted.context, MUTATION, async () => {
        throw createFileSystemError({ code: "io_error", message: "boom" });
      }),
    ).rejects.toThrow("boom");
    // 文件不见了不等于「本工具删掉了」：外部删除同样可能，只能记缺口。
    expect(deleted.recorded[0]?.checkpointMissing).toBe(true);

    const unreadable = contextWith(async () => {
      throw createFileSystemError({ code: "permission_denied", message: "denied" });
    });
    await expect(
      performFileMutation(unreadable.context, MUTATION, async () => {
        throw createFileSystemError({ code: "io_error", message: "boom" });
      }),
    ).rejects.toThrow("boom");
    expect(unreadable.recorded[0]?.checkpointMissing).toBe(true);
  });

  it("revision 冲突在写盘前拒绝，不登记任何副作用", async () => {
    const { context, recorded } = contextWith(async () => {
      throw new Error("should not read");
    });

    await expect(
      performFileMutation(context, MUTATION, async () => {
        throw createFileSystemError({ code: "stale_write", message: "stale" });
      }),
    ).rejects.toThrow("stale");
    expect(recorded).toEqual([]);
  });
});
