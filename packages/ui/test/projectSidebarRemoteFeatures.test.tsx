// @vitest-environment jsdom
import { createElement, createRef, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  IRemoteProjectService,
  ProjectSidebarHostProps,
  ProjectTree,
  RemoteProjectDirectory,
  RemoteProjectHost,
  VirtualProject,
} from "@/project-sidebar/contract.js";
import { useProjectTaskNavigation } from "@/project-sidebar/useProjectTaskNavigation.js";
import { useProjectFileTree } from "@/project-sidebar/useProjectFileTree.js";
import { useProjectConnectionDiagnostics } from "@/project-sidebar/useProjectConnectionDiagnostics.js";
import {
  RemoteProjectRowDetails,
  remoteProjectDetailsScope,
  resolveRemoteHostConnectionStatus,
} from "@/project-sidebar/RemoteProjectRowDetails.js";
import { TabStoreProvider } from "@/store/TabStoreProvider.js";
import { useRemoteWorkspaceSessionStore } from "@/store/remoteWorkspaceSessionStore.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";

/**
 * 侧栏远端三件能力的接线回归：
 * 1) 远端任务导航必须先过连接门（Root 在途重连未结束时不得绑定目录、不得提交选择）；
 * 2) 连接诊断按 Host 合并「设备错误」与「本次项目读取错误」；
 * 3) 项目行的连接详情浮层挂在行内，展示事实全部来自 Host 投影与诊断。
 *
 * 全部断言只依赖侧栏自身的输入（能力包 + 目录投影），不触网、不启远端进程。
 */

const HOST_ID = "remote:docker:devbox";
const WORKSPACE_PATH = "/srv/app";
const IDENTITY = `${HOST_ID}:${WORKSPACE_PATH}`;

const host: RemoteProjectHost = {
  id: HOST_ID,
  membershipId: "m1",
  kind: "docker",
  target: { kind: "docker", container: "devbox" },
  position: 0,
  connectionStatus: "online",
};

const project = {
  id: "p1",
  hostId: HOST_ID,
  name: "远端应用",
  nameOverridden: false,
  roots: [{ rootPath: WORKSPACE_PATH, position: 0, isPrimary: true }],
  position: 0,
  pinned: false,
  deleted: false,
  createdAt: 1,
  updatedAt: 1,
} as unknown as VirtualProject;

const tree = {
  projects: [project],
  tasks: [
    {
      taskId: "t1",
      projectId: "p1",
      hostId: HOST_ID,
      pinned: false,
      archived: false,
      workspacePath: WORKSPACE_PATH,
      workspaceIdentity: IDENTITY,
      title: "远端任务",
      mode: "build",
      traceId: "t1",
      createdAt: 1,
      updatedAt: 2,
    },
  ],
} as unknown as ProjectTree;

const directory: RemoteProjectDirectory = { hosts: [host], entries: [] };

afterEach(() => {
  cleanup();
  useRemoteWorkspaceSessionStore.setState({
    sessionsById: {},
    sessionIdByWorkspacePath: {},
    sessionIdByWorkspaceIdentity: {},
  });
});

describe("远端任务导航前的连接门禁", () => {
  beforeEach(() => {
    // 目录已有可信 attachment：导航应复用该 session，只等 Root 的在途重连结束。
    useRemoteWorkspaceSessionStore.getState().registerSession({
      sessionId: "s1",
      workspaceIdentity: IDENTITY,
      services: {} as never,
    });
  });

  it("在途重连未结束时先等门，结束后才绑定目录并提交选择", async () => {
    const onSelectTask = vi.fn(async () => {});
    const onSelectRemoteProject = vi.fn(async () => {});
    const connectHost = vi.fn(async () => host);
    const remoteService = {
      readDirectory: async () => directory,
      connectHost,
    } as unknown as IRemoteProjectService;
    const props = (reconnecting: string[]): ProjectSidebarHostProps => ({
      workspacePath: "/local/ws",
      onSelectTask,
      onSelectRemoteProject,
      onCancelRemoteProject: async () => {},
      onConnectRemote: async () => "s-new",
      reconnectingRemoteWorkspaceKeys: reconnecting,
    });
    const { result, rerender } = renderHook(
      ({ reconnecting }: { reconnecting: string[] }) =>
        useProjectTaskNavigation(props(reconnecting), tree, remoteService),
      {
        initialProps: { reconnecting: [IDENTITY] },
        wrapper: ({ children }: { children: ReactNode }) =>
          createElement(TabStoreProvider, null, children),
      },
    );

    let navigation: Promise<unknown> | undefined;
    await act(async () => {
      navigation = result.current(WORKSPACE_PATH, "t1", IDENTITY);
      await Promise.resolve();
    });
    // 门还没开：既不能连设备，也不能绑定目录或提交选择。
    expect(connectHost).not.toHaveBeenCalled();
    expect(onSelectRemoteProject).not.toHaveBeenCalled();
    expect(onSelectTask).not.toHaveBeenCalled();

    rerender({ reconnecting: [] });
    await act(async () => {
      await navigation;
    });
    await waitFor(() => expect(onSelectTask).toHaveBeenCalled());
    expect(onSelectRemoteProject).toHaveBeenCalledWith(
      "s1",
      WORKSPACE_PATH,
      undefined,
      IDENTITY,
      expect.any(Function),
    );
    expect(onSelectTask).toHaveBeenCalledWith(
      WORKSPACE_PATH,
      "t1",
      IDENTITY,
      "s1",
      undefined,
    );
  });
});

