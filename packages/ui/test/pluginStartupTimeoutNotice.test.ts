import { beforeEach, describe, expect, it } from "vitest";
import type { QuinPluginDiagnostic } from "@quin/shared";
import {
  hasPluginStartupTimeoutDiagnostic,
  markPluginStartupTimeoutNotified,
  resetPluginStartupTimeoutNotice,
} from "../src/store/pluginStartupTimeoutNotice.js";

/**
 * 启动超时提示的「只出一次」闸门。
 *
 * 失败形态是静默的：漏了提示，用户只看到插件列表空空却不知道为什么；闸门失效，
 * 每次刷新插件列表都弹一次，很快被用户当成噪音忽略。
 */

const timeoutDiagnostic: QuinPluginDiagnostic = {
  code: "plugin_startup_timeout",
  message: "Plugin startup timed out. Plugins are unavailable until the Agent restarts.",
  severity: "warning",
};

beforeEach(() => {
  resetPluginStartupTimeoutNotice();
});

describe("pluginStartupTimeoutNotice", () => {
  it("只认启动预算超时这条诊断，其它诊断不触发提示", () => {
    expect(hasPluginStartupTimeoutDiagnostic([timeoutDiagnostic])).toBe(true);
    expect(
      hasPluginStartupTimeoutDiagnostic([
        { code: "plugin_source_missing", message: "x", severity: "warning" },
      ]),
    ).toBe(false);
    expect(hasPluginStartupTimeoutDiagnostic(undefined)).toBe(false);
    expect(hasPluginStartupTimeoutDiagnostic([])).toBe(false);
  });

  it("同一进程内只提示一次：反复刷新插件列表不再弹窗", () => {
    expect(markPluginStartupTimeoutNotified()).toBe(true);
    expect(markPluginStartupTimeoutNotified()).toBe(false);
    expect(markPluginStartupTimeoutNotified()).toBe(false);
  });

  it("重置后可以再次提示（测试隔离用，不是产品行为）", () => {
    expect(markPluginStartupTimeoutNotified()).toBe(true);
    resetPluginStartupTimeoutNotice();
    expect(markPluginStartupTimeoutNotified()).toBe(true);
  });
});
