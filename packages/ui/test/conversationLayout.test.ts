import { describe, expect, it } from "vitest";
import { getConversationContentWidthClassName } from "@/v4/conversationLayout.js";

/**
 * 状态胶囊不再占消息列侧边空间（3.15）：宽度只剩「草稿空态 / 正式会话」两档，
 * 旧的 1280px 断点与 24rem 侧栏偏移必须彻底消失——它们会让内容列在面板状态变化时跳变。
 */
describe("conversationLayout content width", () => {
  it("keeps a true draft on the compact width", () => {
    expect(getConversationContentWidthClassName({ centeredEmptyLayout: true })).toBe("max-w-2xl");
  });

  it("uses one stable wide width for a real conversation", () => {
    expect(getConversationContentWidthClassName({ centeredEmptyLayout: false })).toBe(
      "w-full max-w-6xl",
    );
  });

  it("no longer carries the 1280px breakpoint or the 24rem status-panel offset", () => {
    const className = getConversationContentWidthClassName({ centeredEmptyLayout: false });
    expect(className).not.toContain("@min-[1280px]");
    expect(className).not.toContain("24rem");
  });
});
