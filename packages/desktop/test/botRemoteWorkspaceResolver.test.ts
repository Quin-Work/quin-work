import { describe, expect, it, vi } from "vitest";
import {
  buildRemoteWorkspaceIdentity,
  buildServerRemoteWorkspaceIdentity,
  type RemoteTarget,
} from "@quin/shared";
import { resolveBotRemoteWorkspace } from "../src/host/botRemoteWorkspaceResolver.js";
import type { SourceServerDirectory } from "../src/host/sourceServerDirectory.js";
import type { WindowRemoteLogicalSessionSnapshot } from "../src/host/windowRemoteConnectionRegistry.js";

const SERVER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_SERVER_ID = "22222222-2222-4222-8222-222222222222";
const PREFERRED_PROFILE_ID = "33333333-3333-4333-8333-333333333333";
const RECENT_PROFILE_ID = "44444444-4444-4444-8444-444444444444";

const sshTarget: RemoteTarget = {
  kind: "ssh",
  host: "dev.example.com",
  port: 22,
  username: "dev",
};
const serverTarget: RemoteTarget = {
  kind: "server",
  url: "https://dev.example.com/s",
  serverId: SERVER_ID,
};

function serverRecord(sourceServerId: string, preferredProfileId?: string) {
  return {
    sourceServerId,
    displayName: "dev",
    installState: "installed" as const,
    declaredWorkspaces: [],
    ...(preferredProfileId ? { preferredProfileId } : {}),
  };
}

function profile(profileId: string, sourceServerId: string, lastConnectedAt: number) {
  return {
    profileId,
    sourceServerId,
    transport: "ssh" as const,
    target: sshTarget,
    createdAt: lastConnectedAt,
    lifecycleState: "active" as const,
    lastConnectedAt,
  };
}

function onlineSession(
  overrides: Partial<WindowRemoteLogicalSessionSnapshot> = {},
): WindowRemoteLogicalSessionSnapshot {
  return {
    sourceServerId: SERVER_ID,
    remoteSessionId: "session-1",
    requestId: "request-1",
    target: sshTarget,
    workspacePath: "/work/a",
    workspaceIdentity: buildServerRemoteWorkspaceIdentity({
      serverId: SERVER_ID,
      workspacePath: "/work/a",
    }),
    generation: 1,
    state: "online",
    sourceAvailability: "online",
    ...overrides,
  };
}

function createDeps(options: {
  snapshot: {
    servers?: ReturnType<typeof serverRecord>[];
    profiles?: ReturnType<typeof profile>[];
    workspaceHistory?: unknown[];
  };
  sessions?: WindowRemoteLogicalSessionSnapshot[];
  legacyTarget?: RemoteTarget | null;
}) {
  const snapshot = {
    servers: options.snapshot.servers ?? [],
    profiles: options.snapshot.profiles ?? [],
    workspaceHistory: options.snapshot.workspaceHistory ?? [],
  };
  const resolveProfileTarget = vi.fn(async (profileId: string) => {
    if (profileId !== PREFERRED_PROFILE_ID) throw new Error("unexpected profile");
    return sshTarget as Exclude<RemoteTarget, { kind: "server" }>;
  });
  return {
    directory: {
      snapshot: async () => snapshot,
      resolveProfileTarget,
    } as unknown as Pick<SourceServerDirectory, "snapshot" | "resolveProfileTarget">,
    listSessions: () => options.sessions ?? [],
    ...(options.legacyTarget === undefined
      ? {}
      : { getLegacyServerTarget: async () => options.legacyTarget ?? null }),
    resolveProfileTarget,
  };
}

