import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { createInviteRepository, type InviteRepository } from "./inviteRepo.js";
import { TeamError } from "./teamError.js";
import { createTeamLifecycleRepository } from "./teamLifecycle.js";
import {
  TEAM_MEMBER_LIMIT,
  hasRoomForMember,
  teamMemberLimitReachedMessage,
} from "./teamMemberLimit.js";
import { isTeamRole, type TeamRole } from "./teamRoles.js";

export { TEAM_ROLES, hasAtLeastTeamRole, isTeamRole } from "./teamRoles.js";
export type { TeamRole } from "./teamRoles.js";

/**
 * 团队与项目的成员/角色仓库（PRD-Quin-Work.md FR-4.3，P0）。
 *
 * 角色集合取自 PRD 1157 行（FR-5.2）：`owner / admin / member / viewer`。
 *
 * **两级权威必须分清**（这是本模块最重要的设计判断）：
 * - `users.role`（`admin` / `member`）是**服务器级**，管的是账号：谁能创建/禁用账号。
 * - `team_members.role` 是**团队级**，管的是团队资源。
 *
 * 服务器管理员**不会**自动成为任何团队的成员。若两者混同，一个为了运维而授予的
 * 账号权限会顺带拿到全部团队的数据——权限越权往往是这么来的。破窗路径（共享服务器凭据）
 * 同理：它能管账号，但**看不见**任何团队内容。
 */

export interface Team {
  /**
   * 归档时间戳；**只有已归档的团队才有这个字段**（未归档时字段缺失而不是 `0`）。
   *
   * 「归档」与「删除」是两件事（PRD FR-5.1 把两者并列），所以它们也必须有两种不同的
   * 可观测形态：归档是**可撤销的状态**（行还在，列表默认看不见），删除是**行没了**。
   * 用 `archivedAt !== undefined` 判归档，而不是用一个新的布尔列——布尔列答不了
   * 「什么时候归档的」，而时间戳两者都能答。
   */
  archivedAt?: number;
  createdAt: number;
  createdBy: string;
  /** 当前成员数。列表查询顺带算出（一个相关子查询），避免 N+1。 */
  memberCount: number;
  /**
   * 这个团队当前生效的人数上限。今天恒等于 `TEAM_MEMBER_LIMIT`，
   * 之所以**逐团队返回**而不是让调用方读常量：将来放开 per-team 配置时，
   * 客户端契约与界面都不用改。
   */
  memberLimit: number;
  name: string;
  teamId: string;
  updatedAt: number;
}

export interface TeamMember {
  createdAt: number;
  role: TeamRole;
  teamId: string;
  updatedAt: number;
  userId: string;
}

export interface Project {
  createdAt: number;
  name: string;
  projectId: string;
  teamId: string;
  updatedAt: number;
  workspaceIdentity?: string;
  /** 工作区在服务端的路径；`ServerRemoteWorkspaceInfo.path` 是必填，客户端要靠它打开。 */
  workspacePath?: string;
}

/**
 * 错误类型定义在 `teamError.ts`（叶子模块，避免 `teamRepo` / `teamLifecycle` /
 * `inviteRepo` 之间出现运行时的循环依赖），这里**再导出一遍**：既有 import 路径
 * （含 `@quin/services/node`）与既有测试一行都不用改。
 */
export { TeamError } from "./teamError.js";

