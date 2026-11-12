import { afterEach, describe, expect, it, vi } from "vitest";

import type { DarwinIconScriptRunner } from "../src/main/editors.js";

vi.mock("electron", () => ({
  app: {
    getFileIcon: vi.fn(),
  },
  nativeImage: {
    createFromBuffer: vi.fn(),
  },
}));

vi.mock("../src/main/logger.js", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
  },
}));

const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(process, "platform");

function setProcessPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: platform });
}

afterEach(() => {
  if (originalPlatformDescriptor) {
    Object.defineProperty(process, "platform", originalPlatformDescriptor);
  }
  vi.doUnmock("node:child_process");
  vi.doUnmock("node:fs");
  vi.doUnmock("../src/main/fileApplications.js");
  vi.restoreAllMocks();
  vi.resetModules();
});

async function importEditorsWithWindowsCommandMocks(
  existingPaths: string[],
  whereOutput: string,
  whereError?: Error,
) {
  setProcessPlatform("win32");
  const existingPathSet = new Set(existingPaths);

  vi.doMock("node:fs", async () => {
    const actual = await vi.importActual<typeof import("node:fs")>("node:fs");
    return {
      ...actual,
      existsSync: vi.fn((path: string) => existingPathSet.has(path)),
    };
  });

  vi.doMock("node:child_process", async () => {
    const actual = await vi.importActual<typeof import("node:child_process")>("node:child_process");
    return {
      ...actual,
      execFileSync: vi.fn((file: string, args: string[]) => {
        if (file === "where.exe" && args[0] === "code") {
          if (whereError) {
            throw whereError;
          }
          return whereOutput;
        }
        return "";
      }),
    };
  });

  return import("../src/main/editors.js");
}

describe("editors", () => {
  it("macOS 应把 VS Code Insiders 识别为可用编辑器", async () => {
    setProcessPlatform("darwin");

    const { getEditorDefsForCurrentPlatform } = await import("../src/main/editors.js");

    expect(getEditorDefsForCurrentPlatform()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "vscode-insiders",
          name: "VS Code Insiders",
          appPath: "/Applications/Visual Studio Code - Insiders.app",
          command: "code-insiders",
        }),
      ]),
    );
  });

  it("macOS 应把 QSpace 和 QSpace Pro 识别为可用的第三方文件管理器", async () => {
    setProcessPlatform("darwin");

    const { getEditorDefsForCurrentPlatform } = await import("../src/main/editors.js");

    expect(getEditorDefsForCurrentPlatform()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "qspace",
          name: "QSpace",
          appPath: "/Applications/QSpace.app",
          command: null,
        }),
        expect.objectContaining({
          id: "qspace-pro",
          name: "QSpace Pro",
          appPath: "/Applications/QSpace Pro.app",
          command: null,
        }),
      ]),
    );
  });

  it("Windows 应把常见 IDE 纳入 workspace 顶部打开菜单候选", async () => {
    setProcessPlatform("win32");

    const { getEditorDefsForCurrentPlatform } = await import("../src/main/editors.js");
    const editorIds = getEditorDefsForCurrentPlatform().map((editor) => editor.id);

    expect(editorIds).toEqual(
      expect.arrayContaining(["explorer", "vscode", "trae", "idea", "pycharm"]),
    );
  });

  it("Windows requires PATH shims to resolve to a real app exe before showing gui editors", async () => {
    const shimPath = "D:\\Microsoft VS Code\\bin\\code";
    const { resolveEditorDefAppPath } = await importEditorsWithWindowsCommandMocks(
      [shimPath],
      `${shimPath}\r\n`,
    );

    expect(
      resolveEditorDefAppPath({
        id: "vscode",
        name: "VS Code",
        appPath: "C:\\missing\\Code.exe",
        command: "code",
        windowsCommandAppNames: ["Code.exe"],
      }),
    ).toBeNull();
  });

  it("Windows derives the real app exe from PATH shims for display and opening", async () => {
    const shimPath = "D:\\Microsoft VS Code\\bin\\code";
    const appPath = "D:\\Microsoft VS Code\\Code.exe";
    const { resolveEditorDefAppPath } = await importEditorsWithWindowsCommandMocks(
      [shimPath, appPath],
      `${shimPath}\r\n`,
    );

    expect(
      resolveEditorDefAppPath({
        id: "vscode",
        name: "VS Code",
        appPath: "C:\\missing\\Code.exe",
        command: "code",
        windowsCommandAppNames: ["Code.exe"],
      }),
    ).toBe(appPath);
  });

  it("Windows handles missing where.exe without throwing while detecting gui editors", async () => {
    const { resolveEditorDefAppPath } = await importEditorsWithWindowsCommandMocks(
      [],
      "",
      Object.assign(new Error("spawn where.exe ENOENT"), { code: "ENOENT" }),
    );

    expect(() =>
      resolveEditorDefAppPath({
        id: "vscode",
        name: "VS Code",
        appPath: "C:\\missing\\Code.exe",
        command: "code",
        windowsCommandAppNames: ["Code.exe"],
      }),
    ).not.toThrow();
  });
});

