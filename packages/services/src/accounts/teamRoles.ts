/**
 * 团队角色集合与强弱序（PRD-Luan-Work.md FR-4.3）。
 *
 * **单独成文件而不是留在 `teamRepo.ts` 里**：`teamRepo.ts` 依赖 `node:crypto`，
 * 而根入口（`@luan/services`）必须保持 browser-safe。把纯角色逻辑放在这里，
 * 渲染进程也能拿到它，而不必把仓库实现一起拖进来。
 */

export const TEAM_ROLES = ["owner", "admin", "member", "viewer"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

/** 角色强弱序；用于「至少需要某角色」的判定。 */
const ROLE_RANK: Record<TeamRole, number> = { admin: 2, member: 1, owner: 3, viewer: 0 };

export function isTeamRole(value: unknown): value is TeamRole {
  return typeof value === "string" && (TEAM_ROLES as readonly string[]).includes(value);
}

export function hasAtLeastTeamRole(actual: TeamRole, required: TeamRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}