export interface TeamRepository {
  addMember(input: { role: TeamRole; teamId: string; userId: string }): TeamMember;
  /**
   * 归档（PRD FR-5.1）。**可撤销**，所以重放不报错：已归档的团队再归档一次是空操作，
   * 保留最初的归档时间。真正需要严格两段式的是删除（见 `deleteTeam`）。
   *
   * `actorUserId` 是**可选的前置校验**，不是授权：授权在 `acl.ts` + 路由层（`manage_team`），
   * 这里判的是「调用者说自己是这个团队的人，那就必须真是」——给运维脚本与内部调用方用，
   * 免得传错 teamId 时静默归档一个跟自己无关的团队。不给就跳过这层校验。
   */
  archiveTeam(input: { actorUserId?: string; teamId: string }): Team;
  /** 恢复。已在用（未归档）时同样是空操作。 */
  restoreTeam(input: { teamId: string }): Team;
  countMembers(teamId: string): number;
  createProject(input: {
    name: string;
    teamId: string;
    workspaceIdentity?: string;
    workspacePath?: string;
  }): Project;
  createTeam(input: { createdBy: string; name: string }): Team;
  /**
   * 解散团队（PRD FR-5.1）。**只接受已归档的团队**——未归档时抛 `invalid` 并指向
   * 「先归档」。两段式的道理：删除不可撤销，而「归档」是唯一一个让团队先从所有人
   * 视野里消失、又还能反悔的状态；少了这一段，一次误点就是永久数据丢失。
   *
   * 级联清掉成员、项目、邀请（同一个事务里），返回各删掉多少行，便于审计与测试核对。
   */
  deleteTeam(input: { teamId: string }): { invites: number; members: number; projects: number };
  findTeamByName(name: string): Team | undefined;
  /**
   * 某用户的全部团队及其角色。
   *
   * **默认排除已归档**——归档的全部意义就是「默认看不见」。要拿到完整视图必须显式传
   * `{ includeArchived: true }`，这样「不小心把归档团队当成在用」在代码里是有迹可循的。
   */
  listTeamsForUser(
    userId: string,
    options?: { includeArchived?: boolean },
  ): {
    role: TeamRole;
    team: Team;
  }[];
  /** 全部团队，按创建时间升序。仅供 root（破窗凭据）路径列举；默认同样排除已归档。 */
  listAllTeams(options?: { includeArchived?: boolean }): Team[];
  listMembers(teamId: string): TeamMember[];
  listProjects(teamId: string): Project[];
  /** 按工作区身份反查项目——FR-4.4 的 ACL 入口。 */
  findProjectByWorkspace(workspaceIdentity: string): Project | undefined;
  getProject(projectId: string): Project | undefined;
  getTeam(teamId: string): Team | undefined;
  /** 团队是否已归档。`false` 也包含「团队不存在」——存在性由 `getTeam` 回答。 */
  isTeamArchived(teamId: string): boolean;
  removeMember(input: { teamId: string; userId: string }): boolean;
  /** 团队成员角色；非成员返回 undefined。 */
  resolveTeamRole(input: { teamId: string; userId: string }): TeamRole | undefined;
  /** 项目角色 = 所属团队角色（per-project 覆盖属 FR-4.4 的范围）。 */
  resolveProjectRole(input: { projectId: string; userId: string }): TeamRole | undefined;
  /** 改角色。**不允许产生第二个 owner，也不允许把最后一个 owner 降级**。 */
  setMemberRole(input: { role: TeamRole; teamId: string; userId: string }): TeamMember;
  /** 显式移交所有权：原 owner 降为 admin，新 owner 生效。 */
  transferOwnership(input: { teamId: string; toUserId: string }): void;

  /** 邀请码（FR-5.2）。单独一个子仓库，见 `inviteRepo.ts`。 */
  invites: InviteRepository;
}

interface TeamRow {
  archived_at: number | null;
  created_at: number;
  created_by: string;
  member_count: number;
  name: string;
  team_id: string;
  updated_at: number;
}

interface MemberRow {
  created_at: number;
  role: string;
  team_id: string;
  updated_at: number;
  user_id: string;
}

interface ProjectRow {
  created_at: number;
  name: string;
  project_id: string;
  team_id: string;
  updated_at: number;
  workspace_identity: string | null;
  workspace_path: string | null;
}

