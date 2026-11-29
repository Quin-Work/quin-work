import { describe, expect, it } from "vitest";
import {
  buildPendingInteractionSignature,
  overlayProjectTreeTaskActivity,
  summarizeTaskRowPendingInteractions,
} from "../src/window-project-directory/webRemoteProjectTreeActivity.js";

function row(
  overrides: Record<string, unknown> = {},
): { address: { workspacePath: string; workspaceIdentity?: string; taskId: string }; activity?: unknown } {
  return {
    address: { workspacePath: "/work/a", taskId: "t1" },
    ...overrides,
  } as never;
}

function tree(tasks: unknown[]): { projects: unknown[]; tasks: unknown[] } {
  return { projects: [], tasks } as never;
}

describe("webRemoteProjectTreeActivity", () => {
  it("没有待处理交互（或计数全为 0）时不返回摘要", () => {
    expect(summarizeTaskRowPendingInteractions({} as never)).toBeUndefined();
    expect(
      summarizeTaskRowPendingInteractions({
        activity: { pendingInteractions: { permissionCount: 0, userInputCount: 0 } },
      } as never),
    ).toBeUndefined();
    expect(
      summarizeTaskRowPendingInteractions({
        activity: { pendingInteractions: { permissionCount: 1, userInputCount: 2 } },
      } as never),
    ).toEqual({ permissionCount: 1, userInputCount: 2 });
  });

  it("把投影行的计数叠到任务上，权限优先", () => {
    const result = overlayProjectTreeTaskActivity(
      tree([
        { workspacePath: "/work/a", taskId: "t1" },
        { workspacePath: "/work/a", taskId: "t2" },
      ]) as never,
      [
        row({ activity: { pendingInteractions: { permissionCount: 1, userInputCount: 1 } } }),
        row({
          address: { workspacePath: "/work/a", taskId: "t2" },
          activity: { pendingInteractions: { permissionCount: 0, userInputCount: 3 } },
        }),
      ] as never,
    );

    const tasks = result.tasks as Array<Record<string, unknown>>;
    expect(tasks[0]).toMatchObject({
      pendingInteraction: { kind: "permission" },
      pendingInteractions: { permissionCount: 1, userInputCount: 1 },
    });
    expect(tasks[1]).toMatchObject({
      pendingInteraction: { kind: "userInput" },
      pendingInteractions: { permissionCount: 0, userInputCount: 3 },
    });
  });

  it("按 workspaceIdentity 优先匹配，缺省回落到 workspacePath", () => {
    const result = overlayProjectTreeTaskActivity(
      tree([{ workspacePath: "/work/a", workspaceIdentity: "remote:ssh:h:/work/a", taskId: "t1" }]) as never,
      [
        row({
          address: {
            workspacePath: "/different",
            workspaceIdentity: "remote:ssh:h:/work/a",
            taskId: "t1",
          },
          activity: { pendingInteractions: { permissionCount: 2, userInputCount: 0 } },
        }),
      ] as never,
    );

    expect((result.tasks as Array<Record<string, unknown>>)[0]).toMatchObject({
      pendingInteractions: { permissionCount: 2, userInputCount: 0 },
    });
  });

  it("已有 pendingInteraction 的任务不被覆盖", () => {
    const result = overlayProjectTreeTaskActivity(
      tree([{ workspacePath: "/work/a", taskId: "t1", pendingInteraction: { kind: "plan" } }]) as never,
      [row({ activity: { pendingInteractions: { permissionCount: 1, userInputCount: 0 } } })] as never,
    );

    expect((result.tasks as Array<Record<string, unknown>>)[0]?.pendingInteraction).toEqual({
      kind: "plan",
    });
  });

  it("空行或空树直接返回原对象", () => {
    const source = tree([{ workspacePath: "/work/a", taskId: "t1" }]);
    expect(overlayProjectTreeTaskActivity(source as never, [])).toBe(source);
    const emptyTree = tree([]);
    expect(overlayProjectTreeTaskActivity(emptyTree as never, [row()] as never)).toBe(emptyTree);
  });

  it("签名只含有待处理交互的任务，且与顺序无关", () => {
    const a = row({ activity: { pendingInteractions: { permissionCount: 1, userInputCount: 0 } } });
    const b = row({
      address: { workspacePath: "/work/b", taskId: "t2" },
      activity: { pendingInteractions: { permissionCount: 0, userInputCount: 2 } },
    });
    const quiet = row({ address: { workspacePath: "/work/c", taskId: "t3" } });

    expect(buildPendingInteractionSignature([a, b, quiet] as never)).toBe(
      buildPendingInteractionSignature([b, a] as never),
    );
    expect(buildPendingInteractionSignature([quiet] as never)).toBe("");
  });
});
