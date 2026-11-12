import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { quinPluginStoreListingSchema } from "@quin/shared";
import { describeMarketplacePlugin } from "../src/plugins/index.js";
import {
  loadMarketplaceManifestSync,
  normalizeAuthorValue,
  parseEntryStoreListing,
} from "../src/plugins/marketplace.js";

// 商店信息（Store Listing）与 featured 策展名单的解析测试：
// 输入形状对齐官方 CDN 目录 schema（description_i18n / displayName_i18n / author 对象等），
// 见 docs/plugin-marketplace-ui-ux.md「数据模型与 schema 扩展」。
describe("marketplace store listing", () => {
  const cleanups: string[] = [];
  afterEach(async () => {
    await Promise.all(cleanups.splice(0).map((dir) => rm(dir, { force: true, recursive: true })));
  });

  async function makeStorageRoot(prefix: string): Promise<string> {
    const dir = await mkdtemp(join(tmpdir(), prefix));
    cleanups.push(dir);
    return dir;
  }

  it("parses listing fields and top-level featured from a CDN-shaped manifest", async () => {
    const storageRoot = await makeStorageRoot("quin-marketplace-listing-");
    const marketplaceDir = join(storageRoot, "marketplaces", "zcode-plugins-official");
    await mkdir(marketplaceDir, { recursive: true });
    await writeFile(
      join(marketplaceDir, "marketplace.json"),
      JSON.stringify({
        name: "zcode-plugins-official",
        description: "Official Quin Work plugins marketplace",
        featured: ["example-plugin", " ", 42, "another"],
        plugins: [
          {
            name: "example-plugin",
            description: "A minimal template plugin",
            description_i18n: { "zh-CN": "一个最小模板插件" },
            displayName: "Example Plugin",
            displayName_i18n: { "zh-CN": "示例插件" },
            version: "0.1.1",
            author: { name: "Z.ai", url: "https://z.ai" },
            category: "template",
            icon: "https://cdn-zcode.z.ai/icons/example.png",
            homepage: "https://z.ai/plugins/example",
            privacyPolicy: "https://z.ai/privacy",
            termsOfService: "https://z.ai/terms",
            heroImage: "https://cdn-zcode.z.ai/hero/example.png",
            examplePrompts: ["Try the example"],
            examplePrompts_i18n: { "zh-CN": ["试试这个示例"] },
            requiresPaidPlan: true,
            publisherType: "community",
            source: {
              source: "url",
              type: "zip",
              url: "https://cdn.example/x.zip",
              sha256: "a".repeat(64),
            },
          },
          {
            // 无任何商店字段的条目：listing 必须缺省而不是空对象。
            name: "bare-plugin",
            source: { source: "github", repo: "acme/bare-plugin" },
          },
          {
            // requiresPaidPlan 只认布尔 true：歧义写法按无需套餐处理。
            name: "ambiguous-plan-plugin",
            requiresPaidPlan: "true",
            publisherType: "Community",
            source: { source: "github", repo: "acme/ambiguous" },
          },
        ],
      }),
    );

    const manifest = loadMarketplaceManifestSync(storageRoot, "zcode-plugins-official");
    expect(manifest).not.toBeNull();
    // featured 只保留非空字符串，保持顺序。
    expect(manifest?.featured).toEqual(["example-plugin", "another"]);

    const example = manifest?.plugins.find((entry) => entry.name === "example-plugin");
    expect(example?.listing).toEqual({
      displayName: "Example Plugin",
      displayNameI18n: { "zh-CN": "示例插件" },
      descriptionI18n: { "zh-CN": "一个最小模板插件" },
      icon: "https://cdn-zcode.z.ai/icons/example.png",
      category: "template",
      publisherType: "community",
      author: "Z.ai",
      authorUrl: "https://z.ai",
      homepage: "https://z.ai/plugins/example",
      privacyPolicy: "https://z.ai/privacy",
      termsOfService: "https://z.ai/terms",
      heroImage: "https://cdn-zcode.z.ai/hero/example.png",
      examplePrompts: ["Try the example"],
      examplePromptsI18n: { "zh-CN": ["试试这个示例"] },
      requiresPaidPlan: true,
    });

    const bare = manifest?.plugins.find((entry) => entry.name === "bare-plugin");
    expect(bare?.listing).toBeUndefined();

    const ambiguous = manifest?.plugins.find((entry) => entry.name === "ambiguous-plan-plugin");
    // publisherType 只认两个小写合法值，写错按未声明处理（不阻断条目本身）。
    expect(ambiguous?.listing).toBeUndefined();
  });

  it("normalizes author from string and object forms", () => {
    expect(normalizeAuthorValue("Acme")).toEqual({ name: "Acme" });
    expect(normalizeAuthorValue({ name: "Z.ai", url: "https://z.ai" })).toEqual({
      name: "Z.ai",
      url: "https://z.ai",
    });
    expect(normalizeAuthorValue("   ")).toBeUndefined();
    expect(normalizeAuthorValue(42)).toBeUndefined();
    expect(parseEntryStoreListing({ name: "x", author: "Acme" })).toEqual({ author: "Acme" });
  });

  it("parses publisherType only for the two supported marketplace values", () => {
    expect(parseEntryStoreListing({ name: "x", publisherType: "official" })).toEqual({
      publisherType: "official",
    });
    expect(parseEntryStoreListing({ name: "x", publisherType: "community" })).toEqual({
      publisherType: "community",
    });
    expect(parseEntryStoreListing({ name: "x", publisherType: "vendor" })).toBeUndefined();
    expect(parseEntryStoreListing({ name: "x", publisherType: 42 })).toBeUndefined();
    // 协议 schema 是 .strict() 的：listing 新增字段必须同步，否则解析出的目录条目会在协议边界抛错。
    expect(quinPluginStoreListingSchema.parse({ publisherType: "community" })).toEqual({
      publisherType: "community",
    });
  });

  it("returns manifest display metadata from describeMarketplacePlugin for installed plugins", async () => {
    const storageRoot = await makeStorageRoot("quin-describe-metadata-");
    const pluginRoot = join(storageRoot, "cache", "hello-market", "hello", "1.2.3");
    await mkdir(join(pluginRoot, ".quin-plugin"), { recursive: true });
    await writeFile(
      join(pluginRoot, ".quin-plugin", "plugin.json"),
      JSON.stringify({
        name: "hello",
        version: "1.2.3",
        description: "hello plugin",
        author: { name: "Acme", url: "https://acme.dev" },
        homepage: "https://acme.dev/hello",
      }),
    );
    await writeFile(
      join(storageRoot, "installed_plugins.json"),
      JSON.stringify({
        version: 1,
        plugins: [
          {
            id: "hello@hello-market",
            name: "hello",
            marketplace: "hello-market",
            version: "1.2.3",
            installPath: pluginRoot,
            installedAt: new Date(0).toISOString(),
            scope: "user",
          },
        ],
      }),
    );

    const result = await describeMarketplacePlugin({
      marketplace: "hello-market",
      name: "hello",
      storageRoot,
    });
    expect(result.metadata).toEqual({
      author: "Acme",
      authorUrl: "https://acme.dev",
      homepage: "https://acme.dev/hello",
      version: "1.2.3",
    });
  });

  // Task 1.7：详情读取不再整体持 storage lock，只有 manifest 懒加载写入才进锁。
  describe("describeMarketplacePlugin write lock", () => {
    async function writeMarketplaceManifest(storageRoot: string): Promise<void> {
      const marketplaceDir = join(storageRoot, "marketplaces", "hello-market");
      await mkdir(marketplaceDir, { recursive: true });
      await writeFile(
        join(marketplaceDir, "marketplace.json"),
        JSON.stringify({
          name: "hello-market",
          plugins: [
            {
              name: "other-plugin",
              source: { source: "github", repo: "acme/other-plugin" },
            },
          ],
        }),
      );
    }

    it("does not take the write lock when the manifest is already cached", async () => {
      const storageRoot = await makeStorageRoot("quin-describe-lock-cached-");
      await writeMarketplaceManifest(storageRoot);

      let lockCalls = 0;
      const result = await describeMarketplacePlugin({
        marketplace: "hello-market",
        name: "hello",
        storageRoot,
        withWriteLock: (write) => {
          lockCalls += 1;
          return write();
        },
      });

      expect(lockCalls).toBe(0);
      // 走完 manifest 阶段才会报 plugin_not_found；若仍报 marketplace_invalid 说明没读到 manifest。
      expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toContain("plugin_not_found");
    });

    it("takes the write lock exactly once when the manifest is missing", async () => {
      const storageRoot = await makeStorageRoot("quin-describe-lock-missing-");

      let lockCalls = 0;
      const result = await describeMarketplacePlugin({
        marketplace: "missing-market",
        name: "hello",
        storageRoot,
        withWriteLock: (write) => {
          lockCalls += 1;
          return write();
        },
      });

      expect(lockCalls).toBe(1);
      expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toContain(
        "plugin_marketplace_invalid",
      );
    });
  });
});
