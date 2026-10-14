import { isTeamRole, type TeamRole } from "../accounts/teamRoles.js";

/**
 * 团队接口的响应视图与解析（PRD-Quin-Work.md FR-5.1 / FR-5.2 的客户端一半）。
 *
 * 为什么不直接复用 `@quin/services/node` 里的仓储类型：客户端拿到的是 JSON，
 * 要逐个字段校验**未知输入**（自托管实例可能比客户端落后一个版本），
 * 而仓储类型保证的是"库里存了什么"。共用一份类型会把这两种保证混成一种，
 * 结果是形状不对时服务端信任客户端、客户端信任服务端，谁都不校验。
 *
 * 判据是"**界面真正要用的字段在不在**"：`teamId` / `name` / `userId` / `role` 缺一个就
 * 判 `malformed`；时间戳这类只用于展示的字段缺了就留空——留空比编一个 0 更诚实。
 */

/** 邀请的对外状态，与 `inviteRepo.inviteStatus` 的派生口径一致（不是库里的字段）。 */
export type TeamInviteStatus = "accepted" | "expired" | "pending" | "revoked";

export interface TeamView {
  /**
   * 归档时间戳；**只有已归档的团队才有这个字段**（未归档时字段缺失）。
   * 服务端 v6 起才有这一列，碰到旧实例时它同样是 `undefined`——
   * 界面因此把「没有这个字段」当作「在用」，与旧实例的行为一致。
   */
  readonly archivedAt?: number;
  readonly createdAt?: number;
  readonly createdBy?: string;
  /**
   * 当前成员数。服务端列表/详情都会带；缺省内是旧实例，界面就不显示人数。
   * （判据是「字段在不在」，不是拿 0 当未知。）
   */
  readonly memberCount?: number;
  /**
   * 这个团队当前生效的人数上限。**由服务端给出**而不是客户端写死：
   * 上限是服务端的判据，客户端复刻一份的话，两侧一旦不一致就会出现
   * 「界面说还能加、服务端回 409」这种只在一侧成立的结论。
   */
  readonly memberLimit?: number;
  readonly name: string;
  /**
   * 当前调用者在这个团队里的角色。**只有普通账号的列表端点会回带**：
   * 持有共享凭据（root）时服务端返回裸团队数组，此时它是 `undefined`。
   */
  readonly role?: TeamRole;
  readonly teamId: string;
  readonly updatedAt?: number;
}

export interface TeamMemberView {
  readonly createdAt?: number;
  readonly role: TeamRole;
  readonly teamId?: string;
  readonly updatedAt?: number;
  readonly userId: string;
}

export interface TeamInviteView {
  readonly createdAt?: number;
  readonly createdBy?: string;
  readonly email?: string;
  readonly expiresAt?: number;
  readonly inviteId: string;
  readonly label?: string;
  readonly maxUses?: number;
  readonly revoked?: boolean;
  readonly role: TeamRole;
  readonly status?: TeamInviteStatus;
  readonly teamId?: string;
  readonly usedCount?: number;
}

export interface TeamProjectView {
  readonly createdAt?: number;
  readonly name: string;
  readonly projectId: string;
  readonly teamId?: string;
  readonly updatedAt?: number;
  readonly workspaceIdentity?: string;
  readonly workspacePath?: string;
}

/** 建邀请的一次性交付：明文码与链接只在创建响应里出现过一次。 */
export interface TeamCreatedInvite {
  readonly code: string;
  readonly invite: TeamInviteView;
  readonly inviteUrl?: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function readString(source: Record<string, unknown>, key: string): string | undefined {
  const value = source[key];
  return typeof value === "string" ? value : undefined;
}

function readNumber(source: Record<string, unknown>, key: string): number | undefined {
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function readBoolean(source: Record<string, unknown>, key: string): boolean | undefined {
  const value = source[key];
  return typeof value === "boolean" ? value : undefined;
}

function readNonEmptyString(source: Record<string, unknown>, key: string): string | undefined {
  const value = readString(source, key)?.trim();
  return value === undefined || value === "" ? undefined : value;
}

const INVITE_STATUSES: readonly TeamInviteStatus[] = ["accepted", "expired", "pending", "revoked"];

function readInviteStatus(
  source: Record<string, unknown>,
  key: string,
): TeamInviteStatus | undefined {
  const value = readString(source, key);
  return INVITE_STATUSES.find((candidate) => candidate === value);
}

/** 单个团队。服务端有两种形状：裸团队，或普通账号列表里的 `{ role, team }`。 */
export function readTeam(value: unknown): TeamView | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const wrapped = asRecord(record["team"]);
  if (wrapped) {
    const team = readTeam(wrapped);
    if (!team) return undefined;
    const role = readString(record, "role");
    return isTeamRole(role) ? { ...team, role } : team;
  }
  const teamId = readNonEmptyString(record, "teamId");
  const name = readString(record, "name");
  if (!teamId || name === undefined) return undefined;
  const role = readString(record, "role");
  // 三个新字段用**条件展开**而不是 `field: readNumber(...)`：接口上的判据是
  // 「字段在不在」（旧实例不发这些字段），写成显式的 `undefined` 键会让
  // 「服务端没给」与「服务端给了 undefined」看起来一样，调用方也就没法分辨。
  const archivedAt = readNumber(record, "archivedAt");
  const memberCount = readNumber(record, "memberCount");
  const memberLimit = readNumber(record, "memberLimit");
  return {
    ...(archivedAt === undefined ? {} : { archivedAt }),
    createdAt: readNumber(record, "createdAt"),
    createdBy: readString(record, "createdBy"),
    ...(memberCount === undefined ? {} : { memberCount }),
    ...(memberLimit === undefined ? {} : { memberLimit }),
    name,
    ...(isTeamRole(role) ? { role } : {}),
    teamId,
    updatedAt: readNumber(record, "updatedAt"),
  };
}

function readList<T>(
  body: unknown,
  key: string,
  readEntry: (value: unknown) => T | undefined,
): T[] | undefined {
  const record = asRecord(body);
  const entries = record?.[key];
  if (!Array.isArray(entries)) return undefined;
  const parsed: T[] = [];
  for (const entry of entries) {
    const item = readEntry(entry);
    // 一条坏记录不该把整张列表变成"读不到"：跳过它，其余的照常显示。
    if (item !== undefined) parsed.push(item);
  }
  return parsed;
}

export function readTeamList(body: unknown): TeamView[] | undefined {
  return readList(body, "teams", readTeam);
}

function readMember(value: unknown): TeamMemberView | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const userId = readNonEmptyString(record, "userId");
  const role = readString(record, "role");
  if (!userId || !isTeamRole(role)) return undefined;
  return {
    createdAt: readNumber(record, "createdAt"),
    role,
    teamId: readString(record, "teamId"),
    updatedAt: readNumber(record, "updatedAt"),
    userId,
  };
}

