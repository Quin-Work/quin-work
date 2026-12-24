import { createHash } from "node:crypto";
import { basename, normalize, resolve } from "node:path";

/** 将目录名清理为仅含小写字母、数字与 `._-` 的短 slug。 */
function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 48);
}

/**
 * 计算项目记忆的 Quin workspaceId。
 * 与 CLI 侧 `apps/quin-cli/packages/core/src/memory/project-root.ts` 保持同一算法。
 */
export function resolveProjectMemoryWorkspaceId(input: {
  workspacePath: string;
  workspaceIdentity?: string;
  platform?: NodeJS.Platform;
}): string {
  const platform = input.platform ?? process.platform;
  const identity = input.workspaceIdentity?.trim();
  const resolved = normalize(resolve(input.workspacePath));
  const keySource = identity || (platform === "win32" ? resolved.toLowerCase() : resolved);
  const hash = createHash("sha256").update(keySource).digest("hex").slice(0, 16);
  const slug = identity ? "project" : sanitizeSlug(basename(resolved)) || "project";
  return `${slug}-${hash}`;
}
