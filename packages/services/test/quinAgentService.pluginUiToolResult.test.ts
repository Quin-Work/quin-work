import { describe, expect, it, vi } from "vitest";
import { V4_NOTIFICATIONS } from "@quin/shared/quin-protocol-v4";
import type { QuinAgentPluginUiToolResult } from "../src/agent-runtime/quinAgent.js";

const UI_NOTICE = {
  sessionId: "background",
  toolCallId: "open-1",
  serverName: "plugin:editor:editor",
  ui: { pluginId: "editor@example", resourceUri: "ui://editor" },
  input: { file: "drawing.png" },
};

describe("quinAgentService 插件 UI 工具结果通知", () => {
  it("严格校验后按 workspace 转发窗口级 UI 工具结果", async () => {
    let notificationListener:
      | ((notification: { method: string; params?: unknown }) => void)
      | null = null;
    const request = vi.fn(async () => ({ sessions: [] }));

    vi.resetModules();
    vi.doMock("../src/agent-runtime/quinAgentProcessManager.js", () => ({
      QuinAgentProcessManager: class {
        onRuntimeLifecycle() {
          return { dispose() {} };
        }
        onRuntimeRestarted() {
          return { dispose() {} };
        }
        async getClient() {
          return {
            request,
            transportKind: "stdio",
            onNotification: (
              listener: (notification: { method: string; params?: unknown }) => void,
            ) => {
              notificationListener = listener;
              return { dispose() {} };
            },
            onRequest: () => ({ dispose() {} }),
            onClose: () => ({ dispose() {} }),
          };
        }
        disposeAll() {}
        async disposeAllAndWait() {}
      },
    }));
    const { createQuinAgentService } = await import("../src/agent-runtime/quinAgentService.js");
    const service = createQuinAgentService();
    const received: QuinAgentPluginUiToolResult[] = [];
    const subscription = service.onDynamicPluginUiToolResult()((event) => received.push(event));

    try {
      await service.listSessions({ workspacePath: "/workspace" });
      notificationListener?.({
        method: V4_NOTIFICATIONS.pluginUiToolResult,
        params: UI_NOTICE,
      });
      expect(received).toEqual([{ ...UI_NOTICE, workspacePath: "/workspace" }]);

      // 未知字段与失败 UI 都必须 fail closed：renderer 会据此创建沙箱。
      notificationListener?.({
        method: V4_NOTIFICATIONS.pluginUiToolResult,
        params: { ...UI_NOTICE, unexpected: true },
      });
      notificationListener?.({
        method: V4_NOTIFICATIONS.pluginUiToolResult,
        params: { ...UI_NOTICE, ui: { ...UI_NOTICE.ui, isError: true } },
      });
      expect(received).toHaveLength(1);
    } finally {
      subscription.dispose();
      await service.disposeAllAndWait();
    }
  });
});
