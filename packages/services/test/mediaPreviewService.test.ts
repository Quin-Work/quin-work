import { isAbsolute, join, relative, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createMediaPreviewService } from "../src/media-preview/mediaPreview.js";
import type { IFileService } from "../src/file/file.js";

function allowOnlyWithin(root: string) {
  return (path: string) => {
    const relativePath = relative(resolve(root), resolve(path));
    return relativePath === "" || (!relativePath.startsWith("..") && !isAbsolute(relativePath));
  };
}

function createFileService(overrides: Partial<IFileService> = {}): IFileService {
  return {
    readdir: vi.fn(),
    stat: vi.fn(async () => ({ path: "/workspace/song.mp3", type: "file", size: 3 })),
    checkFilesExist: vi.fn(),
    resolvePath: vi.fn(),
    ensureConversationWorkspace: vi.fn(),
    createDefaultWorkspace: vi.fn(),
    createScratchWorkspace: vi.fn(),
    readTextFile: vi.fn(),
    readMediaPreview: vi.fn(async ({ path }) => ({
      path,
      mediaType: "audio/mpeg",
      dataBase64: "AQID",
      totalBytes: 3,
    })),
    readFileRange: vi.fn(),
    readBinaryPreview: vi.fn(),
    listWorkspaceFiles: vi.fn(),
    ...overrides,
  } as unknown as IFileService;
}

describe("media preview service", () => {
  it("authorizes local files before returning a playable URL", async () => {
    const fileService = createFileService();
    const authorize = vi.fn(async () => "/canonical/song.mp3");
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: authorize,
      createLocalMediaPreviewUrl: (path) => `quin-media://local/preview?path=${path}`,
    });

    await expect(
      service.prepare({ path: "/workspace/song.mp3", expectedKind: "audio" }),
    ).resolves.toEqual({
      kind: "local-url",
      mediaType: "audio/mpeg",
      path: "/canonical/song.mp3",
      size: 3,
      url: "quin-media://local/preview?path=/canonical/song.mp3",
    });
    expect(authorize).toHaveBeenCalledWith("/workspace/song.mp3");
    expect(fileService.readMediaPreview).not.toHaveBeenCalled();
  });

  it("uses bounded inline bytes for non-local media services", async () => {
    const fileService = createFileService();
    const service = createMediaPreviewService({ fileService, inlineMaxBytes: 8 });

    await expect(
      service.prepare({ path: "/workspace/song.mp3", expectedKind: "audio" }),
    ).resolves.toEqual({
      kind: "inline",
      dataBase64: "AQID",
      mediaType: "audio/mpeg",
      path: "/workspace/song.mp3",
      size: 3,
    });
    expect(fileService.readMediaPreview).toHaveBeenCalledWith({
      path: "/workspace/song.mp3",
      maxBytes: 8,
    });
  });

  it("rejects oversized non-local media without attempting a remote upload", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/workspace/movie.mp4", type: "file", size: 9 })),
    });
    const service = createMediaPreviewService({ fileService, inlineMaxBytes: 8 });

    await expect(
      service.prepare({ path: "/workspace/movie.mp4", expectedKind: "video" }),
    ).rejects.toThrow(/too large for inline preview/);
    expect(fileService.readMediaPreview).not.toHaveBeenCalled();
  });

  it("rejects a kind mismatch before reading media bytes", async () => {
    const fileService = createFileService();
    const service = createMediaPreviewService({ fileService });

    await expect(
      service.prepare({ path: "/workspace/song.mp3", expectedKind: "video" }),
    ).rejects.toThrow(/Unsupported media preview format/);
    expect(fileService.stat).not.toHaveBeenCalled();
  });
});

