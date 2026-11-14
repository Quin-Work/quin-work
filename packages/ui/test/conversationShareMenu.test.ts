// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip.js";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));

afterEach(async () => {
  cleanup();
  const { useConversationShareSelectionStore } =
    await import("@/store/conversationShareSelectionStore.js");
  useConversationShareSelectionStore.getState().resetForTests();
});

describe("ConversationShareMenu", () => {
  it("点击入口打开分享浮窗：默认全选、浮窗承担后续设置", async () => {
    const { ConversationShareMenu } = await import("@/ConversationShareMenu.js");
    const { getConversationShareDraft, useConversationShareSelectionStore } =
      await import("@/store/conversationShareSelectionStore.js");
    render(
      createElement(
        TooltipProvider,
        { delayDuration: 0 },
        createElement(ConversationShareMenu, { taskId: "task-42" }),
      ),
    );

    const trigger = screen.getByRole("button", { name: "conversationShare.trigger" });
    expect(trigger.getAttribute("data-share-session")).toBe("task-42");
    expect(trigger.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(trigger);
    expect(
      getConversationShareDraft(useConversationShareSelectionStore.getState(), "task-42"),
    ).toMatchObject({ open: true, accessMode: "public_importable" });
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  });

  it("再次点击关闭浮窗，但不影响其它会话的草稿与 dock 状态", async () => {
    const { ConversationShareMenu } = await import("@/ConversationShareMenu.js");
    const { getConversationShareDraft, useConversationShareSelectionStore } =
      await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();
    store.openShare("task-42");
    store.openShare("task-other");
    store.updateDockState("task-other", { title: "另一会话" });
    const otherDraft = useConversationShareSelectionStore.getState().drafts["task-other"];
    const otherDock = useConversationShareSelectionStore.getState().dockStates["task-other"];

    render(
      createElement(
        TooltipProvider,
        { delayDuration: 0 },
        createElement(ConversationShareMenu, { taskId: "task-42" }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "conversationShare.trigger" }));
    const state = useConversationShareSelectionStore.getState();
    expect(getConversationShareDraft(state, "task-42").open).toBe(false);
    expect(state.drafts["task-other"]).toBe(otherDraft);
    expect(state.dockStates["task-other"]).toBe(otherDock);
  });

  it("发布过程中禁止通过顶部入口关闭浮窗", async () => {
    const { ConversationShareMenu } = await import("@/ConversationShareMenu.js");
    const { useConversationShareSelectionStore } =
      await import("@/store/conversationShareSelectionStore.js");
    const store = useConversationShareSelectionStore.getState();
    store.openShare("task-42");
    store.updateDockState("task-42", { publishing: true });
    render(
      createElement(
        TooltipProvider,
        { delayDuration: 0 },
        createElement(ConversationShareMenu, { taskId: "task-42" }),
      ),
    );
    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(useConversationShareSelectionStore.getState().drafts["task-42"]?.open).toBe(true);
  });

  it.skip.each([false, true])(
    "与工具栏共用尺寸和图标，Windows caption=%s",
    async (useWindowsCaptionSpacing) => {
      const { ConversationShareMenu } = await import("@/ConversationShareMenu.js");
      render(
        createElement(
          TooltipProvider,
          { delayDuration: 0 },
          createElement(ConversationShareMenu, {
            taskId: "task-42",
            useWindowsCaptionSpacing,
          }),
        ),
      );
      const trigger = screen.getByRole("button", { name: "conversationShare.trigger" });
      expect(trigger.getAttribute("data-size")).toBe("icon-md");
      expect(trigger.className).toContain(useWindowsCaptionSpacing ? "ms-3" : "ms-2.5");
      expect(trigger.className.includes("h-full")).toBe(useWindowsCaptionSpacing);
      expect(trigger.querySelector("svg.size-4")).not.toBeNull();
      expect(trigger.querySelector("[style]")).toBeNull();
    },
  );
});
