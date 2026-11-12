import { describe, expect, it } from "vitest";
import type { VirtualProject } from "@quin/services";
import { resolveDraftProjectIdFromProjectTree } from "@/root/draftProjectAttribution.js";

function project(overrides: Partial<VirtualProject> & Pick<VirtualProject, "id">): VirtualProject {
  return {
    hostId: "local",
    name: overrides.id,
    nameOverridden: false,
    roots: [],
    position: 0,
    pinned: false,
    deleted: false,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

const root = (rootPath: string) => ({ rootPath, position: 0, isPrimary: true });

describe("resolveDraftProjectIdFromProjectTree", () => {
  it("工作区唯一属于一个项目时认定归属", () => {
    expect(
      resolveDraftProjectIdFromProjectTree(
        { projects: [project({ id: "p1", roots: [root("/work/a")] })] },
        { workspacePath: "/work/a" },
      ),
    ).toBe("p1");
  });

  it("路径归一：反斜杠、重复分隔符与尾斜杠不影响匹配", () => {
    expect(
      resolveDraftProjectIdFromProjectTree(
        { projects: [project({ id: "p1", roots: [root("/work/a")] })] },
        { workspacePath: "\\work\\a\\" },
      ),
    ).toBe("p1");
  });

  it("多个项目共享同一 root 时不猜归属", () => {
    expect(
      resolveDraftProjectIdFromProjectTree(
        {
          projects: [
            project({ id: "p1", roots: [root("/work/a")] }),
            project({ id: "p2", roots: [root("/work/a")] }),
          ],
        },
        { workspacePath: "/work/a" },
      ),
    ).toBeNull();
  });

  it("已删除项目不参与匹配", () => {
    expect(
      resolveDraftProjectIdFromProjectTree(
        {
          projects: [
            project({ id: "p1", roots: [root("/work/a")], deleted: true }),
            project({ id: "p2", roots: [root("/work/a")] }),
          ],
        },
        { workspacePath: "/work/a" },
      ),
    ).toBe("p2");
  });

  it("identity 能解析出 hostId 时按 host 过滤同路径项目", () => {
    const identity = "remote:ssh:host:22:user:/work/a";
    expect(
      resolveDraftProjectIdFromProjectTree(
        {
          projects: [
            project({ id: "local-same-path", hostId: "local", roots: [root("/work/a")] }),
            project({
              id: "remote-project",
              hostId: "remote:ssh:host:22:user",
              roots: [root("/work/a")],
            }),
          ],
        },
        { workspacePath: "/work/a", workspaceIdentity: identity },
      ),
    ).toBe("remote-project");
  });

  it("根路径不构成归属；空树返回 null", () => {
    expect(
      resolveDraftProjectIdFromProjectTree({ projects: [] }, { workspacePath: "/work/a" }),
    ).toBeNull();
    expect(
      resolveDraftProjectIdFromProjectTree(null, { workspacePath: "/work/a" }),
    ).toBeNull();
    expect(
      resolveDraftProjectIdFromProjectTree(
        { projects: [project({ id: "p1", roots: [root("/")] })] },
        { workspacePath: "/" },
      ),
    ).toBeNull();
  });
});
