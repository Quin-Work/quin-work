import type { DatabaseSync } from "node:sqlite";
import { TeamError } from "./teamError.js";
import type { Team } from "./teamRepo.js";

/**
 * 团队的**归档 / 恢复 / 删除**（PRD-Quin-Work.md FR-5.1「创建/命名/成员上限/删除与归档」）。
 *
 * 单独成文件的理由 `inviteRepo.ts` 已经写过一遍（本仓库自己的 400 行上限），
 * 但这里的边界还有一层语义：
 *
 * ```
 *   active ──archiveTeam──▶ archived ──deleteTeam──▶ （行没了，不可逆）
 *     ▲                        │
 *     └────── restoreTeam ─────┘
 * ```
 *
 * **可撤销在先、不可撤销在后**：`archived` 是唯一一个「团队已经从所有人视野里消失、
 * 但还能反悔」的状态，删除必须经过它。少了这一段，一次误点就是永久数据丢失。
 * 这条规则落在 `deleteTeam` 的前置条件里（`archivedAt === undefined` 即拒绝），
 * 不靠调用方自觉。
 *
 * 与团队的存取器（`getTeam` / 成员判据）通过参数注入，与邀请子仓库同一套做法：
 * 两个文件共用的是连接与少数访问器，不是数据模型。
 */

export interface TeamLifecycleRepositoryDeps {
  /** 读一个团队（含成员数、上限）。不存在返回 `undefined`。 */
  getTeam(teamId: string): Team | undefined;
  /** 某账号是否是该团队成员（`archiveTeam` 的可选前置校验用）。 */
  isMember(teamId: string, userId: string): boolean;
}

export interface TeamLifecycleRepository {
  archiveTeam(input: { actorUserId?: string; teamId: string }): Team;
  restoreTeam(input: { teamId: string }): Team;
  deleteTeam(input: { teamId: string }): { invites: number; members: number; projects: number };
}

export function createTeamLifecycleRepository(
  db: DatabaseSync,
  now: () => number,
  deps: TeamLifecycleRepositoryDeps,
): TeamLifecycleRepository {
  const setArchivedAt = db.prepare(
    "UPDATE teams SET archived_at = ?, updated_at = ? WHERE team_id = ?",
  );
  // 子表**显式删**，不依赖 `ON DELETE CASCADE`：级联是否生效取决于连接上的
  // `PRAGMA foreign_keys`，而这条路径上的代价是「留下一堆指向空团队的行」。
  // 顺带能如实报出各删了多少行，供审计与测试核对。
  const deleteInvites = db.prepare("DELETE FROM team_invites WHERE team_id = ?");
  const deleteMembers = db.prepare("DELETE FROM team_members WHERE team_id = ?");
  const deleteProjects = db.prepare("DELETE FROM projects WHERE team_id = ?");
  const deleteTeam = db.prepare("DELETE FROM teams WHERE team_id = ?");

  const requireTeam = (teamId: string): Team => {
    const team = deps.getTeam(teamId);
    if (!team) throw new TeamError("not_found", "Team not found.");
    return team;
  };

  return {
    /**
     * 归档。**幂等**：已经归档的团队再归档一次是空操作，保留最初的归档时间戳。
     * 归档可撤销且不丢数据，重放一次不该失败——真正需要严格把关的是删除。
     */
    archiveTeam(input) {
      const existing = requireTeam(input.teamId);
      if (input.actorUserId !== undefined && !deps.isMember(input.teamId, input.actorUserId)) {
        // 与「团队不存在」共用 not_found：对调用方来说「这个 id 跟我没关系」
        // 与「这个 id 是错的」是同一类错误——说错了对象。
        throw new TeamError("not_found", "Actor is not a member of this team.");
      }
      if (existing.archivedAt !== undefined) return existing;

      const at = now();
      setArchivedAt.run(at, at, input.teamId);
      return requireTeam(input.teamId);
    },

    /** 恢复。已在用时同样是空操作。 */
    restoreTeam(input) {
      const existing = requireTeam(input.teamId);
      if (existing.archivedAt === undefined) return existing;

      // `NULL` 就是「在用」：判据写成 IS NULL，见 schema v6 的注释。
      setArchivedAt.run(null, now(), input.teamId);
      return requireTeam(input.teamId);
    },

    /**
     * 删除（两段式的第二段）。**只接受已归档的团队**：「先归档」不是流程建议，
     * 而是这里的前置条件（`invalid` 的文案里点明该先做什么）。
     */
    deleteTeam(input) {
      const existing = requireTeam(input.teamId);
      if (existing.archivedAt === undefined) {
        throw new TeamError(
          "invalid",
          "Team is not archived; archive it before deleting (deletion cannot be undone).",
        );
      }

      // 四条删除必须在**同一个事务里**：删到一半失败会留下指向不存在团队的
      // 项目/邀请行，而读路径会静默丢弃它们——那种残缺没有任何界面会报出来。
      db.exec("BEGIN IMMEDIATE");
      try {
        const invites = Number(deleteInvites.run(input.teamId).changes);
        const members = Number(deleteMembers.run(input.teamId).changes);
        const projects = Number(deleteProjects.run(input.teamId).changes);
        deleteTeam.run(input.teamId);
        db.exec("COMMIT");
        return { invites, members, projects };
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
