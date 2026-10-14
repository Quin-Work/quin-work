import type { TeamRole } from "../accounts/teamRoles.js";
import {
  acceptEmptyBody,
  requestTeamEndpoint,
  type TeamActionOutcome,
  type TeamResult,
  type TeamsFetch,
  type TeamsTransportConfig,
} from "./teamsClientTransport.js";
import {
  readCreatedInvite,
  readDeletedTeamCounts,
  readInviteList,
  readMemberList,
  readMemberResult,
  readProjectList,
  readProjectResult,
  readRedeemedInvite,
  readTeamList,
  readTeamResult,
  type TeamCreatedInvite,
  type TeamInviteView,
  type TeamMemberView,
  type TeamProjectView,
  type TeamView,
} from "./teamsClientViews.js";

/**
 * 团队与成员管理的客户端（PRD-Quin-Work.md FR-5.1 / FR-5.2 的客户端一半）。
 *
 * 覆盖范围**严格对齐** `packages/quin-server-cli/src/server-core/teamRoutes.ts` 已有的端点：
 * 没有的端点（删团队、移除项目、列出全站用户……）这里一律不发明——
 * 客户端先于服务端造接口，只会得到一堆永远 404 的按钮。
 *
 * 凭据与自托管权益面**共用**设置里的 `selfHostedEntitlement.{baseUrl, token}`
 * （同一个实例的账号就一套凭据，见 `useSelfHostedAccountLogin`），
 * 令牌用法是 `Authorization: Bearer <token>`（服务端 `readSessionToken` 的约定）。
 * 失败语义与请求细节见 `teamsClientTransport`，这里只负责"每个端点的请求体与响应体形状"。
 *
 * 不复用 `@quin/services/node` 的仓储类型：那是服务端实现，渲染进程拿不到（会拖进 `node:crypto`）。
 */

export interface TeamsClientDeps {
  readonly config: TeamsTransportConfig | undefined;
  /** 注入 HTTP 端口（测试用假实现；真实调用传 `globalThis.fetch`）。 */
  readonly fetch: TeamsFetch;
}

/** 服务端拒收 `owner`：所有权只能经移交产生（否则会出现两个 owner）。 */
export type TeamWritableRole = Exclude<TeamRole, "owner">;

const TEAMS_PATH = "/api/teams";
const INVITE_REDEEM_PATH = "/api/invites/redeem";

function teamPath(teamId: string, suffix = ""): string {
  return `${TEAMS_PATH}/${encodeURIComponent(teamId)}${suffix}`;
}

function roleBody(
  role: TeamWritableRole,
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  return { role, ...extra };
}

/**
 * 列团队。
 *
 * **响应有两种形状**：持共享凭据（服务端 root）时是裸团队数组，
 * 普通账号时是 `[{ role, team }]`（`role` 是"我在这个团队里的角色"）。
 * 两种都在 `readTeamList` 里归一，界面因此不需要知道调用者是谁。
 *
 * `includeArchived: true` 才拿得到已归档的团队——服务端默认把它们排除在外。
 * 设置页要显示「已归档」徽章与恢复/删除入口，所以它显式索取；普通调用方不该传。
 */
export function listTeams(
  deps: TeamsClientDeps,
  input: { readonly includeArchived?: boolean | undefined } = {},
): Promise<TeamResult<{ teams: TeamView[] }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      forbidden: "这个账号没有可读的团队，或实例不允许列出团队。",
    },
    method: "GET",
    path: TEAMS_PATH,
    ...(input.includeArchived ? { query: { includeArchived: "true" } } : {}),
    read: (body) => {
      const teams = readTeamList(body);
      return teams === undefined ? undefined : { teams };
    },
  });
}

/** 建团队。**创建者必须是一个真实账号**——root 没有账号，服务端会回 403。 */
export function createTeam(
  deps: TeamsClientDeps,
  input: { readonly name: string },
): Promise<TeamResult<{ team: TeamView }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      conflict: "同名团队已存在。",
      forbidden: "建团队需要账号会话：持有共享凭据时服务端不知道该把所有权给谁。",
      invalid: "团队名不能为空。",
    },
    body: { name: input.name.trim() },
    method: "POST",
    path: TEAMS_PATH,
    read: (body) => {
      const team = readTeamResult(body);
      return team === undefined ? undefined : { team };
    },
  });
}

/** 列成员。需要该团队的 `read_team`；无权与不存在都是同一个 404。 */ export function listMembers(
  deps: TeamsClientDeps,
  input: { readonly teamId: string },
): Promise<TeamResult<{ members: TeamMemberView[] }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    method: "GET",
    path: teamPath(input.teamId, "/members"),
    read: (body) => {
      const members = readMemberList(body);
      return members === undefined ? undefined : { members };
    },
  });
}