describe("resolveBotRemoteWorkspace", () => {
  it("非远程 workspace 身份不参与 R3 解析", async () => {
    const deps = createDeps({ snapshot: {} });
    expect(
      await resolveBotRemoteWorkspace(
        { workspacePath: "/local/project", workspaceIdentity: "/local/project" },
        "lookup",
        deps,
      ),
    ).toBeNull();
  });

  it("在线 logical session 存在时直接用它的 target，并归一成稳定设备身份", async () => {
    const deps = createDeps({
      snapshot: { servers: [serverRecord(SERVER_ID)] },
      sessions: [onlineSession()],
    });

    const resolved = await resolveBotRemoteWorkspace(
      {
        workspacePath: "/work/a",
        workspaceIdentity: buildServerRemoteWorkspaceIdentity({
          serverId: SERVER_ID,
          workspacePath: "/work/a",
        }),
      },
      "lookup",
      deps,
    );

    expect(resolved?.workspacePath).toBe("/work/a");
    expect(resolved?.workspaceIdentity).toBe(
      buildServerRemoteWorkspaceIdentity({ serverId: SERVER_ID, workspacePath: "/work/a" }),
    );
    expect(resolved?.target).toBe(sshTarget);
  });

  it("多个在线 session 无法消歧时返回 null", async () => {
    const deps = createDeps({
      snapshot: { servers: [serverRecord(SERVER_ID)] },
      sessions: [onlineSession(), onlineSession({ remoteSessionId: "session-2" })],
    });

    expect(
      await resolveBotRemoteWorkspace(
        {
          workspacePath: "/work/a",
          workspaceIdentity: buildServerRemoteWorkspaceIdentity({
            serverId: SERVER_ID,
            workspacePath: "/work/a",
          }),
        },
        "lookup",
        deps,
      ),
    ).toBeNull();
  });

  it("没有在线 session 时按 preferred Profile 优先、其次最近连接选线路", async () => {
    const deps = createDeps({
      snapshot: {
        servers: [serverRecord(SERVER_ID, PREFERRED_PROFILE_ID)],
        profiles: [
          profile(RECENT_PROFILE_ID, SERVER_ID, 200),
          profile(PREFERRED_PROFILE_ID, SERVER_ID, 100),
        ],
      },
    });

    const resolved = await resolveBotRemoteWorkspace(
      {
        workspacePath: "/work/a",
        workspaceIdentity: buildServerRemoteWorkspaceIdentity({
          serverId: SERVER_ID,
          workspacePath: "/work/a",
        }),
      },
      "lookup",
      deps,
    );

    expect(resolved?.target).toBe(sshTarget);
    expect(deps.resolveProfileTarget).not.toHaveBeenCalled();
  });

  it("purpose=reconnect 时经 Directory 重新解析凭据后的线路", async () => {
    const deps = createDeps({
      snapshot: {
        servers: [serverRecord(SERVER_ID)],
        profiles: [profile(RECENT_PROFILE_ID, SERVER_ID, 200)],
      },
    });
    const reconnectTarget: RemoteTarget = { ...sshTarget, password: "secret" } as RemoteTarget;
    const resolveProfileTarget = vi.fn(async () => reconnectTarget);
    deps.directory = {
      snapshot: deps.directory.snapshot,
      resolveProfileTarget,
    } as unknown as Pick<SourceServerDirectory, "snapshot" | "resolveProfileTarget">;

    const resolved = await resolveBotRemoteWorkspace(
      {
        workspacePath: "/work/a",
        workspaceIdentity: buildServerRemoteWorkspaceIdentity({
          serverId: SERVER_ID,
          workspacePath: "/work/a",
        }),
      },
      "reconnect",
      deps,
    );

    expect(resolveProfileTarget).toHaveBeenCalledWith(RECENT_PROFILE_ID);
    expect(resolved?.target).toBe(reconnectTarget);
  });

  it("旧线路身份在目录里唯一指向一台设备时归一成稳定身份", async () => {
    const legacyIdentity = buildRemoteWorkspaceIdentity("/work/a", sshTarget);
    const deps = createDeps({
      snapshot: {
        servers: [serverRecord(SERVER_ID)],
        profiles: [profile(RECENT_PROFILE_ID, SERVER_ID, 1)],
        workspaceHistory: [
          {
            workspacePath: "/work/a",
            legacyWorkspaceIdentity: legacyIdentity,
            profileId: RECENT_PROFILE_ID,
            sourceServerId: SERVER_ID,
            lastOpenedAt: 1,
          },
        ],
      },
    });

    const resolved = await resolveBotRemoteWorkspace(
      { workspacePath: "/work/a", workspaceIdentity: legacyIdentity },
      "lookup",
      deps,
    );

    expect(resolved?.workspaceIdentity).not.toBe(legacyIdentity);
    expect(resolved?.workspaceIdentity).toBe(
      buildServerRemoteWorkspaceIdentity({ serverId: SERVER_ID, workspacePath: "/work/a" }),
    );
  });

  it("旧线路身份能指向多台设备时拒绝猜测", async () => {
    const legacyIdentity = buildRemoteWorkspaceIdentity("/work/a", sshTarget);
    const deps = createDeps({
      snapshot: {
        servers: [serverRecord(SERVER_ID), serverRecord(OTHER_SERVER_ID)],
        workspaceHistory: [
          {
            workspacePath: "/work/a",
            legacyWorkspaceIdentity: legacyIdentity,
            profileId: RECENT_PROFILE_ID,
            sourceServerId: SERVER_ID,
            lastOpenedAt: 1,
          },
          {
            workspacePath: "/work/a",
            legacyWorkspaceIdentity: legacyIdentity,
            profileId: PREFERRED_PROFILE_ID,
            sourceServerId: OTHER_SERVER_ID,
            lastOpenedAt: 1,
          },
        ],
      },
    });

    expect(
      await resolveBotRemoteWorkspace(
        { workspacePath: "/work/a", workspaceIdentity: legacyIdentity },
        "lookup",
        deps,
      ),
    ).toBeNull();
  });

  it("workspace 路径与目录历史冲突时拒绝解析", async () => {
    const deps = createDeps({
      snapshot: {
        servers: [serverRecord(SERVER_ID)],
        workspaceHistory: [],
      },
    });

    expect(
      await resolveBotRemoteWorkspace(
        {
          workspacePath: "/work/other",
          workspaceIdentity: buildServerRemoteWorkspaceIdentity({
            serverId: SERVER_ID,
            workspacePath: "/work/a",
          }),
        },
        "lookup",
        deps,
      ),
    ).toBeNull();
  });

  it("dev server 没有设备目录时只接受显式 server target", async () => {
    const identity = buildServerRemoteWorkspaceIdentity({
      serverId: "dev-server",
      workspacePath: "/work/a",
    });

    expect(
      await resolveBotRemoteWorkspace(
        { workspacePath: "/work/a", workspaceIdentity: identity },
        "lookup",
        createDeps({ snapshot: {}, legacyTarget: serverTarget }),
      ),
    ).toEqual({ workspacePath: "/work/a", workspaceIdentity: identity, target: serverTarget });

    expect(
      await resolveBotRemoteWorkspace(
        { workspacePath: "/work/a", workspaceIdentity: identity },
        "lookup",
        createDeps({ snapshot: {}, legacyTarget: null }),
      ),
    ).toBeNull();
  });
});
