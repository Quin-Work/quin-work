import { describe, expect, it, vi } from "vitest";
import { readProjectSidebarTree } from "../src/project-sidebar/project-tree-reader.js";

function host(id: string, connectionStatus: "online" | "offline" = "online") {
  return { id, label: id, connectionStatus, membershipId: `m-${id}` };
}

function tree(projects: unknown[] = []) {
  return { projects, tasks: [] };
}

describe("readProjectSidebarTree", () => {
  it("并行读取本地与各远程 host 的树并合并", async () => {
    const readTree = vi.fn(async (params?: { hostId?: string }) =>
      params?.hostId ? tree([{ id: `p-${params.hostId}`, hostId: params.hostId }]) : tree([{ id: "p-local", hostId: "local" }]),
    );
    const result = await readProjectSidebarTree({
      projectService: { readTree } as never,
      remoteProjectService: {
        readDirectory: async () => ({ hosts: [host("a"), host("b")], entries: [] }),
      } as never,
    });

    expect(readTree).toHaveBeenCalledTimes(3);
    expect(result.errors.size).toBe(0);
    expect(result.directory.hosts).toHaveLength(2);
  });

  it("读取开始时已离线的 host 失败不记错误（可能是读取期间断开的）", async () => {
    const readTree = vi.fn(async (params?: { hostId?: string }) => {
      if (params?.hostId === "offline-host") throw new Error("host-offline");
      return tree();
    });

    const result = await readProjectSidebarTree({
      projectService: { readTree } as never,
      remoteProjectService: {
        readDirectory: async () => ({
          hosts: [host("offline-host", "offline"), host("online-host")],
          entries: [],
        }),
      } as never,
    });

    expect(result.errors.has("offline-host")).toBe(false);
  });

  it("读取开始时在线的 host 读取失败要记错误", async () => {
    const readTree = vi.fn(async (params?: { hostId?: string }) => {
      if (params?.hostId === "online-host") throw new Error("boom");
      return tree();
    });

    const result = await readProjectSidebarTree({
      projectService: { readTree } as never,
      remoteProjectService: {
        readDirectory: async () => ({ hosts: [host("online-host")], entries: [] }),
      } as never,
    });

    expect(result.errors.get("online-host")).toBe("Error: boom");
  });

  it("二次读目录时消失的 host 不再参与合并", async () => {
    let call = 0;
    const readTree = vi.fn(async (params?: { hostId?: string }) =>
      params?.hostId ? tree([{ id: "p-a", hostId: "a" }]) : tree(),
    );

    const result = await readProjectSidebarTree({
      projectService: { readTree } as never,
      remoteProjectService: {
        readDirectory: async () => {
          call += 1;
          // 第一次还在，第二次已被移除
          return { hosts: call === 1 ? [host("a")] : [], entries: [] };
        },
      } as never,
    });

    expect(result.directory.hosts).toHaveLength(0);
    expect(result.errors.size).toBe(0);
  });

  it("没有 remoteProjectService 时只读本地树", async () => {
    const readTree = vi.fn(async () => tree([{ id: "p-local", hostId: "local" }]));

    const result = await readProjectSidebarTree({ projectService: { readTree } as never });

    expect(readTree).toHaveBeenCalledTimes(1);
    expect(result.directory).toEqual({ hosts: [], entries: [] });
  });
});