describe("macOS 图标回退（.icns 全透明 → NSWorkspace → file icon）", () => {
  it("只把 alpha 全为 0 的位图判定为透明占位", async () => {
    const { isBitmapFullyTransparent } = await import("../src/main/editors.js");

    // BGRA 每 4 字节一组，第 4 字节是 alpha
    expect(isBitmapFullyTransparent(Buffer.from([10, 20, 30, 0, 1, 2, 3, 0]))).toBe(true);
    // RGB 全白但 alpha 为 0 的 icns 占位图同样是透明
    expect(isBitmapFullyTransparent(Buffer.from([255, 255, 255, 0]))).toBe(true);
    // 只要有一个像素不透明就不算透明占位
    expect(isBitmapFullyTransparent(Buffer.from([10, 20, 30, 0, 1, 2, 3, 1]))).toBe(false);
    // 空位图按透明处理（与旧 isEmpty 判断的语义互补，不额外放宽）
    expect(isBitmapFullyTransparent(Buffer.alloc(0))).toBe(true);
    // 尾部不足一组的残字节不参与判断
    expect(isBitmapFullyTransparent(Buffer.from([0, 0, 0, 0, 99]))).toBe(true);
  });

  it("NSWorkspace 读到真图标时返回 PNG data URL，并按 5 秒超时调用 osascript", async () => {
    const { nativeImage } = await import("electron");
    const png = Buffer.from("workspace-png");
    vi.mocked(nativeImage.createFromBuffer).mockReturnValue({
      isEmpty: () => false,
      toBitmap: () => Buffer.from([1, 2, 3, 255]),
      toPNG: () => png,
    } as never);
    const runIconScript = vi.fn<DarwinIconScriptRunner>(async () => ({ stdout: "iVBORw0KGgo=" }));
    const { getWorkspaceIconDataUrl } = await import("../src/main/editors.js");

    await expect(
      getWorkspaceIconDataUrl("books", "/System/Applications/Books.app", runIconScript),
    ).resolves.toBe(`data:image/png;base64,${png.toString("base64")}`);

    expect(runIconScript).toHaveBeenCalledTimes(1);
    const [call] = runIconScript.mock.calls;
    expect(call?.[0]).toBe("/usr/bin/osascript");
    expect(call?.[1].slice(0, 3)).toEqual(["-l", "JavaScript", "-e"]);
    expect(call?.[1][3]).toContain("NSWorkspace");
    expect(call?.[1][4]).toBe("/System/Applications/Books.app");
    expect(call?.[2]).toEqual({ encoding: "utf8", timeout: 5000, maxBuffer: 1024 * 1024 });
  });

  it("NSWorkspace 图标为空或全透明时视为失败，交给 file icon 兜底", async () => {
    const { nativeImage } = await import("electron");
    const { logger } = await import("../src/main/logger.js");
    const { getWorkspaceIconDataUrl } = await import("../src/main/editors.js");
    const runIconScript = vi.fn<DarwinIconScriptRunner>(async () => ({ stdout: "" }));

    vi.mocked(nativeImage.createFromBuffer).mockReturnValue({
      isEmpty: () => false,
      toBitmap: () => Buffer.from([9, 9, 9, 0]),
      toPNG: () => Buffer.from("transparent"),
    } as never);
    await expect(
      getWorkspaceIconDataUrl("books", "/System/Applications/Books.app", runIconScript),
    ).resolves.toBeNull();

    vi.mocked(nativeImage.createFromBuffer).mockReturnValue({
      isEmpty: () => true,
      toBitmap: () => Buffer.alloc(0),
      toPNG: () => Buffer.from("empty"),
    } as never);
    await expect(
      getWorkspaceIconDataUrl("books", "/System/Applications/Books.app", runIconScript),
    ).resolves.toBeNull();

    expect(vi.mocked(logger.warn)).toHaveBeenCalled();
  });

  it("osascript 抛错时安静返回 null，不把异常抛给调用方", async () => {
    const { getWorkspaceIconDataUrl } = await import("../src/main/editors.js");
    const runIconScript = vi.fn<DarwinIconScriptRunner>(async () => {
      throw new Error("spawn osascript ENOENT");
    });

    await expect(
      getWorkspaceIconDataUrl("books", "/System/Applications/Books.app", runIconScript),
    ).resolves.toBeNull();
  });

  it("非 macOS 平台不启动 osascript，行为与原实现一致（直接走 app.getFileIcon）", async () => {
    setProcessPlatform("win32");
    const execFile = vi.fn();
    vi.doMock("node:child_process", async () => {
      const actual = await vi.importActual<typeof import("node:child_process")>("node:child_process");
      return { ...actual, execFile };
    });
    const { app } = await import("electron");
    vi.mocked(app.getFileIcon).mockResolvedValue({
      toPNG: () => Buffer.from("win-icon"),
    } as never);
    const { getAppIconDataUrl } = await import("../src/main/editors.js");

    await expect(getAppIconDataUrl("vscode", "C:\\Code.exe")).resolves.toBe(
      `data:image/png;base64,${Buffer.from("win-icon").toString("base64")}`,
    );
    expect(app.getFileIcon).toHaveBeenCalledWith("C:\\Code.exe", { size: "normal" });
    expect(execFile).not.toHaveBeenCalled();
  });
});

