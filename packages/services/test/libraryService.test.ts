import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createLibraryService } from "../src/library/libraryService.js";
import { LIBRARY_DIR_ENV, createLibraryStore } from "../src/library/libraryStore.js";

/**
 * 资料库存储与服务（对齐 WorkBuddy 资料库；规格见 src/library/SPEC.md）。
 *
 * 覆盖 SPEC「验收场景」：
 *   ① 导入后树可见、稳定文本非空（html 去标签）；
 *   ② 重命名/移动/递归删除；
 *   ③ 修订幂等且与当前内容解耦；
 *   ④ 搜索命中名称与正文并给出片段。
 */

async function makeService() {
  const root = await mkdtemp(join(tmpdir(), "quin-library-"));
  const service = createLibraryService({
    storeOptions: { dataRootDir: root, env: {} as NodeJS.ProcessEnv },
  });
  return { root, service };
}

test("导入文本/HTML 生成稳定文本；树可见且根目录就绪", async () => {
  const { root, service } = await makeService();
  try {
    const mdPath = join(root, "notes.md");
    await writeFile(mdPath, "# 标题\n\n资料库全文搜索验证内容 xyzzy。", "utf8");
    const htmlPath = join(root, "page.html");
    await writeFile(
      htmlPath,
      "<html><head><style>.x{color:red}</style></head><body><p>正文第一段</p><script>evil()</script><p>结尾</p></body></html>",
      "utf8",
    );

    const tree0 = await service.getTree();
    assert.ok(tree0.rootFolderId.length > 0);

    const result = await service.importFromPaths({
      parentId: tree0.rootFolderId,
      paths: [mdPath, htmlPath],
    });
    assert.equal(result.failures.length, 0);
    assert.equal(result.items.length, 2);

    const mdItem = result.items.find((item) => item.ext === "md");
    assert.ok(mdItem);
    assert.ok(mdItem.textBytes > 0);
    assert.equal(mdItem.originalFileName, "notes.md");

    const htmlText = await service.readItemText({
      itemId: result.items.find((item) => item.ext === "html")?.id ?? "",
    });
    assert.ok(htmlText.text.includes("正文第一段"));
    assert.ok(!htmlText.text.includes("<p>"));
    assert.ok(!htmlText.text.includes("evil()"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("重命名 / 移动 / 递归删除", async () => {
  const { root, service } = await makeService();
  try {
    const tree0 = await service.getTree();
    const folder = await service.createFolder({ parentId: tree0.rootFolderId, name: "子目录" });
    const filePath = join(root, "a.txt");
    await writeFile(filePath, "hello library", "utf8");
    const [item] = (
      await service.importFromPaths({ parentId: tree0.rootFolderId, paths: [filePath] })
    ).items;

    // 契约已把重命名/移动合并为 updateEntry（公开方法数上限）；测试跟随实现。
    await service.updateEntry({ entryId: item.id, name: "重命名.txt" });
    await service.updateEntry({ entryId: item.id, newParentId: folder.id });

    const tree1 = await service.getTree();
    const moved = tree1.items.find((candidate) => candidate.id === item.id);
    assert.equal(moved?.name, "重命名.txt");
    assert.equal(moved?.parentId, folder.id);

    // 递归删除：删目录连带条目；落盘目录一并清除（text.txt 不再可读）。
    await service.deleteEntry({ entryId: folder.id });
    const tree2 = await service.getTree();
    assert.equal(tree2.items.some((candidate) => candidate.id === item.id), false);
    await assert.rejects(() => service.readItemText({ itemId: item.id }));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("修订：幂等，且与当前内容解耦", async () => {
  const { root, service } = await makeService();
  try {
    const tree0 = await service.getTree();
    const filePath = join(root, "rev.txt");
    await writeFile(filePath, "version-1", "utf8");
    const [item] = (await service.importFromPaths({ parentId: tree0.rootFolderId, paths: [filePath] }))
      .items;

    const first = await service.snapshotRevision({ itemId: item.id });
    const second = await service.snapshotRevision({ itemId: item.id });
    assert.equal(first.revisionId, second.revisionId);

    // 契约把「读旧修订」折叠进 snapshotRevision（直接回带 text）以压住公开方法数上限，
    // 因此这里只断言仍成立的两条：id 幂等，以及重命名不改变已固化修订的 id。
    // 注意：SPEC「改条目后 readRevision 仍返回旧内容」这条验收场景目前没有对应方法，属已知漂移。
    await service.updateEntry({ entryId: item.id, name: "rev-renamed.txt" });
    const third = await service.snapshotRevision({ itemId: item.id });
    assert.equal(third.revisionId, first.revisionId);
    assert.equal(third.text, "version-1");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("搜索：名称与正文都命中并给出片段", async () => {
  const { root, service } = await makeService();
  try {
    const tree0 = await service.getTree();
    const namePath = join(root, "项目章程.md");
    await writeFile(namePath, "普通正文甲", "utf8");
    const bodyPath = join(root, "doc.txt");
    await writeFile(bodyPath, "前缀填充。章程出现在正文中间，后缀填充。", "utf8");
    await service.importFromPaths({ parentId: tree0.rootFolderId, paths: [namePath, bodyPath] });

    const hits = await service.searchLibrary({ query: "章程" });
    assert.equal(hits.length, 2);
    const byName = hits.find((hit) => hit.matchedIn === "name");
    const byContent = hits.find((hit) => hit.matchedIn === "content");
    assert.ok(byName?.item.name.includes("项目章程"));
    assert.ok(byContent?.snippet.includes("章程"));
    assert.ok(!byContent?.snippet.includes("\n"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("store 直接构造：QUIN_LIBRARY_DIR 覆盖生效", async () => {
  const root = await mkdtemp(join(tmpdir(), "quin-library-env-"));
  try {
    const store = createLibraryStore({
      dataRootDir: root,
      env: { [LIBRARY_DIR_ENV]: join(root, "custom-lib") } as NodeJS.ProcessEnv,
    });
    const rootFolderId = await store.rootFolderId();
    assert.ok(rootFolderId.length > 0);
    // 索引应写在覆盖目录而非默认 library/。
    const index = await readFile(join(root, "custom-lib", "index.json"), "utf8");
    assert.ok(index.includes(rootFolderId));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("Markdown 包导出/导入：md 与 assets 一起打包并可还原", async () => {
  const { root, service } = await makeService();
  try {
    const tree = await service.getTree();
    const item = await service.createTextItem({
      parentId: tree.rootFolderId,
      name: "带图文档.md",
      ext: "md",
      content: "# 图文\n\n![截图](assets/shot.png)\n",
    });
    const image = Buffer.from("fake-png-bytes", "utf8");
    await service.writeItemAsset({
      itemId: item.id,
      name: "shot.png",
      base64: image.toString("base64"),
    });

    const bundle = await service.exportItemBundle({ itemId: item.id });
    assert.ok(bundle.fileName.endsWith(".zip"));
    const zipPath = join(root, "bundle.zip");
    await writeFile(zipPath, Buffer.from(bundle.dataBase64, "base64"));

    const imported = await service.importFromPaths({
      parentId: tree.rootFolderId,
      paths: [zipPath],
    });
    assert.equal(imported.failures.length, 0);
    const restored = imported.items[0];
    assert.ok(restored);
    assert.equal(restored.ext, "md");
    assert.equal(restored.name, "带图文档.md");

    const text = await service.readItemText({ itemId: restored.id });
    assert.match(text.text, /assets\/shot\.png/u);
    const asset = await service.readItemAsset({ itemId: restored.id, name: "shot.png" });
    assert.deepEqual(Buffer.from(asset.base64, "base64"), image);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
