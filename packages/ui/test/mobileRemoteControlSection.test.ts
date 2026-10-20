// @vitest-environment jsdom
// 设置页「移动端」分节：远控面板必须拿到当前工作区的 remoteSessionId 与 activeTaskId，
// 否则 SSH/WSL 远程工作区在 main 进程会被拒绝建立 bridge，手机端也无法定位当前任务。
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileRemoteControlSection } from "@/settings/MobileRemoteControlSection.js";

const mocks = vi.hoisted(() => ({
  remoteSessionId: null as string | null,
  activeTaskId: undefined as string | undefined,
  dialogProps: undefined as
    | {
        workspacePath: string;
        workspaceIdentity?: string;
        remoteSessionId?: string;
        initialTaskId?: string;
      }
    | undefined,
}));

vi.mock("@/hooks/useResolvedRemoteWorkspaceSessionId.js", () => ({
  useResolvedRemoteWorkspaceSessionId: () => mocks.remoteSessionId,
}));
vi.mock("@/store/quinSessionStore.js", () => ({
  useQuinSessionStore: (selector: (state: unknown) => unknown) =>
    selector({ getWorkspaceState: () => ({ activeTaskId: mocks.activeTaskId }) }),
}));
vi.mock("@/WebRemoteControlDialog.js", () => ({
  WebRemoteControlDialog: (props: {
    workspacePath: string;
    workspaceIdentity?: string;
    remoteSessionId?: string;
    initialTaskId?: string;
  }) => {
    mocks.dialogProps = props;
    return createElement("div", { "data-testid": "web-remote-dialog" });
  },
}));
vi.mock("@/logger.js", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock("@/i18n/IntlProvider.js", () => ({
  useQuinIntl: () => ({ intl: { formatMessage: ({ id }: { id: string }) => id } }),
}));

describe("MobileRemoteControlSection", () => {
  beforeEach(() => {
    mocks.remoteSessionId = null;
    mocks.activeTaskId = undefined;
    mocks.dialogProps = undefined;
  });
  afterEach(() => cleanup());

  it("把当前工作区的 remoteSessionId 与 activeTaskId 传给远控面板", () => {
    mocks.remoteSessionId = "session-remote-1";
    mocks.activeTaskId = "task-42";

    render(
      createElement(MobileRemoteControlSection, {
        workspacePath: "/workspace/demo",
        workspaceIdentity: "ssh:demo",
      }),
    );

    expect(screen.getByTestId("web-remote-dialog")).toBeTruthy();
    expect(mocks.dialogProps).toMatchObject({
      workspacePath: "/workspace/demo",
      workspaceIdentity: "ssh:demo",
      remoteSessionId: "session-remote-1",
      initialTaskId: "task-42",
    });
  });

  it("本地工作区没有 remoteSessionId 时保持 undefined", () => {
    render(createElement(MobileRemoteControlSection, { workspacePath: "/workspace/local" }));

    expect(mocks.dialogProps?.remoteSessionId).toBeUndefined();
    expect(mocks.dialogProps?.initialTaskId).toBeUndefined();
  });
});
