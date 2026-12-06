// @vitest-environment jsdom

/**
 * 手机远控页的插件 Hook 信任只读呈现。
 *
 * RPC 层已按 `workspace_hook_trust_remote_read_only` 拒绝远端写入，界面若继续渲染授权 /
 * 撤销按钮，用户点下去只会「没反应」。这组用例把「远端不给按钮、但仍要看得到状态」钉住，
 * 与项目目录插件信任的 `canDecide` 同一口径。纯逻辑见 `pluginHookTrustView.test.ts`。
 */

import type { PluginHookDetail } from "@quin/shared";
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { HooksList, type PluginHookRow } from "@/settings/HooksList.js";

function pluginRow(hookTrusted: boolean | undefined): PluginHookRow {
  return {
    detail: { event: "PreToolUse", command: "node ./hook.js" } as PluginHookDetail,
    pluginEnabled: true,
    pluginId: "demo-plugin",
    pluginName: "Demo Plugin",
    ...(hookTrusted === undefined ? {} : { hookTrusted }),
    pluginScope: "user",
  };
}

function renderList(isWebRemoteControl: boolean, hookTrusted: boolean | undefined) {
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(
        TooltipProvider,
        null,
        createElement(HooksList, {
          compatibilityHooks: [],
          editableHooks: [],
          operatingHookId: null,
          pluginHooks: [pluginRow(hookTrusted)],
          isWebRemoteControl,
          onEdit: () => undefined,
          onImport: async () => undefined,
          onToggle: async () => undefined,
          onTogglePluginHookTrust: async () => undefined,
        }),
      ),
    ),
  );
}

afterEach(() => cleanup());

describe("手机远控页 Hook 信任只读呈现", () => {
  it("未授权：无授权按钮，显示待桌面端授权 + 只读提示", () => {
    renderList(true, false);
    expect(screen.queryByRole("button", { name: "授权运行" })).toBeNull();
    expect(screen.queryByRole("button", { name: "撤销授权" })).toBeNull();
    expect(screen.getByText("待桌面端授权")).toBeTruthy();
    expect(screen.getByTestId("plugin-hook-trust-read-only").textContent).toBe(
      "插件 Hook 信任只能在桌面端决定",
    );
  });

  it("已授权：无撤销按钮，显示已授权 + 只读提示", () => {
    renderList(true, true);
    expect(screen.queryByRole("button", { name: "撤销授权" })).toBeNull();
    expect(screen.getByText("已授权")).toBeTruthy();
    expect(screen.getByTestId("plugin-hook-trust-read-only").textContent).toBe(
      "插件 Hook 信任只能在桌面端决定",
    );
  });

  it("桌面本地窗口仍渲染授权按钮", () => {
    renderList(false, false);
    expect(screen.getByRole("button", { name: "授权运行" })).toBeTruthy();
    expect(screen.queryByTestId("plugin-hook-trust-read-only")).toBeNull();
  });
});
