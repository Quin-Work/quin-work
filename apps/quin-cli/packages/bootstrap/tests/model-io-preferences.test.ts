import { describe, expect, it, vi } from "vitest";
import { quinWorkspaceUpdateModelIoPreferencesResultSchema } from "@quin/shared";
import { updateModelIoPreferences } from "../src/quin-protocol/model-io-preferences.js";
import type { QuinProtocolAgentServerContext } from "../src/quin-protocol/server-types.js";
import { createFakeApp } from "./helpers/fake-quin-app.js";

const workspace = {
  workspacePath: "/workspace/app",
  workspaceKey: "/workspace/app",
};

describe("ModelIO runtime preferences", () => {
  it("applies full retention to resident apps and caches it for future apps", async () => {
    const setModelIoFullRetentionEnabled = vi.fn();
    const setModelIoPersistEnabled = vi.fn();
    const context = {
      appRuntimePreferences: {
        askUserQuestionAutoResolutionEnabled: true,
        modelIoFullRetentionEnabled: false,
        offPeakToolEnabled: false,
      },
      sessions: new Map([
        [
          "sess_model_io",
          {
            app: createFakeApp(undefined, {
              setModelIoFullRetentionEnabled,
              setModelIoPersistEnabled,
            }),
          },
        ],
      ]),
    } as unknown as QuinProtocolAgentServerContext;

    const result = quinWorkspaceUpdateModelIoPreferencesResultSchema.parse(
      await updateModelIoPreferences(context, {
        workspace,
        preferences: { fullRetentionEnabled: true },
      }),
    );

    // 总开关 persistEnabled 缺省继承 fullRetentionEnabled；命中计入 updatedSessionCount。
    expect(result).toEqual({
      workspace,
      persistEnabled: true,
      fullRetentionEnabled: true,
      updatedSessionCount: 1,
    });
    expect(context.appRuntimePreferences.modelIoFullRetentionEnabled).toBe(true);
    expect(setModelIoPersistEnabled).toHaveBeenCalledWith(true);
    expect(setModelIoFullRetentionEnabled).toHaveBeenCalledWith(true);
  });
});
