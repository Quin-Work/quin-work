import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(path, "utf8");
}

describe("WorkspaceShellLayout render stability source guards", () => {
  it("memoizes scoped error boundary reset key arrays", () => {
    const source = readSource("packages/ui/src/app-shell/WorkspaceShellLayout.tsx");

    expect(source).toContain("workspaceOnlyResetKeys = useMemo");
    expect(source).toContain("workspaceDraftResetKeys = useMemo");
    // 顶部浮层已退场，对应 resetKeys 随之删除；标题栏由 shell 直接挂载。
    expect(source).toContain("<WorkspaceTitleBar");
    expect(source).not.toContain("resetKeys={[workspaceKey]");
  });
});
