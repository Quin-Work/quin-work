import type { Project, TeamRepository, TeamRole } from "./teamRepo.js";

/**
 * 团队资源的访问判定（PRD-Luan-Work.md FR-4.4，P0）。
 *
 * 这一层是把 FR-4.3 的**角色模型**接到请求路径上的唯一入口。做法上刻意只用
 * 「角色 → 权限」的**纯映射**加一次仓库查询，不引入策略引擎：规则少且稳定时，
 * 一张表比一层抽象更容易审阅，也更容易测。
 *
 * 权限集合取自 PRD 的验收项：1258 行要求「viewer 角色无法修改团队资产、无法执行
 * destructive 工具」，1232 行禁止「多人同时拥有 agent 派发权」。后者是运行时
 * owner/lease 的职责，不在本层——本层只回答「这个人有没有资格申请派发权」。
 */

export const AclPermission = {
  /** 查看团队/项目与其下的只读内容。 */
  ReadTeam: "read_team",
  /** 申请 agent 派发权（host capability）。 */
  DispatchAgent: "dispatch_agent",
  /** 增删成员、调整成员角色。 */
  ManageMembers: "manage_members",
  /** 团队级设置：改名、建立/删除项目、移交所有权。 */
  ManageTeam: "manage_team",
} as const;

export type AclPermission = (typeof AclPermission)[keyof typeof AclPermission];

/**
 * 角色到权限的映射。**viewer 一律只读**——这是 PRD 明确点名的验收项。
 * `member` 可以派发 agent（正常协作成员），但不能碰成员与团队设置。
 */
const ROLE_PERMISSIONS: Record<TeamRole, readonly AclPermission[]> = {
  admin: [AclPermission.ReadTeam, AclPermission.DispatchAgent, AclPermission.ManageMembers],
  member: [AclPermission.ReadTeam, AclPermission.DispatchAgent],
  owner: [
    AclPermission.ReadTeam,
    AclPermission.DispatchAgent,
    AclPermission.ManageMembers,
    AclPermission.ManageTeam,
  ],
  viewer: [AclPermission.ReadTeam],
};

export function roleGrantsPermission(role: TeamRole, permission: AclPermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function permissionsForRole(role: TeamRole): readonly AclPermission[] {
  return ROLE_PERMISSIONS[role];
}

export interface WorkspaceAccess {
  project?: Project;
  role: TeamRole;
  teamId: string;
}

/**
 * 按工作区身份判定访问权。
 *
 * 找不到对应项目时返回 `undefined`——**未归类的工作区不等于公开**。调用方必须把
 * `undefined` 当作「无权限」处理；若默认为放行，那么任何新建的工作区都会在归入项目
 * 之前处于人人可见的状态。
 */
export function resolveWorkspaceAccess(
  repository: TeamRepository,
  input: { userId: string; workspaceIdentity: string },
): WorkspaceAccess | undefined {
  const project = repository.findProjectByWorkspace(input.workspaceIdentity);
  if (!project) return undefined;
  const role = repository.resolveProjectRole({
    projectId: project.projectId,
    userId: input.userId,
  });
  if (!role) return undefined;
  return { project, role, teamId: project.teamId };
}

export function canAccessWorkspace(
  repository: TeamRepository,
  input: { permission: AclPermission; userId: string; workspaceIdentity: string },
): boolean {
  const access = resolveWorkspaceAccess(repository, input);
  return access !== undefined && roleGrantsPermission(access.role, input.permission);
}

/**
 * 该用户在任何团队里是否具备某权限。
 *
 * 用于**没有指定工作区**的请求（例如申请 host capability）。语义是
 * 「这个人至少在某个团队里有这个资格」，而不是「对所有工作区都有」——
 * 具体到单个资源的判定必须走 `canAccessWorkspace`。
 *
 * **已归档的团队不算数**（`listTeamsForUser` 的默认判据）：归档是「这摊事停了」，
 * 停掉的团队不该继续给出派发权。这个方向是安全的一侧——它只会更严，
 * 不会因为归档状态而放行任何东西。要连归档一起看，调用方必须显式传
 * `{ includeArchived: true }`。
 */
export function canAnywhere(
  repository: TeamRepository,
  input: { permission: AclPermission; userId: string },
): boolean {
  return repository
    .listTeamsForUser(input.userId)
    .some(({ role }) => roleGrantsPermission(role, input.permission));
}

/**
 * 该用户在每个团队里可访问的项目（供 server-info 列出可见工作区）。
 *
 * **已归档团队的项目不在这里**：归档后那些工作区不该继续出现在客户端的可打开列表里
 * ——否则「归档」只把团队从一个列表里藏了起来，它名下的东西照旧人人可开。
 * 恢复团队会连带把它们带回来（归档不删数据）。
 */
export function listAccessibleProjects(
  repository: TeamRepository,
  userId: string,
): { project: Project; role: TeamRole }[] {
  const result: { project: Project; role: TeamRole }[] = [];
  for (const { role, team } of repository.listTeamsForUser(userId)) {
    if (!roleGrantsPermission(role, AclPermission.ReadTeam)) continue;
    for (const project of repository.listProjects(team.teamId)) {
      result.push({ project, role });
    }
  }
  return result;
}
