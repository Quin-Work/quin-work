// cwd / worktreeCreation / targetCwd 只允许 Host 进程内的受管 worktree 服务设置。
// 渲染进程与手机经 RPC 传来的 JSON 无法携带 Symbol 键，因此这些字段一旦出现在
// 非 Host-worktree 命令里就必须拒绝，而不是静默转发给 CLI。
import { describe, expect, it } from "vitest";
import type { CommandEnvelope } from "@quin/shared/quin-protocol-v4";
import { HOST_WORKTREE_COMMAND } from "../src/agent-runtime/quinAgent.js";
import {
  assertNoHostOnlyWorktreeFields,
  isHostWorktreeCommand,
} from "../src/agent-runtime/hostWorktreeCommand.js";

function envelope(type: string, payload: unknown): CommandEnvelope {
  return { type, payload } as CommandEnvelope;
}

describe("Host-only worktree 字段审计", () => {
  it("createSession 携带 cwd 或 worktreeCreation 时拒绝", () => {
    expect(() =>
      assertNoHostOnlyWorktreeFields(envelope("createSession", { workspaceId: "/w", cwd: "/wt" })),
    ).toThrow("worktree.host-only-field");
    expect(() =>
      assertNoHostOnlyWorktreeFields(
        envelope("createSession", {
          workspaceId: "/w",
          worktreeCreation: { path: "/wt", sha: "abc", ref: null, output: "" },
        }),
      ),
    ).toThrow("worktree.host-only-field");
  });

  it("forkAssistant 携带 targetCwd 时拒绝", () => {
    expect(() =>
      assertNoHostOnlyWorktreeFields(
        envelope("forkAssistant", {
          targetCwd: {
            cwd: "/wt",
            childSessionId: "s2",
            worktreeCreation: { path: "/wt", sha: "abc", ref: null, output: "" },
          },
        }),
      ),
    ).toThrow("worktree.host-only-field");
  });

  it("普通命令与普通 createSession 不受影响", () => {
    expect(() =>
      assertNoHostOnlyWorktreeFields(envelope("createSession", { workspaceId: "/w" })),
    ).not.toThrow();
    expect(() => assertNoHostOnlyWorktreeFields(envelope("sendText", { text: "hi" }))).not.toThrow();
    expect(() => assertNoHostOnlyWorktreeFields(envelope("tool", undefined))).not.toThrow();
  });

  it("只有带 Symbol 标记的对象才算 Host worktree 命令（RPC JSON 无法伪造）", () => {
    expect(isHostWorktreeCommand({})).toBe(false);
    expect(isHostWorktreeCommand({ [HOST_WORKTREE_COMMAND]: true })).toBe(true);
    // 同名字符串键不算：跨进程来的值只能是字符串键。
    expect(isHostWorktreeCommand({ hostWorktreeCommand: true })).toBe(false);
  });
});