/** 加成员。需要 `manage_members`；`userId` 必须是实例里已存在的账号。 */
export function addMember(
  deps: TeamsClientDeps,
  input: { readonly role: TeamWritableRole; readonly teamId: string; readonly userId: string },
): Promise<TeamResult<{ member: TeamMemberView }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      conflict: "这个账号已经是团队成员了。",
      invalid: "角色只能是 admin / member / viewer。",
      notFound: "实例里没有这个账号。",
    },
    body: roleBody(input.role, { userId: input.userId.trim() }),
    method: "POST",
    path: teamPath(input.teamId, "/members"),
    read: (body) => {
      const member = readMemberResult(body);
      return member === undefined ? undefined : { member };
    },
  });
}

/** 改成员角色。降级 owner 会被服务端按 409 拒绝：必须先移交所有权。 */
export function setMemberRole(
  deps: TeamsClientDeps,
  input: { readonly role: TeamWritableRole; readonly teamId: string; readonly userId: string },
): Promise<TeamResult<{ member: TeamMemberView }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      conflict: "owner 的角色改不了：先把所有权移交给别人。",
      invalid: "角色只能是 admin / member / viewer。",
      notFound: "这个人不在此团队里。",
    },
    body: roleBody(input.role),
    method: "POST",
    path: teamPath(input.teamId, `/members/${encodeURIComponent(input.userId)}/role`),
    read: (body) => {
      const member = readMemberResult(body);
      return member === undefined ? undefined : { member };
    },
  });
}

/** 移除成员。移除 owner 同样要先把所有权交出去。 */
export function removeMember(
  deps: TeamsClientDeps,
  input: { readonly teamId: string; readonly userId: string },
): Promise<TeamActionOutcome> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      conflict: "owner 不能被移除：先把所有权移交给别人。",
      notFound: "这个人不在此团队里。",
    },
    method: "POST",
    path: teamPath(input.teamId, `/members/${encodeURIComponent(input.userId)}/removal`),
    read: acceptEmptyBody,
  });
}

/** 移交所有权。需要 `manage_team`（只有 owner 与 root 有）。 */
export function transferOwnership(
  deps: TeamsClientDeps,
  input: { readonly teamId: string; readonly userId: string },
): Promise<TeamActionOutcome> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      invalid: "只能把所有权移交给这个团队里已有的成员。",
      notFound: "目标成员不在此团队里。",
    },
    body: { userId: input.userId.trim() },
    method: "POST",
    path: teamPath(input.teamId, "/owner"),
    read: acceptEmptyBody,
  });
}

/**
 * 归档。需要 `manage_team`（owner）。
 *
 * **幂等**：已经归档的团队再归档一次也回 200，服务端保留最初的归档时间。
 * 回传归档后的团队（含 `archivedAt`），界面因此不必为了刷新一个时间戳再拉一次列表。
 */
export function archiveTeam(
  deps: TeamsClientDeps,
  input: { readonly teamId: string },
): Promise<TeamResult<{ team: TeamView }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      invalid: "只有 owner 能归档团队。",
      notFound: "这个团队不存在，或者你的账号看不到它。",
    },
    method: "POST",
    path: teamPath(input.teamId, "/archival"),
    read: (body) => {
      const team = readTeamResult(body);
      return team === undefined ? undefined : { team };
    },
  });
}

/** 恢复归档的团队。未归档时同样是 200（幂等）。 */
export function restoreTeam(
  deps: TeamsClientDeps,
  input: { readonly teamId: string },
): Promise<TeamResult<{ team: TeamView }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      invalid: "只有 owner 能恢复团队。",
      notFound: "这个团队不存在，或者你的账号看不到它。",
    },
    method: "POST",
    path: teamPath(input.teamId, "/restoration"),
    read: (body) => {
      const team = readTeamResult(body);
      return team === undefined ? undefined : { team };
    },
  });
}

/**
 * 解散团队。**不可撤销**，且服务端只接受**已归档**的团队：
 * 未归档时回 409，文案里点明「先归档」——那不是失败得莫名其妙，是两段式的第一段还没走。
 *
 * 调用方（设置页）必须自己先做二次确认：这个函数不会替调用方拦任何一次点击。
 */
export function deleteTeam(
  deps: TeamsClientDeps,
  input: { readonly teamId: string },
): Promise<TeamResult<{ deleted: { invites: number; members: number; projects: number } }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      conflict: "这个团队还没归档：删除不可撤销，所以要先归档、确认无误后再删。",
      invalid: "只有 owner 能解散团队。",
      notFound: "这个团队不存在，或者你的账号看不到它。",
    },
    method: "DELETE",
    path: teamPath(input.teamId),
    read: (body) => {
      const deleted = readDeletedTeamCounts(body);
      return deleted === undefined ? undefined : { deleted };
    },
  });
}