const toTeam = (row: TeamRow): Team => ({
  ...(row.archived_at === null ? {} : { archivedAt: row.archived_at }),
  createdAt: row.created_at,
  createdBy: row.created_by,
  memberCount: Number(row.member_count),
  memberLimit: TEAM_MEMBER_LIMIT,
  name: row.name,
  teamId: row.team_id,
  updatedAt: row.updated_at,
});

const toMember = (row: MemberRow): TeamMember => ({
  createdAt: row.created_at,
  // 库里可能出现未知角色（人工改库/未来版本）；按最低权限处理，不猜。
  role: isTeamRole(row.role) ? row.role : "viewer",
  teamId: row.team_id,
  updatedAt: row.updated_at,
  userId: row.user_id,
});

const toProject = (row: ProjectRow): Project => ({
  createdAt: row.created_at,
  name: row.name,
  projectId: row.project_id,
  teamId: row.team_id,
  updatedAt: row.updated_at,
  ...(row.workspace_identity ? { workspaceIdentity: row.workspace_identity } : {}),
  ...(row.workspace_path ? { workspacePath: row.workspace_path } : {}),
});

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * 团队行的公共投影。
 *
 * `member_count` 用相关子查询**顺带算出**，而不是让调用方逐个团队再查一次：
 * `GET /api/teams` 的响应里每个团队都带人数，N+1 会在列表页这种最常访问的路径上炸开。
 */
const TEAM_PROJECTION = `t.*, (SELECT COUNT(*) FROM team_members c WHERE c.team_id = t.team_id) AS member_count`;

/**
 * 「要不要包含已归档」的 SQL 片段。
 *
 * 用**一个参数化的语句**而不是两份 SQL（含 / 不含归档各一条）：两份 SQL 意味着
 * 「默认排除归档」这条规则要在两处都写对，而漏掉其中一处的表现是「某个端点在某个
 * 分支下把归档团队漏了出去」——那种 bug 不会报错，只会悄悄泄露。`? = 1` 由
 * 调用方传 1（含）或 0（不含），判据因此只有这一处。
 */
const INCLUDE_ARCHIVED_FILTER = "(? = 1 OR t.archived_at IS NULL)";

function assertUsableName(name: string, label: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) throw new TeamError("invalid", `${label} must not be empty.`);
  if (normalizeName(trimmed).length === 0) {
    throw new TeamError("invalid", `${label} must contain at least one visible character.`);
  }
  return trimmed;
}

