import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ActiveWorkSummary, PendingInteraction } from "@quin/shared/quin-protocol-v4";
import { ChatLoading } from "@/components/ai-elements/chat-loading.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import {
  hasChatLoadingBlockingActiveWork,
  hasChatLoadingBlockingInteraction,
} from "@/v4/chatLoadingVisibility.js";

function renderChatLoading() {
  return renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(ChatLoading, { loading: true }),
    ),
  );
}

describe("ChatLoading", () => {
  it("展示 Orbs 动效 + 「工作中」标签与已用时长（不再是旋转图标）", () => {
    const html = renderChatLoading();

    expect(html).toContain('data-quin-chat-loading-animate="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="加载中..."');
    // 图标槽固定 16px，替换动效时不改变文字对齐。
    expect(html).toContain("data-chat-loading-icon");
    expect(html).toContain("工作中");
    // 旧实现是 LoaderIcon 自旋；新实现是 SVG Orbs，不能再有旋转类。
    expect(html).not.toContain("animate-spin");
  });

  it("不处于 loading 时不渲染任何内容", () => {
    const html = renderToStaticMarkup(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(ChatLoading, { loading: false }),
      ),
    );
    expect(html).toBe("");
  });

  it.each([
    [
      "permission",
      {
        interactionId: "permission-1",
        kind: "permission",
        anchorRowId: 1,
        createdAt: 1,
        payload: {
          kind: "permission",
          toolCallId: "tool-1",
          toolName: "Bash",
          summary: "需要确认",
          detail: {},
          options: [],
        },
      },
    ],
    [
      "AskUserQuestion",
      {
        interactionId: "ask-1",
        kind: "userInput",
        anchorRowId: 2,
        createdAt: 2,
        payload: {
          kind: "userInput",
          prompt: "请选择",
          freeText: false,
          toolName: "AskUserQuestion",
          toolCallId: "tool-2",
        },
      },
    ],
  ] satisfies ReadonlyArray<readonly [string, PendingInteraction]>)(
    "%s pending interaction blocks ChatLoading",
    (_label, interaction) => {
      expect(hasChatLoadingBlockingInteraction([interaction])).toBe(true);
    },
  );

  // 软门禁（workspace-hook-trust-soft-gate.md D4）下 workspaceHookReview 不再阻塞
  // 聊天 loading——审核改为非阻塞的常驻提示条，用户可继续对话。
  it("does not treat workspaceHookReview as a ChatLoading blocker (soft gate)", () => {
    const interaction = {
      interactionId: "workspace-review-1",
      kind: "workspaceHookReview",
      anchorRowId: null,
      createdAt: 4,
      payload: { kind: "workspaceHookReview" },
    } as unknown as PendingInteraction;

    expect(hasChatLoadingBlockingInteraction([interaction])).toBe(false);
  });

  it("does not treat other userInput interactions as ChatLoading blockers", () => {
    const interaction: PendingInteraction = {
      interactionId: "plan-1",
      kind: "userInput",
      anchorRowId: 3,
      createdAt: 3,
      payload: {
        kind: "userInput",
        prompt: "批准计划",
        freeText: true,
        toolName: "ExitPlanMode",
        toolCallId: "tool-3",
      },
    };

    expect(hasChatLoadingBlockingInteraction([interaction])).toBe(false);
  });

  it.each([
    ["compact", true],
    ["goalVerifier", true],
    ["primaryTurn", false],
    ["foregroundSubagent", false],
    ["goalContinuation", false],
    ["turnSteer", false],
  ] satisfies ReadonlyArray<readonly [ActiveWorkSummary["kind"], boolean]>)(
    "%s active work blocker = %s",
    (kind, expected) => {
      expect(hasChatLoadingBlockingActiveWork([{ kind, startedAt: 1 }])).toBe(expected);
    },
  );
});