describe("文件树目标解析", () => {
  it("项目行「查看文件」把 root 解析成带身份的远端目标后交回文件面板", async () => {
    // 目录已有可信 attachment：解析只复用 session，不新建连接。
    useRemoteWorkspaceSessionStore.getState().registerSession({
      sessionId: "s1",
      workspaceIdentity: IDENTITY,
      services: {} as never,
    });
    const onOpenFileManager = vi.fn();
    const onConnectRemote = vi.fn(async () => "s-new");
    const props = {
      workspacePath: "/local/ws",
      onSelectTask: () => {},
      onOpenFileManager,
      onConnectRemote,
      onSelectRemoteProject: async () => {},
      onCancelRemoteProject: async () => {},
    } as ProjectSidebarHostProps;
    const remoteService = {
      readDirectory: async () => directory,
      connectHost: async () => host,
    } as unknown as IRemoteProjectService;
    const { result } = renderHook(() => useProjectFileTree(props, directory, remoteService));

    await act(async () => {
      await result.current.openFiles(project, WORKSPACE_PATH);
    });

    expect(onConnectRemote).not.toHaveBeenCalled();
    expect(onOpenFileManager).toHaveBeenCalledWith({
      workspacePath: WORKSPACE_PATH,
      workspaceName: "远端应用",
      workspaceIdentity: IDENTITY,
      workspaceRemoteSessionId: "s1",
    });
  });
});

describe("连接诊断数据映射", () => {
  it("在线设备用本次项目读取错误，离线设备保留设备错误，缺错误时回落到身份级错误", () => {
    const offlineHost: RemoteProjectHost = {
      id: "remote:docker:other",
      membershipId: "m2",
      kind: "docker",
      target: { kind: "docker", container: "other" },
      position: 1,
      connectionStatus: "offline",
      lastConnectionError: "握手失败",
    };
    const silentHost: RemoteProjectHost = {
      ...offlineHost,
      id: "remote:docker:silent",
      lastConnectionError: undefined,
    };
    const props = {
      workspacePath: "/local/ws",
      onSelectTask: () => {},
      remoteWorkspaceErrorByWorkspaceKey: {
        [`${HOST_ID}:${WORKSPACE_PATH}`]: "旧的身份级错误",
        [`${offlineHost.id}:${WORKSPACE_PATH}`]: "身份级错误",
        [`${silentHost.id}:${WORKSPACE_PATH}`]: "身份级错误",
      },
      reconnectingRemoteWorkspaceKeys: [],
    } as ProjectSidebarHostProps;
    const readErrors = new Map([[HOST_ID, "远端 SQLite 打不开"]]);
    const { result } = renderHook(() =>
      useProjectConnectionDiagnostics(
        { hosts: [host, offlineHost, silentHost], entries: [] },
        props,
        readErrors,
      ),
    );

    // 在线设备：读取失败比旧的身份级错误更可信（Host 里的连接状态仍是 online）。
    expect(result.current.get(HOST_ID)?.error).toBe("远端 SQLite 打不开");
    // 离线设备：设备自己的失败原因优先于身份级错误。
    expect(result.current.get(offlineHost.id)?.error).toBe("握手失败");
    // 没有设备错误时，才回落到身份级错误。
    expect(result.current.get(silentHost.id)?.error).toBe("身份级错误");
  });

  it("重连态优先于 Host 终态，缺现态时按上次结果区分连过与失败", () => {
    expect(resolveRemoteHostConnectionStatus(host, true)).toBe("connecting");
    expect(resolveRemoteHostConnectionStatus(host, false)).toBe("online");
    expect(
      resolveRemoteHostConnectionStatus({ lastConnectionStatus: "connected" }, false),
    ).toBe("online");
    expect(resolveRemoteHostConnectionStatus({ lastConnectionStatus: "failed" }, false)).toBe(
      "failed",
    );
    expect(resolveRemoteHostConnectionStatus({}, false)).toBe("offline");
  });
});

describe("远端项目行的连接详情浮层", () => {
  it("挂在行内锚点旁，展示设备名、主目录与诊断错误", async () => {
    const onReconnect = vi.fn(async () => {});
    const anchorRef = createRef<HTMLDivElement>();
    const view = render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          "div",
          { ref: anchorRef, "data-testid": "row" },
          createElement(RemoteProjectRowDetails, {
            project,
            remoteHost: host,
            deviceLabel: "devbox",
            diagnostics: { error: "远端 SQLite 打不开" },
            anchorRef,
            onReconnect,
          }),
        ),
      ),
    );

    // 作用域口径与导航一致：主目录 + 由 Host 拼出的身份。
    expect(remoteProjectDetailsScope(project, host)).toEqual({
      rootPath: WORKSPACE_PATH,
      workspaceIdentity: IDENTITY,
    });
    const trigger = view.container.querySelector<HTMLButtonElement>(
      "[data-remote-project-details-trigger]",
    );
    expect(trigger).toBeTruthy();
    expect(trigger?.getAttribute("aria-label")).toContain("devbox");
    // 在线设备带读取错误 → 详情入口直接显示失败态，而不是「已连接」。
    expect(trigger?.textContent).toContain("连接失败");

    fireEvent.click(trigger!);
    await waitFor(() =>
      expect(document.querySelector("[data-remote-project-details]")).toBeTruthy(),
    );
    const details = document.querySelector("[data-remote-project-details]");
    expect(details?.getAttribute("data-remote-project-details")).toBe(IDENTITY);
    expect(details?.textContent).toContain(WORKSPACE_PATH);
    expect(details?.textContent).toContain("devbox");
    expect(details?.textContent).toContain("远端 SQLite 打不开");
  });
});
