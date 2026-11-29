import { describe, expect, it } from "vitest";
import {
  buildProjectManagementRows,
  selectProjectManagementRows,
  selectRemovedProjects,
  summarizeProjectRemoval,
  summarizeUnusedProjects,
} from "../src/project-sidebar/project-management-view.js";

const DAY = 86_400_000;
const NOW = 1_700_000_000_000;

function project(overrides: Record<string, unknown>) {
  return {
    id: "p1",
    hostId: "local",
    name: "alpha",
    roots: [{ rootPath: "/work/alpha", isPrimary: true }],
    primaryRootStatus: "available",
    deleted: false,
    pinned: false,
    legacySingleRoot: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function task(overrides: Record<string, unknown>) {
  return { projectId: "p1", hostId: "local", updatedAt: NOW, ...overrides };
}

function build(input: {
  projects: unknown[];
  tasks?: unknown[];
  availability?: Record<string, { online: boolean; entryId?: string; unresolved?: boolean }>;
  directory?: { hosts: unknown[] };
  canRemoveEntries?: boolean;
}) {
  return buildProjectManagementRows({
    tree: { projects: input.projects, tasks: input.tasks ?? [] } as never,
    // availability 的键用 `hostId:projectId` 书写，内部转成 projectKey 的 JSON 形态。
    availability: new Map(
      Object.entries(input.availability ?? {}).map(([key, value]) => {
        const [hostId, ...rest] = key.split(":");
        return [JSON.stringify([hostId, rest.join(":")]), value];
      }),
    ) as never,
    directory: (input.directory ?? { hosts: [] }) as never,
    canRemoveEntries: input.canRemoveEntries ?? true,
    now: NOW,
    hostLabel: (host: { label?: string }) => host.label ?? "device",
  });
}

describe("project-management-view", () => {
  it("本机存活项目可删除，远程项目只能移除入口", () => {
    const rows = build({
      projects: [
        project({ id: "local-1" }),
        project({ id: "remote-1", hostId: "host-a" }),
      ],
      availability: {
        "local:local-1": { online: true },
        "host-a:remote-1": { online: true, entryId: "entry-1" },
      },
      directory: { hosts: [{ id: "host-a", label: "设备 A" }] },
    });

    expect(rows.find((row) => row.project.id === "local-1")?.removal).toBe("delete");
    const remote = rows.find((row) => row.project.id === "remote-1");
    expect(remote?.removal).toBe("entry");
    expect(remote?.deviceLabel).toBe("设备 A");
  });

  it("legacy 单根项目与不可移除入口都不能删除", () => {
    const rows = build({
      projects: [project({ id: "legacy", legacySingleRoot: true })],
      availability: { "local:legacy": { online: true } },
    });
    expect(rows[0]?.removal).toBeNull();
  });

  it("离线远程项目没有任务事实，也不给未使用建议", () => {
    const rows = build({
      projects: [
        project({ id: "r1", hostId: "host-a", createdAt: NOW - 400 * DAY, updatedAt: NOW - 400 * DAY }),
      ],
      availability: { "host-a:r1": { online: false, entryId: "e1" } },
      directory: { hosts: [{ id: "host-a", label: "A" }] },
    });

    expect(rows[0]?.sessions).toBeNull();
    expect(rows[0]?.reason).toBeUndefined();
  });

  it("按 missing / empty / idle 给出未使用原因，置顶项目不算", () => {
    const rows = build({
      projects: [
        project({ id: "missing", primaryRootStatus: "missing" }),
        project({ id: "empty", createdAt: NOW - 30 * DAY, updatedAt: NOW - 30 * DAY }),
        project({ id: "idle" }),
        project({ id: "pinned", pinned: true }),
      ],
      tasks: [
        task({ projectId: "idle", updatedAt: NOW - 120 * DAY }),
        task({ projectId: "pinned", updatedAt: NOW - 120 * DAY }),
      ],
      availability: {
        "local:missing": { online: true },
        "local:empty": { online: true },
        "local:idle": { online: true },
        "local:pinned": { online: true },
      },
    });

    const byId = (id: string) => rows.find((row) => row.project.id === id);
    expect(byId("missing")?.reason).toBe("missing");
    expect(byId("empty")?.reason).toBe("empty");
    expect(byId("idle")?.reason).toBe("idle");
    expect(byId("idle")?.idleMonths).toBe(4);
    expect(byId("pinned")?.reason).toBeUndefined();
  });

  it("筛选、搜索与排序", () => {
    const rows = build({
      projects: [
        project({ id: "a", name: "alpha", roots: [{ rootPath: "/work/alpha", isPrimary: true }] }),
        project({ id: "b", name: "beta", roots: [{ rootPath: "/work/beta", isPrimary: true }] }),
        project({
          id: "c",
          name: "gamma",
          roots: [{ rootPath: "/work/gamma", isPrimary: true }],
          primaryRootStatus: "missing",
        }),
      ],
      tasks: [task({ projectId: "b", updatedAt: NOW - DAY })],
      availability: {
        "local:a": { online: true },
        "local:b": { online: true },
        "local:c": { online: true },
      },
    });

    expect(
      selectProjectManagementRows(rows, { query: "", filter: "unused", sort: "name" }).map(
        (row) => row.project.id,
      ),
    ).toEqual(["c"]);
    expect(
      selectProjectManagementRows(rows, { query: "al", filter: "all", sort: "name" }).map(
        (row) => row.project.id,
      ),
    ).toEqual(["a"]);
    // 有任务事实的排在前面（lastActive 降序，无事实的用 -1）
    expect(
      selectProjectManagementRows(rows, { query: "", filter: "all", sort: "lastActive" }).map(
        (row) => row.project.id,
      )[0],
    ).toBe("b");
  });

  it("汇总未使用数量与移除分组", () => {
    const rows = build({
      projects: [
        project({ id: "local-1" }),
        project({ id: "remote-1", hostId: "host-a" }),
      ],
      tasks: [task({ projectId: "local-1" }), task({ projectId: "remote-1", hostId: "host-a" })],
      availability: {
        "local:local-1": { online: true },
        "host-a:remote-1": { online: true, entryId: "e1" },
      },
      directory: { hosts: [{ id: "host-a", label: "A" }] },
    });

    expect(summarizeUnusedProjects(rows)).toEqual({
      total: 0,
      missing: 0,
      empty: 0,
      idle: 0,
    });
    const removal = summarizeProjectRemoval(rows);
    expect(removal.sessions).toBe(2);
    // 本机分组排在最前
    expect(removal.devices[0]?.hostId).toBe("local");
    expect(removal.devices).toHaveLength(2);
  });

  it("可恢复的只有本机软删除且非 legacy 的项目", () => {
    const removed = selectRemovedProjects({
      projects: [
        project({ id: "a", deleted: true, updatedAt: 1 }),
        project({ id: "b", deleted: true, updatedAt: 2 }),
        project({ id: "c", deleted: true, legacySingleRoot: true }),
        project({ id: "d", deleted: true, hostId: "host-a" }),
        project({ id: "e" }),
      ],
      tasks: [],
    } as never);

    expect(removed.map((item) => item.id)).toEqual(["b", "a"]);
  });
});
