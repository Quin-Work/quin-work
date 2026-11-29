/**
 * 后台 runtime 意外退出的横幅：只说明原因、可关闭，不改写会话状态。
 *
 * 两种原因的文案必须分得开——「系统内存不足」和「一般异常退出」对用户的下一步动作不同
 * （前者要腾内存，后者多半直接重试）。
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { QuinAgentRuntimeExitedEvent } from "@quin/services";
import { AgentRuntimeExitBanner } from "@/v4/AgentRuntimeExitBanner.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

function exitEvent(overrides: Partial<QuinAgentRuntimeExitedEvent> = {}): QuinAgentRuntimeExitedEvent {
  return {
    workspacePath: "/workspace",
    workspaceKey: "/workspace",
    runtimeIdentity: { generation: 1, identity: "rt-1", workspaceKey: "/workspace" },
    exitCode: 1,
    signal: null,
    exitedAt: 1_700_000_000_000,
    ...overrides,
  } as QuinAgentRuntimeExitedEvent;
}

function renderBanner(exit: QuinAgentRuntimeExitedEvent, onDismiss = vi.fn()) {
  const html = renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(AgentRuntimeExitBanner, { exit, onDismiss }),
    ),
  );
  return { html, onDismiss };
}

describe("AgentRuntimeExitBanner", () => {
  it("一般异常退出说明任务与子代理已中断", () => {
    const { html } = renderBanner(exitEvent());
    expect(html).toContain('role="status"');
    expect(html).toContain('data-testid="agent-runtime-exit-banner"');
    expect(html).toContain('data-exit-cause="unknown"');
    expect(html).toContain("后台运行时异常退出");
    expect(html).toContain("已中断");
  });

  it("内存耗尽单独给出原因", () => {
    const { html } = renderBanner(exitEvent({ cause: "native_out_of_memory" }));
    expect(html).toContain('data-exit-cause="native_out_of_memory"');
    expect(html).toContain("系统内存不足");
  });

  it("提供可点击的关闭按钮", () => {
    const { html } = renderBanner(exitEvent());
    // 关闭文案随界面语言变化；这里只钉住它是一个 button 且带文案。
    expect(html).toContain("<button");
    expect(html).toContain("关闭");
  });
});
