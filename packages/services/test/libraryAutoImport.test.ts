import { mkdir, mkdtemp, readFile, rm, unlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createLibraryService } from "../src/library/libraryService.js";

/** 自动收录任务产物（SPEC「自动收录任务产物」）：扫描、过滤、幂等、跟随改写。 */

async function makeFixture() {
  const root = await mkdtemp(join(tmpdir(), "quin-library-auto-"));
  const workspacePath = join(root, "workspace");
  await mkdir(workspacePath, { recursive: true });
  const service = createLibraryService({
    storeOptions: { dataRootDir: join(root, "data"), env: {} as NodeJS.ProcessEnv },
  });
  return { root, workspacePath, service };
}

async function writeWithMtime(path: string, content: string, mtimeMs: number): Promise<void> {
  await writeFile(path, content, "utf8");
  const mtime = new Date(mtimeMs);
  await utimes(path, mtime, mtime);
}

describe("library auto import workspace artifacts", () => {
  it("imports generated documents/images and ignores code, hidden, cache and old files", async () => {
    const { root, workspacePath, service } = await makeFixture();
    try {
      const now = Date.now();
      const recent = now - 10_000;
      const old = now - 10 * 60_000;

      await mkdir(join(workspacePath, ".hidden"), { recursive: true });
      await mkdir(join(workspacePath, "node_modules", "pkg"), { recursive: true });
      await mkdir(join(workspacePath, "dist"), { recursive: true });
      await mkdir(join(workspacePath, "src"), { recursive: true });

      await writeWithMtime(join(workspacePath, "report.md"), "# 报告\n\n结论内容", recent);
      await writeWithMtime(join(workspacePath, "notes.txt"), "会议纪要", recent);
      await writeWithMtime(join(workspacePath, "poster.png"), "fake-png-bytes", recent);
      await writeWithMtime(join(workspacePath, "old.md"), "# 旧文件", old);
      await writeWithMtime(join(workspacePath, ".hidden", "secret.md"), "hidden", recent);
      await writeWithMtime(join(workspacePath, ".dot.md"), "hidden-file", recent);
      await writeWithMtime(join(workspacePath, "node_modules", "pkg", "README.md"), "dep", recent);
      await writeWithMtime(join(workspacePath, "dist", "bundle.md"), "build", recent);
      await writeWithMtime(join(workspacePath, "src", "index.ts"), "export {};", recent);
      await writeWithMtime(join(workspacePath, "~$draft.docx"), "temp", recent);

      const result = await service.syncWorkspaceArtifacts({
        workspacePath,
        sinceMs: now - 60_000,
      });
      expect(result.failures).toEqual([]);
      expect(result.updated).toEqual([]);
      expect(result.imported.map((item) => item.name).sort()).toEqual([
        "notes.txt",
        "poster.png",
        "report.md",
      ]);

      const tree = await service.getTree();
      expect(tree.items).toHaveLength(3);
      const report = tree.items.find((item) => item.name === "report.md");
      expect(report?.parentId).toBe(tree.rootFolderId);
      expect(report?.textBytes).toBeGreaterThan(0);
      const { text } = await service.readItemText({ itemId: report?.id ?? "" });
      expect(text).toContain("结论内容");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("is idempotent, refreshes updated files in place, and does not resurrect deleted items", async () => {
    const { root, workspacePath, service } = await makeFixture();
    try {
      const base = Date.now() - 20_000;
      const filePath = join(workspacePath, "deliverable.md");
      await writeWithMtime(filePath, "# 初稿\n\n第一版", base);
      const sinceMs = base - 5_000;

      const first = await service.syncWorkspaceArtifacts({ workspacePath, sinceMs });
      expect(first.imported).toHaveLength(1);
      const item = first.imported[0]!;

      // 同一源文件未改动：不重复导入、不更新。
      const second = await service.syncWorkspaceArtifacts({ workspacePath, sinceMs });
      expect(second.imported).toEqual([]);
      expect(second.updated).toEqual([]);
      expect((await service.getTree()).items).toHaveLength(1);

      // 源文件改写：原地刷新同一个条目（id / name 不变），稳定文本与大小跟随。
      await writeWithMtime(filePath, "# 终稿\n\n第二版追加内容", base + 5_000);
      const third = await service.syncWorkspaceArtifacts({ workspacePath, sinceMs });
      expect(third.imported).toEqual([]);
      expect(third.updated.map((entry) => entry.id)).toEqual([item.id]);
      const updated = third.updated[0]!;
      expect(updated.name).toBe("deliverable.md");
      expect(updated.size).toBeGreaterThan(item.size);
      expect((await service.readItemText({ itemId: item.id })).text).toContain("第二版");

      // 用户删除后源文件未再变化：同步不会把条目“复活”。
      await service.deleteEntry({ entryId: item.id });
      const afterDelete = await service.syncWorkspaceArtifacts({ workspacePath, sinceMs });
      expect(afterDelete.imported).toEqual([]);
      expect((await service.getTree()).items).toHaveLength(0);

      // 源文件再次变化（例如重新生成）：重新收录为新条目。
      await writeWithMtime(filePath, "# 再生成\n\n第三版", base + 10_000);
      const regenerated = await service.syncWorkspaceArtifacts({ workspacePath, sinceMs });
      expect(regenerated.imported).toHaveLength(1);
      expect(regenerated.imported[0]!.id).not.toBe(item.id);

      // 删除源文件不影响已入库条目的原件副本。
      await unlink(filePath);
      expect((await service.getTree()).items).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("migrates a v2 index to v3 without dropping existing items", async () => {
    const { root, workspacePath } = await makeFixture();
    try {
      // 另起一份 dataRoot：先按旧 v2 布局写 index.json，再让服务读取并迁移。
      const dataRoot = join(root, "data-v2");
      const libraryDir = join(dataRoot, "library");
      await mkdir(libraryDir, { recursive: true });
      const existing = {
        id: "itm_existing",
        parentId: "fld_root",
        name: "旧资料.md",
        ext: "md",
        originalPath: join(libraryDir, "items", "itm_existing", "original.md"),
        originalFileName: "旧资料.md",
        size: 5,
        createdAt: 1,
        updatedAt: 2,
        lastOpenedAt: null,
        favorite: true,
        textBytes: 5,
        textTruncated: false,
      };
      await writeFile(
        join(libraryDir, "index.json"),
        JSON.stringify({
          version: 2,
          rootFolderId: "fld_root",
          folders: [],
          items: [existing],
        }),
        "utf8",
      );
      const migrated = createLibraryService({
        storeOptions: { dataRootDir: dataRoot, env: {} as NodeJS.ProcessEnv },
      });
      const base = Date.now() - 10_000;
      await writeWithMtime(join(workspacePath, "new.md"), "# 新产物", base);
      const result = await migrated.syncWorkspaceArtifacts({
        workspacePath,
        sinceMs: base - 5_000,
      });
      expect(result.imported).toHaveLength(1);
      const tree = await migrated.getTree();
      expect(tree.items.map((item) => item.id)).toEqual(
        expect.arrayContaining(["itm_existing", result.imported[0]!.id]),
      );
      expect(tree.items.find((item) => item.id === "itm_existing")?.favorite).toBe(true);
      const raw = JSON.parse(
        await readFile(join(libraryDir, "index.json"), "utf8"),
      ) as { version: number; autoImports: Record<string, unknown> };
      expect(raw.version).toBe(3);
      expect(Object.keys(raw.autoImports)).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("imports generated image/video tool artifacts from the artifact store as well", async () => {
    const { root, workspacePath } = await makeFixture();
    try {
      const now = Date.now();
      const artifacts = [
        {
          id: "tool-result-11111111-2222-3333-4444-555555555555",
          sessionId: "sess_1",
          uri: "quin-artifact://sess_1/tool-result-11111111-2222-3333-4444-555555555555",
          bytes: 8,
          contentType: "image/png",
          mtimeMs: now - 3_000,
        },
        {
          id: "tool-result-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
          sessionId: "sess_1",
          uri: "quin-artifact://sess_1/tool-result-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
          bytes: 6,
          contentType: "application/json",
          mtimeMs: now - 2_000,
        },
        {
          id: "tool-result-99999999-8888-7777-6666-555555555555",
          sessionId: "sess_1",
          uri: "quin-artifact://sess_1/tool-result-99999999-8888-7777-6666-555555555555",
          bytes: 7,
          contentType: "audio/mpeg",
          mtimeMs: now - 60_000,
        },
      ];
      const toolArtifactsService = {
        list: async () => artifacts,
        read: async ({ item }: { item: (typeof artifacts)[number] }) =>
          item.contentType === "image/png" ? new Uint8Array([1, 2, 3, 4]) : new Uint8Array([5, 6]),
      };
      const service = createLibraryService({
        storeOptions: { dataRootDir: join(root, "data-tool"), env: {} as NodeJS.ProcessEnv },
        toolArtifactsService,
      });
      const result = await service.syncWorkspaceArtifacts({
        workspacePath,
        workspaceIdentity: "ws-1",
        sinceMs: now - 10_000,
      });
      expect(result.failures).toEqual([]);
      // 旧音频超出 sinceMs、JSON checkpoint 不在媒体白名单：只收录新图片。
      expect(result.imported).toHaveLength(1);
      const image = result.imported[0]!;
      expect(image.ext).toBe("png");
      expect(image.name).toMatch(/^image-[0-9a-f]{8}\.png$/u);
      expect(image.size).toBe(4);

      // 再次同步同一产物：幂等，不重复入库。
      const again = await service.syncWorkspaceArtifacts({
        workspacePath,
        workspaceIdentity: "ws-1",
        sinceMs: now - 10_000,
      });
      expect(again.imported).toEqual([]);
      expect(again.updated).toEqual([]);
      expect((await service.getTree()).items).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns an empty result for a missing workspace instead of throwing", async () => {
    const { root, service } = await makeFixture();
    try {
      const result = await service.syncWorkspaceArtifacts({
        workspacePath: join(root, "does-not-exist"),
        sinceMs: 0,
      });
      expect(result).toEqual({ imported: [], updated: [], failures: [] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
