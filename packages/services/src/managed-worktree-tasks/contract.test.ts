import { describe, expect, it } from "vitest";
import { createWorktreeRemovalGate, WORKTREE_REMOVING_ERROR } from "./index.js";

describe("worktree 删除闸门契约", () => {
  it("同一 worktree 只能取得一次租约，释放后可再次取得", () => {
    const gate = createWorktreeRemovalGate();
    expect(gate.acquire("/wt/0a1f/repo")).toBe(true);
    expect(gate.acquire("/wt/0a1f/repo")).toBe(false);
    expect(gate.isRemoving("/wt/0a1f/repo/src")).toBe(true);
    expect(gate.isRemoving("/wt/other")).toBe(false);
    gate.release("/wt/0a1f/repo");
    expect(gate.isRemoving("/wt/0a1f/repo")).toBe(false);
    expect(gate.acquire("/wt/0a1f/repo")).toBe(true);
  });

  it("删除中的 worktree 内会话操作被拒绝；cwd 未知也拒绝", async () => {
    const gate = createWorktreeRemovalGate();
    gate.acquire("/wt/0a1f/repo");
    await expect(
      gate.runSessionOperation("s1", async () => "/wt/0a1f/repo", async () => "ok"),
    ).rejects.toThrow(WORKTREE_REMOVING_ERROR);
    await expect(
      gate.runSessionOperation("s2", async () => null, async () => "ok"),
    ).rejects.toThrow(WORKTREE_REMOVING_ERROR);
    await expect(
      gate.runSessionOperation("s3", async () => "/src/quin", async () => "ok"),
    ).resolves.toBe("ok");
  });

  it("没有租约时不读取 cwd；settle 覆盖已登记操作", async () => {
    const gate = createWorktreeRemovalGate();
    let resolved = 0;
    let finish!: () => void;
    const operation = gate.runSessionOperation(
      "s1",
      async () => {
        resolved += 1;
        return "/src/quin";
      },
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    expect(resolved).toBe(0);
    let settled = false;
    const waiting = gate.settle().then(() => (settled = true));
    finish();
    await operation;
    await waiting;
    expect(settled).toBe(true);
    expect(resolved).toBe(0);
  });
});
