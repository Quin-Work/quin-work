// @vitest-environment jsdom
/**
 * 上下文容量面板不再承载额度重置提醒 / 「剩余额度」区块。
 * 这里锁住移除后的契约：即使额度侧仍有提醒状态，面板也只渲染上下文容量。
 */
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ChatContextUsage } from "@/chat-input-toolbar/contextUsage.js";

const state = vi.hoisted(() => ({
  phase: "initial" as "initial" | "urgent" | null,
  dismiss: vi.fn(),
}));
vi.mock("@/chat-input-toolbar/contextQuotaResetOpportunityReminder.js", async (original) => ({
  ...(await original<object>()),
  resolveContextQuotaResetOpportunityReminder: () =>
    state.phase && { count: 1, phase: state.phase, opportunityKey: "test", remainingSeconds: 120 },
  contextQuotaResetOpportunityDismissalStore: {
    subscribe: () => () => {},
    getSnapshot: () => null,
    dismiss: state.dismiss,
  },
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    intl: { formatMessage: ({ id }: { id: string }) => id },
    locale: "en-US",
  }),
}));
afterEach(() => {
  cleanup();
  state.dismiss.mockClear();
  state.phase = "initial";
});

it.each(["initial", "urgent"] as const)(
  "does not render quota reset portals or remaining quota in the context panel (%s)",
  (phase) => {
    state.phase = phase;
    render(
      createElement(ChatContextUsage, {
        intl: { formatMessage: ({ id }: { id: string }) => id } as never,
        locale: "en-US",
        selectedProvider: "glm",
        taskUsage: { used: 1, size: 100 },
      }),
    );

    expect(screen.getByRole("button", { name: "chat.contextUsage" })).toBeTruthy();
    expect(document.querySelector(`[data-context-reset-reminder="${phase}"]`)).toBeNull();
    expect(document.body.textContent).not.toContain("sidebar.usage.plan.title");
  },
);
