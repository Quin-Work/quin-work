// managed-worktree-ui 契约：显示名与错误码映射只依赖结构化输入，必须与 Host 的错误码集合同源。
import { describe, expect, it } from "vitest";
import { formatManagedWorktreeError } from "./managedWorktreeErrors.js";
import { moduleDefinition } from "./module.js";
import { formatWorktreeLabel } from "./worktreeLabel.js";

const intl = {
  formatMessage: (
    descriptor: { id: string },
    values?: Record<string, string | number>,
  ): string => (values ? `${descriptor.id}|${JSON.stringify(values)}` : descriptor.id),
} as never;

describe("managed-worktree-ui contract", () => {
  it("模块声明稳定：代码按 id 解析，provides 是 UI 侧对外承诺", () => {
    expect(moduleDefinition.id).toBe("managed-worktree-ui");
    expect(moduleDefinition.requires).toEqual([
      "services",
      "shared",
      "ui",
      "settings-scope",
      "resource-manager",
    ]);
    expect(moduleDefinition.provides).toContain("fork-destination");
    expect(moduleDefinition.provides).toContain("worktrees-settings-section");
  });

  it("worktree 显示名由 <bucket>/<仓库名> 推导，两种分隔符与结尾分隔符都能识别", () => {
    expect(formatWorktreeLabel(intl, "/data/.quin/worktrees/3f2a/repo")).toBe(
      'git.managedWorktree.name|{"repo":"repo","bucket":"3f2a"}',
    );
    expect(formatWorktreeLabel(intl, "C:\\data\\.quin\\worktrees\\0a1f\\repo\\")).toBe(
      'git.managedWorktree.name|{"repo":"repo","bucket":"0a1f"}',
    );
    // 层级不足（不是受管布局）时不猜名字。
    expect(formatWorktreeLabel(intl, "/repo")).toBeNull();
    expect(formatWorktreeLabel(intl, undefined)).toBeNull();
  });

  it("错误按结构化 code 映射：Host 前缀与裸 code 同结果，未知 code 回落 generic", () => {
    expect(formatManagedWorktreeError(intl, new Error("worktree.worktree-dirty"))).toBe(
      "git.managedWorktree.error.worktree-dirty",
    );
    expect(formatManagedWorktreeError(intl, new Error("project.worktree-not-managed"))).toBe(
      "git.managedWorktree.error.not-managed",
    );
    expect(formatManagedWorktreeError(intl, "worktree.bucket-exhausted")).toBe(
      "git.managedWorktree.error.bucket-exhausted",
    );
    expect(formatManagedWorktreeError(intl, new Error("worktree.unknown-code"))).toBe(
      "git.managedWorktree.error.generic",
    );
    expect(formatManagedWorktreeError(intl, undefined)).toBe("git.managedWorktree.error.generic");
  });
});
