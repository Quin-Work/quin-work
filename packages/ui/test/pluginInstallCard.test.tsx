// @vitest-environment jsdom
// 插件安装审批卡片：只发 install / skip 两种应答；应答被拒时显示「响应失败」而不是静默停住。
// 取消不走卡片（会话中断由宿主收口），所以这里不测取消按钮。
import { createElement, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PluginInstallRequestPayload } from "@quin/shared/quin-protocol-v4";
import { PluginInstallCard } from "@/v4/PluginInstallCard.js";

vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({
    locale: "zh-CN",
    intl: { formatMessage: ({ id }: { id: string }) => id },
  }),
}));
vi.mock("@/components/PluginIcon.js", () => ({
  PluginIcon: ({ src }: { src?: string }) => createElement("img", { "data-testid": "icon", src }),
}));
vi.mock("@/components/ui/button.js", () => ({
  Button: ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) =>
    createElement("button", props, children),
}));

function request(overrides: Partial<PluginInstallRequestPayload> = {}): PluginInstallRequestPayload {
  return {
    name: "mail-helper",
    displayName: "邮件助手",
    reason: "检测到你在配置邮件能力",
    action: "install",
    scope: "user",
    ...overrides,
  } as PluginInstallRequestPayload;
}

describe("插件安装卡片", () => {
  afterEach(() => {
    cleanup();
  });

  it("渲染插件名、推荐理由与作用域文案", () => {
    render(createElement(PluginInstallCard, { request: request(), onRespond: vi.fn(async () => true) }));

    expect(screen.getByTestId("plugin-install-card")).toBeTruthy();
    expect(screen.getByText("邮件助手")).toBeTruthy();
    expect(screen.getByText("检测到你在配置邮件能力")).toBeTruthy();
    expect(screen.getByText("plugin.discovery.userInstall")).toBeTruthy();
    expect(screen.getByTestId("plugin-install-confirm")).toBeTruthy();
    expect(screen.getByTestId("plugin-install-skip")).toBeTruthy();
  });

  it("优先使用与界面语言匹配的译文，缺省回退原始字段", () => {
    render(
      createElement(PluginInstallCard, {
        request: request({
          displayName: "Mail Helper",
          displayNameI18n: { "zh-CN": "邮件助手", "en-US": "Mail Helper" },
        }),
        onRespond: vi.fn(async () => true),
      }),
    );

    expect(screen.getByText("邮件助手")).toBeTruthy();
    expect(screen.queryByText("Mail Helper")).toBeNull();
  });

  it("工作区作用域显示「在工作区安装并启用」一类的文案", () => {
    render(
      createElement(PluginInstallCard, {
        request: request({ scope: "workspace", action: "enable" }),
        onRespond: vi.fn(async () => true),
      }),
    );

    expect(screen.getByText("plugin.discovery.workspaceEnable")).toBeTruthy();
    expect(screen.getByText("plugin.discovery.enableInWorkspace")).toBeTruthy();
  });

  it("点「安装」与「跳过」分别回传对应选项", async () => {
    const onRespond = vi.fn(async () => true);
    render(createElement(PluginInstallCard, { request: request(), onRespond }));

    fireEvent.click(screen.getByTestId("plugin-install-confirm"));
    await waitFor(() => expect(onRespond).toHaveBeenCalledWith("install"));

    fireEvent.click(screen.getByTestId("plugin-install-skip"));
    await waitFor(() => expect(onRespond).toHaveBeenCalledWith("skip"));
  });

  it("应答被拒时显示失败提示，而不是停在原地无反馈", async () => {
    render(
      createElement(PluginInstallCard, {
        request: request(),
        onRespond: vi.fn(async () => false),
      }),
    );

    fireEvent.click(screen.getByTestId("plugin-install-confirm"));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(
      "plugin.discovery.responseFailed",
    ));
  });

  it("应答抛错同样落到失败态", async () => {
    render(
      createElement(PluginInstallCard, {
        request: request(),
        onRespond: vi.fn(async () => {
          throw new Error("transport closed");
        }),
      }),
    );

    fireEvent.click(screen.getByTestId("plugin-install-skip"));

    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
  });
});
