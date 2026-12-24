import { afterEach, describe, expect, it } from "vitest";
import { featureSuggestedPrompts } from "@/v4/featureSuggestedPrompts.js";
import {
  getRecommendedPromptsForPane,
  registerRecommendedPromptPane,
  unregisterRecommendedPromptPane,
} from "@/v4/featureSuggestedPromptRotation.js";

const paneId = "office-icons-test";
afterEach(() => {
  unregisterRecommendedPromptPane(paneId);
});

describe("主动任务推荐图标本地化", () => {
  it("所有推荐项的 iconUrl 均为本地打包资源，不含远端 http 地址", () => {
    expect(featureSuggestedPrompts.length).toBeGreaterThan(0);
    for (const item of featureSuggestedPrompts) {
      expect(item.iconUrl, item.id).toBeTruthy();
      expect(item.iconUrl, item.id).not.toMatch(/^https?:\/\//);
    }
  });

  it("办公池仍能选出 3 条且图标互不相同", () => {
    registerRecommendedPromptPane(paneId, "office");
    const items = getRecommendedPromptsForPane(paneId, "office");
    expect(items).toHaveLength(3);
    expect(new Set(items.map((item) => item.iconUrl)).size).toBe(3);
  });
});