export function createTeamRepository(
  db: DatabaseSync,
  now: () => number = Date.now,
): TeamRepository {
  const insertTeam = db.prepare(
    "INSERT INTO teams (team_id, name, name_normalized, created_at, updated_at, created_by) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const selectTeam = db.prepare(`SELECT ${TEAM_PROJECTION} FROM teams t WHERE t.team_id = ?`);
  const selectTeamByName = db.prepare(
    `SELECT ${TEAM_PROJECTION} FROM teams t WHERE t.name_normalized = ?`,
  );
  const insertMember = db.prepare(
    "INSERT INTO team_members (team_id, user_id, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
  );
  const selectMember = db.prepare("SELECT * FROM team_members WHERE team_id = ? AND user_id = ?");
  const selectMembers = db.prepare(
    "SELECT * FROM team_members WHERE team_id = ? ORDER BY created_at ASC",
  );
  const countMembersStmt = db.prepare(
    "SELECT COUNT(*) AS total FROM team_members WHERE team_id = ?",
  );
  const selectAllTeams = db.prepare(
    `SELECT ${TEAM_PROJECTION} FROM teams t WHERE ${INCLUDE_ARCHIVED_FILTER} ORDER BY t.created_at ASC`,
  );
  const selectTeamsForUser = db.prepare(
    `SELECT ${TEAM_PROJECTION}, m.role AS member_role FROM team_members m JOIN teams t ON t.team_id = m.team_id WHERE m.user_id = ? AND ${INCLUDE_ARCHIVED_FILTER} ORDER BY t.created_at ASC`,
  );
  const updateMemberRole = db.prepare(
    "UPDATE team_members SET role = ?, updated_at = ? WHERE team_id = ? AND user_id = ?",
  );
  const deleteMember = db.prepare("DELETE FROM team_members WHERE team_id = ? AND user_id = ?");
  const countOwners = db.prepare(
    "SELECT COUNT(*) AS total FROM team_members WHERE team_id = ? AND role = 'owner'",
  );
  const selectOwner = db.prepare(
    "SELECT user_id FROM team_members WHERE team_id = ? AND role = 'owner' LIMIT 1",
  );
  const insertProject = db.prepare(
    "INSERT INTO projects (project_id, team_id, name, name_normalized, workspace_identity, workspace_path, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const selectProject = db.prepare("SELECT * FROM projects WHERE project_id = ?");
  const selectProjects = db.prepare(
    "SELECT * FROM projects WHERE team_id = ? ORDER BY created_at ASC",
  );
  const selectProjectByWorkspace = db.prepare(
    "SELECT * FROM projects WHERE workspace_identity = ? LIMIT 1",
  );
  const touchTeam = db.prepare("UPDATE teams SET updated_at = ? WHERE team_id = ?");

  const countMembers = (teamId: string): number =>
    Number((countMembersStmt.get(teamId) as { total: number }).total);

  const getTeamById = (teamId: string): Team | undefined => {
    const row = selectTeam.get(teamId) as TeamRow | undefined;
    return row ? toTeam(row) : undefined;
  };

  /**
   * 成员上限的**唯一判据**。「直接加」与「兑换邀请」两条路都走它，
   * 所以上限不会只在其中一条路上生效——那种不对称很难测出来，但很容易被利用。
   */
  const assertMemberCapacity = (teamId: string): void => {
    const memberCount = countMembers(teamId);
    if (!hasRoomForMember(memberCount)) {
      throw new TeamError("conflict", teamMemberLimitReachedMessage(memberCount));
    }
  };

  const isTeamArchived = (teamId: string): boolean => {
    const row = selectTeam.get(teamId) as TeamRow | undefined;
    return row !== undefined && row.archived_at !== null;
  };

  /**
   * 归档的团队**只冻结「增长」，不冻结「收缩」**：
   * 读取（成员/项目/邀请列表）与反向操作（移除成员、改角色、撤销邀请）照常，
   * 但加成员、建项目、发新邀请、兑换邀请这四种「让团队变大」的动作都要先恢复。
   *
   * 为什么选这个边界：归档的语义是「这摊事停了」，而不是「锁库」。若连移除成员都禁掉，
   * 管理员想先清干净再删除就得先恢复一次——多出来的步骤不带来任何安全收益。
   *
   * 判据只有这一处，`addMember` / `createProject` / 建邀请都调它。
   */
  const assertTeamActive = (teamId: string): void => {
    if (isTeamArchived(teamId)) {
      throw new TeamError("conflict", "Team is archived; restore it before making changes.");
    }
  };

  // 归档/恢复/删除（`teamLifecycle.ts`）与邀请（`inviteRepo.ts`）都共享这一个连接，
  // 各自需要的团队访问器在此注入，避免三个文件各写一份 SQL。
  const lifecycle = createTeamLifecycleRepository(db, now, {
    getTeam: getTeamById,
    isMember: (teamId, userId) => selectMember.get(teamId, userId) !== undefined,
  });

  const inviteRepository = createInviteRepository(db, now, {
    assertMemberCapacity,
    assertTeamActive,
    findMember: (teamId, userId) => selectMember.get(teamId, userId) !== undefined,
    insertMember: ({ role, teamId, userId }) => {
      const at = now();
      insertMember.run(teamId, userId, role, at, at);
    },
    isTeamArchived,
    isTeamKnown: (teamId) => selectTeam.get(teamId) !== undefined,
    touchTeam: (teamId) => touchTeam.run(now(), teamId),
  });

  const repository: TeamRepository = {
    createTeam(input) {
      const name = assertUsableName(input.name, "Team name");
      const at = now();
      const teamId = randomUUID();
      try {
        insertTeam.run(teamId, name, normalizeName(name), at, at, input.createdBy);
      } catch (error) {
        if (
          String((error as { message?: string }).message ?? "").includes("UNIQUE constraint failed")
        ) {
          throw new TeamError("conflict", "A team with this name already exists.");
        }
        throw error;
      }
      // 创建者自动成为 owner：这同时解决了「第一个团队由谁拥有」的引导问题，
      // 不必再为它设计一条特例路径。
      insertMember.run(teamId, input.createdBy, "owner", at, at);
      const created = repository.getTeam(teamId);
      if (!created) throw new TeamError("invalid", "Team insert did not persist.");
      return created;
    },

    getTeam: getTeamById,

    findTeamByName(name) {
      const row = selectTeamByName.get(normalizeName(name)) as TeamRow | undefined;
      return row ? toTeam(row) : undefined;
    },

    listMembers(teamId) {
      const rows = selectMembers.all(teamId) as unknown as MemberRow[];
      return rows.map(toMember);
    },

    countMembers,

    listAllTeams(options) {
      const rows = selectAllTeams.all(options?.includeArchived ? 1 : 0) as unknown as TeamRow[];
      return rows.map(toTeam);
    },

    listTeamsForUser(userId, options) {
      const rows = selectTeamsForUser.all(
        userId,
        options?.includeArchived ? 1 : 0,
      ) as unknown as (TeamRow & { member_role: string })[];
      return rows.map((row) => ({
        role: isTeamRole(row.member_role) ? row.member_role : "viewer",
        team: toTeam(row),
      }));
    },

    isTeamArchived,

    // 归档/恢复/删除在 `teamLifecycle.ts`（那里有状态机图与四条删除的事务边界）；
    // 这里只做委托，让调用方仍然只面对一个 `TeamRepository`。
    archiveTeam: (input) => lifecycle.archiveTeam(input),
    restoreTeam: (input) => lifecycle.restoreTeam(input),
    deleteTeam: (input) => lifecycle.deleteTeam(input),

    addMember(input) {
      if (!repository.getTeam(input.teamId)) throw new TeamError("not_found", "Team not found.");
      if (input.role === "owner") {
        // 第二个 owner 会让「谁有权移交/解散」变得不确定；移交有显式入口。
        throw new TeamError("invalid", "Use transferOwnership to change the team owner.");
      }
      // 顺序固定：先判归档再判上限。反过来的话，「往已归档的团队里加人」会先报
      // 「团队已满」——那是把人往错误的修法上引（该做的是恢复，不是删人）。
      assertTeamActive(input.teamId);
      assertMemberCapacity(input.teamId);
      const at = now();
      try {
        insertMember.run(input.teamId, input.userId, input.role, at, at);
      } catch (error) {
        if (
          String((error as { message?: string }).message ?? "").includes("UNIQUE constraint failed")
        ) {
          throw new TeamError("conflict", "User is already a member of this team.");
        }
        throw error;
      }
      touchTeam.run(at, input.teamId);
      const member = selectMember.get(input.teamId, input.userId) as MemberRow | undefined;
      if (!member) throw new TeamError("invalid", "Member insert did not persist.");
      return toMember(member);
    },

    setMemberRole(input) {
      const existing = selectMember.get(input.teamId, input.userId) as MemberRow | undefined;
      if (!existing) throw new TeamError("not_found", "Member not found.");
      if (input.role === "owner") {
        throw new TeamError("invalid", "Use transferOwnership to change the team owner.");
      }
      if (existing.role === "owner") {
        // 降级最后一个 owner 会让团队失去有权移交/解散的人。
        throw new TeamError("invalid", "Transfer ownership before changing the owner's role.");
      }
      const at = now();
      updateMemberRole.run(input.role, at, input.teamId, input.userId);
      touchTeam.run(at, input.teamId);
      const updated = selectMember.get(input.teamId, input.userId) as unknown as MemberRow;
      return toMember(updated);
    },

    removeMember(input) {
      const existing = selectMember.get(input.teamId, input.userId) as MemberRow | undefined;
      if (!existing) return false;
      if (existing.role === "owner") {
        throw new TeamError("invalid", "Transfer ownership before removing the owner.");
      }
      const at = now();
      const removed = Number(deleteMember.run(input.teamId, input.userId).changes) > 0;
      if (removed) touchTeam.run(at, input.teamId);
      return removed;
    },

    transferOwnership(input) {
      const currentOwner = (selectOwner.get(input.teamId) as { user_id: string } | undefined)
        ?.user_id;
      if (!currentOwner) throw new TeamError("not_found", "Team has no owner.");
      const target = selectMember.get(input.teamId, input.toUserId) as MemberRow | undefined;
      if (!target) throw new TeamError("not_found", "Target user is not a member of this team.");
      if (Number((countOwners.get(input.teamId) as { total: number }).total) !== 1) {
        // 出现多个 owner 说明有人绕过本模块改了库；此时静默「修好」会掩盖问题。
        throw new TeamError(
          "invalid",
          "Team has more than one owner; resolve the inconsistency before transferring.",
        );
      }

      const at = now();
      // 两步顺序固定：先把新 owner 写上，再降原 owner。反过来会经过一个「零 owner」的瞬间。
      updateMemberRole.run("owner", at, input.teamId, input.toUserId);
      if (currentOwner !== input.toUserId) {
        updateMemberRole.run("admin", at, input.teamId, currentOwner);
      }
      touchTeam.run(at, input.teamId);
    },

    resolveTeamRole(input) {
      const member = selectMember.get(input.teamId, input.userId) as MemberRow | undefined;
      return member ? toMember(member).role : undefined;
    },

    createProject(input) {
      if (!repository.getTeam(input.teamId)) throw new TeamError("not_found", "Team not found.");
      // 归档的团队不能长出新资产：否则「归档」只是把它从列表里藏起来，
      // 而别人仍然能在里面继续堆积东西——那不是归档该有的语义。
      assertTeamActive(input.teamId);
      const name = assertUsableName(input.name, "Project name");
      const at = now();
      const projectId = randomUUID();
      try {
        insertProject.run(
          projectId,
          input.teamId,
          name,
          normalizeName(name),
          input.workspaceIdentity ?? null,
          input.workspacePath ?? null,
          at,
          at,
        );
      } catch (error) {
        if (
          String((error as { message?: string }).message ?? "").includes("UNIQUE constraint failed")
        ) {
          throw new TeamError("conflict", "A project with this name already exists in the team.");
        }
        throw error;
      }
      const created = repository.getProject(projectId);
      if (!created) throw new TeamError("invalid", "Project insert did not persist.");
      return created;
    },

    getProject(projectId) {
      const row = selectProject.get(projectId) as ProjectRow | undefined;
      return row ? toProject(row) : undefined;
    },

    listProjects(teamId) {
      const rows = selectProjects.all(teamId) as unknown as ProjectRow[];
      return rows.map(toProject);
    },

    findProjectByWorkspace(workspaceIdentity) {
      const row = selectProjectByWorkspace.get(workspaceIdentity) as ProjectRow | undefined;
      return row ? toProject(row) : undefined;
    },

    invites: inviteRepository,

    resolveProjectRole(input) {
      const project = repository.getProject(input.projectId);
      if (!project) return undefined;
      return repository.resolveTeamRole({ teamId: project.teamId, userId: input.userId });
    },
  };

  return repository;
}
