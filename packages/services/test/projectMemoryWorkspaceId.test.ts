import { createHash } from "node:crypto";
import { basename, normalize, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveProjectMemoryWorkspaceId } from "../src/memory/projectMemoryWorkspaceId.js";

function expected(workspacePath: string, identity?: string): string {
  const resolved = resolve(workspacePath);
  const keySource = identity?.trim() || (process.platform === "win32" ? normalize(resolved).toLowerCase() : normalize(resolved));
  const hash = createHash("sha256").update(keySource).digest("hex").slice(0, 16);
  const slug = identity?.trim()
    ? "project"
    : (basename(resolved).toLowerCase().replace(/[^a-z0-9._-]+/gu, "-").replace(/^-+|-+$/gu, "").slice(0, 48) || "project");
  return `${slug}-${hash}`;
}

describe("项目记忆 workspaceId 计算", () => {
  it("与 CLI 的 resolveProjectMemoryRoot 同口径（workspacePath 与 identity 两分支）", () => {
    const workspacePath = resolve("tmp-demo", "My Project");
    expect(resolveProjectMemoryWorkspaceId({ workspacePath })).toBe(expected(workspacePath));
    expect(resolveProjectMemoryWorkspaceId({ workspacePath, workspaceIdentity: "remote:abc" })).toBe(
      expected(workspacePath, "remote:abc"),
    );
    expect(resolveProjectMemoryWorkspaceId({ workspacePath, workspaceIdentity: "remote:abc" }).startsWith("project-")).toBe(true);
  });
});