describe("prepareFile", () => {
  it("authorizes arbitrary library files and returns a local URL", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/library/a.docx", type: "file", size: 42 })),
    });
    const authorize = vi.fn(async () => "/canonical/a.docx");
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: authorize,
      createLocalMediaPreviewUrl: (path) => `quin-media://local/preview?path=${path}`,
    });

    await expect(service.prepareFile({ path: "/library/a.docx" })).resolves.toEqual({
      kind: "local-url",
      mediaType: "application/octet-stream",
      path: "/canonical/a.docx",
      size: 42,
      url: "quin-media://local/preview?path=/canonical/a.docx",
    });
    expect(authorize).toHaveBeenCalledWith("/library/a.docx");
    // local-url 链路不应读取文件内容。
    expect(fileService.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("falls back to binary preview when local URLs are unavailable", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/library/a.docx", type: "file", size: 3 })),
      readBinaryPreview: vi.fn(async ({ path }) => ({
        path,
        dataBase64: "AQID",
        totalBytes: 3,
      })),
    });
    const authorize = vi.fn(async () => "/canonical/a.docx");
    const service = createMediaPreviewService({
      fileService,
      // 只有授权能力、没有 URL 铸造能力：仍应回退 inline，且不得调用 authorizer。
      authorizeLocalMediaPreviewPath: authorize,
    });

    await expect(service.prepareFile({ path: "/library/a.docx" })).resolves.toEqual({
      kind: "inline",
      mediaType: "application/octet-stream",
      dataBase64: "AQID",
      path: "/library/a.docx",
      size: 3,
    });
    expect(authorize).not.toHaveBeenCalled();
    // fallback 应透传 inlineMaxBytes，与 prepare() 的体量语义保持一致。
    expect(fileService.readBinaryPreview).toHaveBeenCalledWith({
      path: "/library/a.docx",
      maxBytes: 8 * 1024 * 1024,
    });
  });

  it("passes the configured inlineMaxBytes to the binary preview fallback", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/library/a.docx", type: "file", size: 3 })),
      readBinaryPreview: vi.fn(async ({ path }) => ({
        path,
        dataBase64: "AQID",
        totalBytes: 3,
      })),
    });
    const service = createMediaPreviewService({ fileService, inlineMaxBytes: 7 });

    await service.prepareFile({ path: "/library/a.docx" });
    expect(fileService.readBinaryPreview).toHaveBeenCalledWith({
      path: "/library/a.docx",
      maxBytes: 7,
    });
  });

  it("rejects non-file paths before reading bytes", async () => {
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "/library", type: "directory" })),
    });
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: vi.fn(async () => "/canonical"),
      createLocalMediaPreviewUrl: vi.fn(() => "quin-media://local/preview?path=%2Fcanonical"),
    });

    await expect(service.prepareFile({ path: "/library" })).rejects.toThrow(/not a file/);
    expect(fileService.readBinaryPreview).not.toHaveBeenCalled();
  });

  it("allows paths inside configured allowed roots", async () => {
    const libraryRoot = resolve("/tmp/quin-library");
    const filePath = join(libraryRoot, "a.docx");
    const canonicalPath = join(libraryRoot, "canonical.docx");
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: filePath, type: "file", size: 42 })),
    });
    const authorize = vi.fn(async () => canonicalPath);
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: authorize,
      createLocalMediaPreviewUrl: (path) => `quin-media://local/preview?path=${path}`,
      isFilePreviewPathAllowed: allowOnlyWithin(libraryRoot),
    });

    await expect(service.prepareFile({ path: filePath })).resolves.toEqual({
      kind: "local-url",
      mediaType: "application/octet-stream",
      path: canonicalPath,
      size: 42,
      url: `quin-media://local/preview?path=${canonicalPath}`,
    });
    expect(authorize).toHaveBeenCalledWith(filePath);
  });

  it("rejects paths outside configured allowed roots before stat or authorize", async () => {
    const libraryRoot = resolve("/tmp/quin-library");
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: "unused", type: "file", size: 1 })),
    });
    const authorize = vi.fn(async () => "unused");
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: authorize,
      createLocalMediaPreviewUrl: (path) => `quin-media://local/preview?path=${path}`,
      isFilePreviewPathAllowed: allowOnlyWithin(libraryRoot),
    });

    // 父目录逃逸与兄弟前缀目录都必须拒绝。
    await expect(
      service.prepareFile({ path: join(libraryRoot, "..", "outside", "a.docx") }),
    ).rejects.toThrow(/outside allowed roots/);
    await expect(
      service.prepareFile({ path: join(`${libraryRoot}-evil`, "a.docx") }),
    ).rejects.toThrow(/outside allowed roots/);
    expect(fileService.stat).not.toHaveBeenCalled();
    expect(authorize).not.toHaveBeenCalled();
  });

  it("rejects an authorized canonical path that escapes the allowed roots", async () => {
    const libraryRoot = resolve("/tmp/quin-library");
    const filePath = join(libraryRoot, "a.docx");
    const fileService = createFileService({
      stat: vi.fn(async () => ({ path: filePath, type: "file", size: 42 })),
    });
    const createUrl = vi.fn((path: string) => `quin-media://local/preview?path=${path}`);
    const service = createMediaPreviewService({
      fileService,
      authorizeLocalMediaPreviewPath: vi.fn(async () =>
        join(resolve("/tmp/quin-other"), "secret.docx"),
      ),
      createLocalMediaPreviewUrl: createUrl,
      isFilePreviewPathAllowed: allowOnlyWithin(libraryRoot),
    });

    await expect(service.prepareFile({ path: filePath })).rejects.toThrow(
      /Authorized file preview path is outside allowed roots/,
    );
    expect(createUrl).not.toHaveBeenCalled();
    expect(fileService.readBinaryPreview).not.toHaveBeenCalled();
  });
});
