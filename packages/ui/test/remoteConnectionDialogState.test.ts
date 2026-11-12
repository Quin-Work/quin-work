import { describe, expect, it } from "vitest";
import {
  getRemoteConnectionCompletionDialogState,
  getRemoteConnectionDirectoryFailureState,
  isRemoteConnectionFlowActive,
  type RemoteConnectionDialogSnapshot,
} from "@/lib/remoteConnectionDialogState.js";

const baseSnapshot: RemoteConnectionDialogSnapshot = {
  currentStep: "device",
  loading: false,
  connectedSessionId: null,
};

// 打开弹窗时的「重置 / 断点续跑」现在由 remote-connection-flow 的状态机自己持有
// （`step` + 最小化流程），本模块只保留三件事：流程是否仍在进行、连接完成后的落点、
// 目录阶段失败后的落点。
describe("remoteConnectionDialogState", () => {
  it("treats a minimized connecting flow as still active", () => {
    expect(isRemoteConnectionFlowActive({ ...baseSnapshot, loading: true })).toBe(true);
    expect(
      isRemoteConnectionFlowActive({ ...baseSnapshot, currentStep: "connecting", loading: true }),
    ).toBe(true);
  });

  it("treats a connected session as active even without loading", () => {
    expect(
      isRemoteConnectionFlowActive({ ...baseSnapshot, connectedSessionId: "session-1" }),
    ).toBe(true);
  });

  it("is inactive when nothing is loading and no session is connected", () => {
    expect(isRemoteConnectionFlowActive(baseSnapshot)).toBe(false);
  });

  it("reopens the dialog and stops at the connecting result step", () => {
    // 连接成功后先停在连接阶段，让用户明确点击「前往选择目录」再进入下一步。
    expect(getRemoteConnectionCompletionDialogState("success")).toEqual({
      open: true,
      step: "connecting",
    });
  });

  it("reopens minimized dialog at connecting step after connection fails", () => {
    expect(getRemoteConnectionCompletionDialogState("error")).toEqual({
      open: true,
      step: "connecting",
    });
  });

  it("goes straight to the directory step for the direct-to-directory flow", () => {
    expect(
      getRemoteConnectionCompletionDialogState("success", { directToDirectory: true }),
    ).toEqual({ open: true, step: "directory" });
  });

  it("returns to settings when directory finalization disposed the logical session", () => {
    expect(
      getRemoteConnectionDirectoryFailureState({
        connectedSessionId: "remote-session-1",
        sessionStillRegistered: false,
      }),
    ).toEqual({
      connectedSessionId: null,
      step: "settings",
    });
  });

  it("keeps directory services available for retry when the logical session survives", () => {
    expect(
      getRemoteConnectionDirectoryFailureState({
        connectedSessionId: "remote-session-1",
        sessionStillRegistered: true,
      }),
    ).toEqual({
      connectedSessionId: "remote-session-1",
      step: "directory",
    });
  });
});