export function readMemberList(body: unknown): TeamMemberView[] | undefined {
  return readList(body, "members", readMember);
}

export function readMemberResult(body: unknown): TeamMemberView | undefined {
  return readMember(asRecord(body)?.["member"]);
}

export function readTeamResult(body: unknown): TeamView | undefined {
  return readTeam(asRecord(body)?.["team"]);
}

function readInvite(value: unknown): TeamInviteView | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const inviteId = readNonEmptyString(record, "inviteId");
  const role = readString(record, "role");
  if (!inviteId || !isTeamRole(role)) return undefined;
  return {
    createdAt: readNumber(record, "createdAt"),
    createdBy: readString(record, "createdBy"),
    email: readString(record, "email"),
    expiresAt: readNumber(record, "expiresAt"),
    inviteId,
    label: readString(record, "label"),
    maxUses: readNumber(record, "maxUses"),
    revoked: readBoolean(record, "revoked"),
    role,
    status: readInviteStatus(record, "status"),
    teamId: readString(record, "teamId"),
    usedCount: readNumber(record, "usedCount"),
  };
}

export function readInviteList(body: unknown): TeamInviteView[] | undefined {
  return readList(body, "invites", readInvite);
}

/** 建邀请的响应：明文码只在这里出现一次，缺了它这次交付就没有意义（列表端点永远不给码）。 */
export function readCreatedInvite(body: unknown): TeamCreatedInvite | undefined {
  const record = asRecord(body);
  if (!record) return undefined;
  const code = readNonEmptyString(record, "code");
  const invite = readInvite(record["invite"]);
  if (!code || !invite) return undefined;
  return { code, invite, inviteUrl: readString(record, "invite_url") };
}

export function readRedeemedInvite(
  body: unknown,
): { member?: TeamMemberView; teamId: string } | undefined {
  const record = asRecord(body);
  if (!record) return undefined;
  const teamId = readNonEmptyString(record, "teamId");
  if (!teamId) return undefined;
  return { member: readMember(record["member"]), teamId };
}

function readProject(value: unknown): TeamProjectView | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const projectId = readNonEmptyString(record, "projectId");
  const name = readString(record, "name");
  if (!projectId || name === undefined) return undefined;
  return {
    createdAt: readNumber(record, "createdAt"),
    name,
    projectId,
    teamId: readString(record, "teamId"),
    updatedAt: readNumber(record, "updatedAt"),
    workspaceIdentity: readString(record, "workspaceIdentity"),
    workspacePath: readString(record, "workspacePath"),
  };
}

export function readProjectList(body: unknown): TeamProjectView[] | undefined {
  return readList(body, "projects", readProject);
}

export function readProjectResult(body: unknown): TeamProjectView | undefined {
  return readProject(asRecord(body)?.["project"]);
}

/**
 * 解散团队的响应：各删掉多少行。
 *
 * **缺这几个数不算 `malformed`**，与 `teamSettingsPresentation` 那句「判据是界面真正
 * 要用的字段在不在」同一口径：这三个数不是渲染的必需品，而删除**已经发生**了。
 * 把它报成失败会让用户以为没删掉、再点第二次（第二次是 404）。所以缺了就当 0，
 * 只有连一个对象都不是（对面压根不是这个契约）时才判 `malformed`。
 */
export function readDeletedTeamCounts(
  body: unknown,
): { invites: number; members: number; projects: number } | undefined {
  const record = asRecord(body);
  if (!record) return undefined;
  const deleted = asRecord(record["deleted"]) ?? {};
  return {
    invites: readNumber(deleted, "invites") ?? 0,
    members: readNumber(deleted, "members") ?? 0,
    projects: readNumber(deleted, "projects") ?? 0,
  };
}
