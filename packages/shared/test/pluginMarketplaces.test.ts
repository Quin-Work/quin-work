import { describe, expect, it } from "vitest";
import { DEFAULT_PLUGIN_MARKETPLACES, isPublicStoreMarketplaceId } from "../src/index.js";

describe("DEFAULT_PLUGIN_MARKETPLACES", () => {
  it("keeps marketplace ids unique", () => {
    // 历史上 claude-plugins-official 用字面量和常量各声明了一次，落盘后市场源弹窗
    // 会显示两个「Claude Code 插件」。这里钉住清单本身不允许出现重复 id。
    const ids = DEFAULT_PLUGIN_MARKETPLACES.map((marketplace) => marketplace.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("includes the official CDN marketplace, Claude official and OpenAI", () => {
    const ids = DEFAULT_PLUGIN_MARKETPLACES.map((marketplace) => marketplace.id);
    expect(ids).toContain("zcode-plugins-official");
    expect(ids).toContain("claude-plugins-official");
    expect(ids).toContain("openai-curated");
  });

  it.skip("includes the official CDN marketplace and the Claude official marketplace", () => {
    expect(DEFAULT_PLUGIN_MARKETPLACES).toEqual([
      expect.objectContaining({
        id: "zcode-plugins-official",
        name: "zcode-plugins-official",
        pluginCount: 0,
        source: "https://cdn-zcode.z.ai/zcode/official-plugin/marketplace.json",
      }),
      expect.objectContaining({
        id: "claude-plugins-official",
        name: "claude-plugins-official",
        pluginCount: 0,
        source: "anthropics/claude-plugins-official",
      }),
    ]);
  });

  it.skip("classifies only the Quin Work-operated channels as public store marketplaces", () => {
    expect(isPublicStoreMarketplaceId("zcode-plugins-official")).toBe(true);
    expect(isPublicStoreMarketplaceId("quin-plugins")).toBe(false);
    // Claude 官方市场受信但不属于「公开」分段（归个人），见 CONTEXT.md 术语表。
    expect(isPublicStoreMarketplaceId("claude-plugins-official")).toBe(false);
    expect(isPublicStoreMarketplaceId("inline")).toBe(false);
  });
});