/**
 * 列邀请。**列表里没有明文码、也没有邀请链接**：库里只存摘要，
 * 明文只在创建时交付一次。状态是服务端派生的（`inviteStatus`）。
 */
export function listInvites(
  deps: TeamsClientDeps,
  input: { readonly teamId: string },
): Promise<TeamResult<{ invites: TeamInviteView[] }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    method: "GET",
    path: teamPath(input.teamId, "/invites"),
    read: (body) => {
      const invites = readInviteList(body);
      return invites === undefined ? undefined : { invites };
    },
  });
}

/** 建邀请。可选项：`email`（绑定兑换者）、`maxUses`、`expiresAt`（毫秒时间戳）、`label`。 */
export function createInvite(
  deps: TeamsClientDeps,
  input: {
    readonly email?: string | undefined;
    readonly expiresAt?: number | undefined;
    readonly label?: string | undefined;
    readonly maxUses?: number | undefined;
    readonly role: TeamWritableRole;
    readonly teamId: string;
  },
): Promise<TeamResult<TeamCreatedInvite>> {
  const extra: Record<string, unknown> = {};
  const email = input.email?.trim();
  if (email) extra["email"] = email;
  const label = input.label?.trim();
  if (label) extra["label"] = label;
  if (input.maxUses !== undefined) extra["maxUses"] = input.maxUses;
  if (input.expiresAt !== undefined) extra["expiresAt"] = input.expiresAt;
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      forbidden: "不能授出高于自己的角色。",
      invalid: "检查一下角色、有效期与可用次数：实例不接受这些取值。",
    },
    body: roleBody(input.role, extra),
    method: "POST",
    path: teamPath(input.teamId, "/invites"),
    read: readCreatedInvite,
  });
}

/** 撤销邀请。已经撤销/不存在的邀请回 404。 */
export function revokeInvite(
  deps: TeamsClientDeps,
  input: { readonly inviteId: string; readonly teamId: string },
): Promise<TeamActionOutcome> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: { notFound: "这个邀请不存在，或者已经被撤销了。" },
    method: "POST",
    path: teamPath(input.teamId, `/invites/${encodeURIComponent(input.inviteId)}/revocation`),
    read: acceptEmptyBody,
  });
}

/**
 * 兑换邀请码。**不要团队权限**（受邀者本来就不是成员），但要已认证账号。
 *
 * 服务端刻意不区分"码不存在 / 已撤销 / 已过期 / 已用尽 / 已是成员"，
 * 所以这里也只有一句话；唯有绑定到**别的邮箱**时才单独说清（403）。
 */
export function redeemInvite(
  deps: TeamsClientDeps,
  input: { readonly code: string },
): Promise<TeamResult<{ member?: TeamMemberView | undefined; teamId: string }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      forbidden: "这个邀请是发给另一个邮箱的。",
      invalid: "邀请码不可用：可能已过期、已撤销、已用尽，或者你已经是成员了。",
    },
    body: { code: input.code.trim() },
    method: "POST",
    path: INVITE_REDEEM_PATH,
    read: readRedeemedInvite,
  });
}

/** 列团队项目。需要该团队的 `read_team`。 */
export function listProjects(
  deps: TeamsClientDeps,
  input: { readonly teamId: string },
): Promise<TeamResult<{ projects: TeamProjectView[] }>> {
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    method: "GET",
    path: teamPath(input.teamId, "/projects"),
    read: (body) => {
      const projects = readProjectList(body);
      return projects === undefined ? undefined : { projects };
    },
  });
}

/**
 * 建项目。`workspacePath` 是 `/api/server-info` 里工作区列表的来源——
 * 没有它，这个项目不会出现在客户端可以打开的工作区里。
 */
export function createProject(
  deps: TeamsClientDeps,
  input: {
    readonly name: string;
    readonly teamId: string;
    readonly workspaceIdentity?: string | undefined;
    readonly workspacePath?: string | undefined;
  },
): Promise<TeamResult<{ project: TeamProjectView }>> {
  const body: Record<string, unknown> = { name: input.name.trim() };
  const workspaceIdentity = input.workspaceIdentity?.trim();
  if (workspaceIdentity) body["workspaceIdentity"] = workspaceIdentity;
  const workspacePath = input.workspacePath?.trim();
  if (workspacePath) body["workspacePath"] = workspacePath;
  return requestTeamEndpoint({
    config: deps.config,
    fetch: deps.fetch,
    messages: {
      conflict: "这个团队里已经有同名项目了。",
      invalid: "项目名不能为空。",
    },
    body,
    method: "POST",
    path: teamPath(input.teamId, "/projects"),
    read: (responseBody) => {
      const project = readProjectResult(responseBody);
      return project === undefined ? undefined : { project };
    },
  });
}