describe("file application detection cache", () => {
  it.each(["missing", "icon", "error"])(
    "retries %s results without restarting and shares pending detection",
    async (failure) => {
      setProcessPlatform("linux");
      const resolveFileApplicationPath = vi.fn();
      vi.doMock("../src/main/fileApplications.js", () => ({
        getFileApplicationDefs: () => [{ id: "reader", name: "Reader" }],
        matchesFileApplication: () => true,
        resolveFileApplicationPath,
      }));
      const { app } = await import("electron");
      vi.mocked(app.getFileIcon).mockResolvedValue({ toPNG: () => Buffer.from("icon") } as never);
      if (failure === "missing") resolveFileApplicationPath.mockResolvedValueOnce(null);
      else if (failure === "error")
        resolveFileApplicationPath.mockRejectedValueOnce(new Error("detection failed"));
      else {
        resolveFileApplicationPath.mockResolvedValueOnce("/usr/bin/reader");
        vi.mocked(app.getFileIcon).mockImplementation(async (path) => {
          if (path === "/usr/bin/reader") throw new Error("icon unavailable");
          return { toPNG: () => Buffer.from("icon") } as never;
        });
      }
      const { getInstalledEditors } = await import("../src/main/editors.js");
      if (failure === "error")
        await expect(getInstalledEditors("/work/a.pdf")).rejects.toThrow("detection failed");
      else
        expect(await getInstalledEditors("/work/a.pdf")).not.toEqual(
          expect.arrayContaining([expect.objectContaining({ id: "reader" })]),
        );
      resolveFileApplicationPath.mockResolvedValue("/usr/bin/reader");
      vi.mocked(app.getFileIcon).mockResolvedValue({ toPNG: () => Buffer.from("icon") } as never);
      const results = await Promise.all([
        getInstalledEditors("/work/a.pdf"),
        getInstalledEditors("/work/b.pdf"),
      ]);
      for (const result of results)
        expect(result).toEqual(expect.arrayContaining([expect.objectContaining({ id: "reader" })]));
      expect(resolveFileApplicationPath).toHaveBeenCalledTimes(2);
      await getInstalledEditors("/work/c.pdf");
      expect(resolveFileApplicationPath).toHaveBeenCalledTimes(2);
    },
  );
});
