import { describe, expect, it } from "vitest";
import type { VirtualProject } from "@quin/services";
import {
  type ConfigCatalogSnapshot,
  type ConfigWorkspaceTarget,
} from "@/workspace-config-catalog/contract.js";
import { projectConfigTargets, readConfigCatalog } from "@/workspace-config-catalog/index.js";

/**
 * 契约测试：Catalog 只从「项目服务 + 远端目录」读事实，按 identity/path 去重，
 * 不读 tab 的展开状态、不创建任何项目或连接。managed 模块必须自带本文件。
 */

function project(overrides: Partial<VirtualProject> & Pick<VirtualProject, "id">): VirtualProject {
  return {
    hostId: "local",
    name: overrides.id,
    nameOverridden: false,
    roots: [{ rootPath: "/work/a", position: 0, isPrimary: true }],
    position: 0,
    pinned: false,
    deleted: false,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

const remoteHost = "remote:server:s1";

function snapshot(overrides: Partial<ConfigCatalogSnapshot> = {}): ConfigCatalogSnapshot {
  return {
    projects: [project({ id: "p-local" })],
    directory: {
      hosts: [
        {
          id: remoteHost,
          membershipId: "m1",
          kind: "ssh",
          target: { kind: "ssh", host: "dev.example.com", username: "dev" },
          position: 0,
          connectionStatus: "online",
        },
      ],
      entries: [],
    },
    ...overrides,
  };
}

describe("workspace-config-catalog 契约", () => {
  it("本机项目 root 直接作为配置目标，不额外包一层身份", () => {
    const targets = projectConfigTargets(snapshot(), []);

    expect(targets).toHaveLength(1);
    expect(targets[0]).toMatchObject({ workspacePath: "/work/a", hostId: "local", label: "a" });
    expect(targets[0]?.workspaceIdentity).toBeUndefined();
  });

  it("远端 host 的 root 用 host identity 作键，并带上在线态", () => {
    const targets = projectConfigTargets(
      snapshot({
        projects: [
          project({
            id: "p-remote",
            hostId: remoteHost,
            roots: [{ rootPath: "/srv/app", position: 0, isPrimary: true }],
          }),
        ],
      }),
      [],
    );

    expect(targets).toHaveLength(1);
    expect(targets[0]).toMatchObject({
      hostId: remoteHost,
      configOnline: true,
      workspacePath: "/srv/app",
    });
    expect(targets[0]?.workspaceIdentity).toBe(`${remoteHost}:/srv/app`);
  });

  it("同一 root 被多个项目共享时只产出一个目标", () => {
    const targets = projectConfigTargets(
      snapshot({ projects: [project({ id: "p1" }), project({ id: "p2" })] }),
      [],
    );

    expect(targets).toHaveLength(1);
  });

  it("已删除项目不产生配置目标", () => {
    const targets = projectConfigTargets(
      snapshot({ projects: [project({ id: "p1", deleted: true })] }),
      [],
    );

    expect(targets).toEqual([]);
  });

  it("已打开的 tab 只用来补连接信息，不决定目录成员", () => {
    const existing: ConfigWorkspaceTarget[] = [
      {
        workspacePath: "/work/a",
        label: "a",
        remoteSessionId: "rs-1",
        localWorkspacePath: "/local/a",
        availability: "available",
      },
    ];
    const targets = projectConfigTargets(snapshot(), existing);

    expect(targets[0]).toMatchObject({
      workspacePath: "/work/a",
      remoteSessionId: "rs-1",
      localWorkspacePath: "/local/a",
    });
    // 目录里没有、但 tab 打开着的路径不会因此被当成配置目标。
    expect(targets).toHaveLength(1);
  });

  it("readConfigCatalog 透传给项目服务端口", async () => {
    const expected = snapshot();
    const catalog = await readConfigCatalog({
      projectService: { readProjects: async () => expected.projects },
      remoteProjectService: { readDirectory: async () => expected.directory },
    });

    expect(catalog.projects).toHaveLength(1);
    expect(catalog.directory.hosts).toHaveLength(1);
  });
});
