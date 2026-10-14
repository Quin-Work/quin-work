/**
 * 自托管接入面的对外入口（PRD-Luan-Work.md FR-4.15）。
 *
 * 单独一个小 barrel 的唯一目的是**让根 barrel 不超行数上限**（`index.ts` 已经贴着 400 行，
 * 每加一组导出都要重新排版一次）。这里再 `export *` 一层，语义上等价于把两组导出直接写在根里。
 */

export {
  ENTITLEMENT_MICRO_UNITS_PER_USD,
  ISelfHostedEntitlementService,
  unconfiguredEntitlementSnapshot,
} from "../entitlement/selfHostedEntitlement.js";
export type { SelfHostedEntitlementSnapshot } from "../entitlement/selfHostedEntitlement.js";
export {
  SELF_HOSTED_DESKTOP_PATHS,
  SELF_HOSTED_HANDOFF_FLOW,
  buildSelfHostedDesktopStartUrl,
  exchangeSelfHostedCode,
  resolveSelfHostedHandoff,
} from "./selfHostedAccountClient.js";
export type {
  SelfHostedAccountFetch,
  SelfHostedAccountUser,
  SelfHostedCodeExchange,
  SelfHostedHandoff,
} from "./selfHostedAccountClient.js";
// 团队与成员管理（FR-5.1 / FR-5.2 的客户端一半）：与账号接入共用同一个 baseUrl/token。
export {
  addMember,
  archiveTeam,
  createInvite,
  createProject,
  createTeam,
  deleteTeam,
  listInvites,
  listMembers,
  listProjects,
  listTeams,
  redeemInvite,
  removeMember,
  restoreTeam,
  revokeInvite,
  setMemberRole,
  transferOwnership,
} from "./teamsClient.js";
export { TEAMS_FETCH_TIMEOUT_MS, TEAMS_UNCONFIGURED_ERROR } from "./teamsClientTransport.js";
export type {
  TeamActionOutcome,
  TeamFailure,
  TeamFailureReason,
  TeamRequestInput,
  TeamResult,
  TeamsFetch,
  TeamsFetchInit,
  TeamsFetchResponse,
  TeamsTransportConfig,
} from "./teamsClientTransport.js";
export type {
  TeamCreatedInvite,
  TeamInviteStatus,
  TeamInviteView,
  TeamMemberView,
  TeamProjectView,
  TeamView,
} from "./teamsClientViews.js";
export type { TeamsClientDeps, TeamWritableRole } from "./teamsClient.js";
