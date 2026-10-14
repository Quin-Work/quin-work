import { createHash, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { ensureOwnerOnlyDirectory } from "@quin/shared/node";
import {
  ACCOUNTS_SCHEMA_V1,
  ACCOUNTS_SCHEMA_V2,
  ACCOUNTS_SCHEMA_V3,
  ACCOUNTS_SCHEMA_V4,
  ACCOUNTS_SCHEMA_V5,
  ACCOUNTS_SCHEMA_V6,
  ACCOUNTS_SCHEMA_VERSION,
} from "./schema.js";
import { createTeamRepository, type TeamRepository } from "./teamRepo.js";
import { hashPassword, verifyPassword } from "./passwordHash.js";

/**
 * 本地账号仓库（PRD-Quin-Work.md FR-4.2，P0）。
 *
 * 与 `session/*Repo` 同一套约定：`node:sqlite` 的 `DatabaseSync`、WAL、
 * `busy_timeout`，并且用 `createRequire` 取 `node:sqlite`（构建器会把裸 import
 * 改写成不存在的 npm 包）。
 *
 * 三条刻意选择：
 *   ① **规范化列独立存放**，而不是用 `COLLATE NOCASE`：SQLite 的 NOCASE 只折叠
 *      ASCII，把规范化交给应用层才能明确「谁算重名」，也便于将来换 Unicode 规则。
 *   ② **会话令牌只存摘要**。库被读走时，拿到的摘要不能直接用来登录——与 FR-4.6
 *      「哈希存储」同一口径。
 *   ③ **禁用用户不删除**。删除会让审计与历史会话失去归属；`disabled` 是可逆的，
 *      `deleteUser` 仅供测试与明确的清理入口使用。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

const BUSY_TIMEOUT_MS = 5_000;
export const DEFAULT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1_000;

export type AccountRole = "admin" | "member";

export interface AccountUser {
  createdAt: number;
  disabled: boolean;
  displayName: string;
  email?: string;
  lastLoginAt?: number;
  role: AccountRole;
  updatedAt: number;
  userId: string;
  username: string;
}

export interface AccountSession {
  createdAt: number;
  expiresAt: number;
  sessionId: string;
  userId: string;
}

export class AccountsError extends Error {
  readonly kind: "conflict" | "invalid" | "not_found";

  constructor(kind: "conflict" | "invalid" | "not_found", message: string) {
    super(message);
    this.name = "AccountsError";
    this.kind = kind;
  }
}

export interface CreateUserInput {
  displayName?: string;
  email?: string;
  password: string;
  role?: AccountRole;
  username: string;
}

export interface AccountsStore {
  close(): void;
  /** 改口令。**会撤销该用户全部会话**——旧口令的持有者不该继续在线。 */
  setPassword(userId: string, newPassword: string): Promise<boolean>;
  /** 禁用/启用账号。禁用后既有会话立即失效（读路径的 WHERE 已含 `disabled = 0`）。 */
  setDisabled(userId: string, disabled: boolean): boolean;
  /** 改角色（FR-4.2 的角色变更端点）。「不能降级最后一个可用管理员」的判定在服务层。 */
  setRole(userId: string, role: AccountRole): boolean;
  /** 用一对（用户名或邮箱）+ 口令换一个会话令牌。登录失败统一返回 undefined。 */
  createSession(input: {
    password: string;
    ttlMs?: number;
    userAgent?: string;
    clientIp?: string;
    usernameOrEmail: string;
  }): Promise<{ session: AccountSession; token: string; user: AccountUser } | undefined>;
  createUser(input: CreateUserInput): Promise<AccountUser>;
  deleteUser(userId: string): void;
  /**
   * 直接为一个**已确认身份**的用户签发会话，不校验口令。
   *
   * 只有 SSO 那条路径该用它（身份由 IdP 验过）。账号不存在或被禁用时返回 `undefined`：
   * 「停用」是明确的管理动作，任何认证路径都不该绕过。
   */
  issueSession(input: {
    clientIp?: string;
    ttlMs?: number;
    userAgent?: string;
    userId: string;
  }): { session: AccountSession; token: string; user: AccountUser } | undefined;
  getUser(userId: string): AccountUser | undefined;
  findUserByLogin(usernameOrEmail: string): AccountUser | undefined;
  /** 列出某用户未过期且未撤销的会话。 */
  listSessions(userId: string): AccountSession[];
  /** 撤销单个会话；返回是否确实撤销了一个。 */
  revokeSession(sessionId: string): boolean;
  /** 撤销某用户全部会话（改口令、禁用账号时用）。 */
  revokeUserSessions(userId: string): number;
  /** 用令牌换用户；同时推进 `last_seen_at`。令牌无效/过期/已撤销/账号被禁用都返回 undefined。 */
  resolveSession(token: string): { session: AccountSession; user: AccountUser } | undefined;
  /**
   * 仅校验口令，**不产生任何副作用**。
   *
   * 改口令前要验证当前口令，但不能借用 `createSession` 来实现：那会写一条会话行，
   * 还得再撤销一次；一旦撤销失败就留下多余的有效登录态。
   */
  verifyUserPassword(userId: string, password: string): Promise<boolean>;
  /** 团队/项目/成员（FR-4.3）。与用户表共用同一个连接。 */
  teams: TeamRepository;
  countUsers(): number;
  /**
   * 列出全部用户，按创建时间升序。
   *
   * 供管理端点使用。返回的 `AccountUser` **不含口令哈希**——哈希从不进入这个映射，
   * 否则任何一次列表查询都会把它带出去。
   */
  listUsers(): AccountUser[];
}

export function normalizeAccountLogin(value: string): string {
  return value.trim().toLowerCase();
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

interface UserRow {
  created_at: number;
  disabled: number;
  display_name: string;
  email: string | null;
  last_login_at: number | null;
  role: string;
  updated_at: number;
  user_id: string;
  username: string;
}

interface SessionRow {
  created_at: number;
  expires_at: number;
  session_id: string;
  user_id: string;
}

function toUser(row: UserRow): AccountUser {
  return {
    createdAt: row.created_at,
    disabled: row.disabled !== 0,
    displayName: row.display_name,
    ...(row.email ? { email: row.email } : {}),
    ...(row.last_login_at === null ? {} : { lastLoginAt: row.last_login_at }),
    role: row.role === "admin" ? "admin" : "member",
    updatedAt: row.updated_at,
    userId: row.user_id,
    username: row.username,
  };
}

function toSession(row: SessionRow): AccountSession {
  return {
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    sessionId: row.session_id,
    userId: row.user_id,
  };
}

function assertUsableIdentity(username: string, email: string | undefined): void {
  if (username.trim().length === 0) {
    throw new AccountsError("invalid", "Username must not be empty.");
  }
  // 规范化后必须仍非空：全角空格、零宽字符这类输入会让规范化结果塌成空串，
  // 从而与「未设置邮箱」的判据撞车。
  if (normalizeAccountLogin(username).length === 0) {
    throw new AccountsError("invalid", "Username must contain at least one visible character.");
  }
  if (email !== undefined && normalizeAccountLogin(email).length === 0) {
    throw new AccountsError("invalid", "Email must contain at least one visible character.");
  }
}

/**
 * 列是否已存在。
 *
 * `ALTER TABLE ... ADD COLUMN` 不像 `CREATE TABLE IF NOT EXISTS` 那样幂等，重复执行会
 * 报 "duplicate column name"。而我们的迁移策略是**每次打开库都逐版本重放**（用 IF NOT EXISTS
 * 保证幂等），所以 ALTER 类迁移必须自带存在性检查，否则第二次启动就会失败。
 *
 * **迁移只跑一次是怎么保证的**（V6 之前这里没说清，审核者不该靠猜）：
 * 库本身**没有**一张"已应用的迁移"表，`PRAGMA user_version` 只在末尾写入、从不作为判据。
 * 真正的幂等来自每条迁移自身的形状——`CREATE TABLE / CREATE INDEX` 带 `IF NOT EXISTS`，
 * 而 `ALTER TABLE ADD COLUMN` 由本函数探测列是否已在。于是「重放」在效果上等价于
 * 「每个版本至多生效一次」，与是否记录过版本号无关。这也是 `hasColumn` 必须按
 * **表名 + 列名**逐个调用的原因：漏掉一处就会在第二次启动时炸。
 */
function hasColumn(db: DatabaseSyncInstance, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[];
  return rows.some((row) => row.name === column);
}

export function createAccountsStore(options: {
  /** 数据库文件路径；`:memory:` 也可（测试用）。 */
  path: string;
  now?: () => number;
}): AccountsStore {
  const now = options.now ?? Date.now;
  const db: DatabaseSyncInstance = new DatabaseSync(options.path);
  db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  db.exec("PRAGMA foreign_keys = ON");
  if (options.path !== ":memory:") db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA synchronous = NORMAL");
  // 逐版本累积应用（0001 冻结，0002 起新增）：这样任何中间版本建立的库都能升到最新。
  db.exec(ACCOUNTS_SCHEMA_V1);
  db.exec(ACCOUNTS_SCHEMA_V2);
  // 0003 是 ALTER TABLE，重复执行会报 "duplicate column name"；先探测列是否存在。
  if (!hasColumn(db, "projects", "workspace_path")) db.exec(ACCOUNTS_SCHEMA_V3);
  db.exec(ACCOUNTS_SCHEMA_V4);
  // 0005 同样是 ALTER TABLE：重复执行会报 "duplicate column name"。
  if (!hasColumn(db, "team_invites", "email")) db.exec(ACCOUNTS_SCHEMA_V5);
  // 0006 也是 ALTER TABLE。列已存在即说明这一版生效过，跳过——否则第二次启动就报错。
  if (!hasColumn(db, "teams", "archived_at")) db.exec(ACCOUNTS_SCHEMA_V6);
  db.exec(`PRAGMA user_version = ${ACCOUNTS_SCHEMA_VERSION}`);

  const selectUserById = db.prepare("SELECT * FROM users WHERE user_id = ?");
  const selectUserByLogin = db.prepare(
    "SELECT * FROM users WHERE username_normalized = ? OR email_normalized = ?",
  );
  const selectUserForUpdate = db.prepare(
    "SELECT user_id, disabled, password_hash FROM users WHERE username_normalized = ? OR email_normalized = ?",
  );
  const insertUser = db.prepare(`
    INSERT INTO users (
      user_id, username, username_normalized, email, email_normalized,
      password_hash, display_name, role, disabled, created_at, updated_at, password_updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
  `);
  const countUsersStmt = db.prepare("SELECT COUNT(*) AS total FROM users");
  const listUsersStmt = db.prepare("SELECT * FROM users ORDER BY created_at ASC");
  const deleteUserStmt = db.prepare("DELETE FROM users WHERE user_id = ?");
  const touchLastLogin = db.prepare("UPDATE users SET last_login_at = ? WHERE user_id = ?");

  const insertSession = db.prepare(`
    INSERT INTO user_sessions (
      session_id, user_id, token_hash, created_at, expires_at, last_seen_at, user_agent, client_ip
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const selectSessionByToken = db.prepare(`
    SELECT s.session_id, s.user_id, s.created_at, s.expires_at
    FROM user_sessions s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.disabled = 0
  `);
  const listSessionsStmt = db.prepare(`
    SELECT session_id, user_id, created_at, expires_at
    FROM user_sessions
    WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
    ORDER BY created_at DESC
  `);
  const revokeSessionStmt = db.prepare(
    "UPDATE user_sessions SET revoked_at = ? WHERE session_id = ? AND revoked_at IS NULL",
  );
  const revokeUserSessionsStmt = db.prepare(
    "UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL",
  );
  const touchSession = db.prepare("UPDATE user_sessions SET last_seen_at = ? WHERE session_id = ?");
  const setPasswordStmt = db.prepare(
    "UPDATE users SET password_hash = ?, password_updated_at = ?, updated_at = ? WHERE user_id = ?",
  );
  const setDisabledStmt = db.prepare(
    "UPDATE users SET disabled = ?, updated_at = ? WHERE user_id = ?",
  );
  const setRoleStmt = db.prepare("UPDATE users SET role = ?, updated_at = ? WHERE user_id = ?");
  const selectCredentialForUser = db.prepare(
    "SELECT disabled, password_hash FROM users WHERE user_id = ?",
  );

  /**
   * 落一条会话行并返回令牌。
   *
   * 抽出来是因为现在有**两条**签发的路径（口令登录与 SSO）：令牌怎么生成、会话行写哪些列、
   * `last_login_at` 什么时候更新，必须是同一处实现——复制一份的话，将来给令牌换熵源或
   * 给会话加字段时，一定会漏掉其中一条，而漏掉的那条不会有任何测试失败。
   */
  const startSession = (input: {
    clientIp?: string | undefined;
    ttlMs?: number | undefined;
    userAgent?: string | undefined;
    userId: string;
  }): { session: AccountSession; token: string } => {
    const token = randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
    const at = now();
    const expiresAt = at + (input.ttlMs ?? DEFAULT_SESSION_TTL_MS);
    const sessionId = randomUUID();
    insertSession.run(
      sessionId,
      input.userId,
      hashSessionToken(token),
      at,
      expiresAt,
      at,
      input.userAgent ?? null,
      input.clientIp ?? null,
    );
    touchLastLogin.run(at, input.userId);
    return { session: { createdAt: at, expiresAt, sessionId, userId: input.userId }, token };
  };

  const store: AccountsStore = {
    teams: createTeamRepository(db, now),
    async createUser(input) {
      assertUsableIdentity(input.username, input.email);
      const at = now();
      const userId = randomUUID();
      const passwordHash = await hashPassword(input.password);
      try {
        insertUser.run(
          userId,
          input.username.trim(),
          normalizeAccountLogin(input.username),
          input.email?.trim() ?? null,
          input.email ? normalizeAccountLogin(input.email) : null,
          passwordHash,
          input.displayName?.trim() ?? "",
          input.role ?? "member",
          at,
          at,
          at,
        );
      } catch (error) {
        // 唯一索引冲突必须转成「已存在」，而不是把 SQLite 的错误码漏给调用方：
        // 注册路径需要区分「重名」与「服务故障」并对前者给出明确提示。
        if (
          String((error as { message?: string }).message ?? "").includes("UNIQUE constraint failed")
        ) {
          throw new AccountsError("conflict", "Username or email is already taken.");
        }
        throw error;
      }
      const created = store.getUser(userId);
      if (!created) throw new AccountsError("invalid", "User insert did not persist.");
      return created;
    },
    getUser(userId) {
      const row = selectUserById.get(userId) as UserRow | undefined;
      return row ? toUser(row) : undefined;
    },
    findUserByLogin(usernameOrEmail) {
      const normalized = normalizeAccountLogin(usernameOrEmail);
      const row = selectUserByLogin.get(normalized, normalized) as UserRow | undefined;
      return row ? toUser(row) : undefined;
    },
    countUsers() {
      return Number((countUsersStmt.get() as { total: number }).total);
    },
    listUsers() {
      const rows = listUsersStmt.all() as unknown as UserRow[];
      return rows.map(toUser);
    },
    deleteUser(userId) {
      deleteUserStmt.run(userId);
    },
    async createSession(input) {
      const normalized = normalizeAccountLogin(input.usernameOrEmail);
      const row = selectUserForUpdate.get(normalized, normalized) as
        | { user_id: string; disabled: number; password_hash: string }
        | undefined;
      // 账号不存在与口令错误必须走同一条返回路径：调用方无法区分，攻击者也不能用
      // 「响应不同」枚举出哪些账号存在。
      if (!row || row.disabled !== 0) return undefined;

      const verification = await verifyPassword(input.password, row.password_hash);
      if (!verification.ok) return undefined;

      const started = startSession({ ...input, userId: row.user_id });
      const user = store.getUser(row.user_id);
      if (!user) return undefined;
      return { session: started.session, token: started.token, user };
    },
    /**
     * 直接签发会话（SSO 用）。
     *
     * **不校验口令**，因为身份已经由外部 IdP 验过（见 `sso/`）。刻意不在 `createSession`
     * 上加一个"跳过口令"的开关：那种开关迟早会被口令路径误用。这里的门是**别的**判据——
     * 账号必须存在且未被禁用：停用是明确的管理动作，任何认证路径都不该绕过它。
     */
    issueSession(input) {
      const row = selectCredentialForUser.get(input.userId) as
        | { disabled: number; password_hash: string }
        | undefined;
      if (!row || row.disabled !== 0) return undefined;
      const started = startSession(input);
      const user = store.getUser(input.userId);
      if (!user) return undefined;
      return { session: started.session, token: started.token, user };
    },
    resolveSession(token) {
      const at = now();
      const row = selectSessionByToken.get(hashSessionToken(token), at) as SessionRow | undefined;
      if (!row) return undefined;

      const session = toSession(row);
      const user = store.getUser(row.user_id);
      if (!user) return undefined;
      touchSession.run(at, session.sessionId);
      return { session, user };
    },
    listSessions(userId) {
      const rows = listSessionsStmt.all(userId, now()) as unknown as SessionRow[];
      return rows.map(toSession);
    },
    revokeSession(sessionId) {
      return Number(revokeSessionStmt.run(now(), sessionId).changes) > 0;
    },
    revokeUserSessions(userId) {
      return Number(revokeUserSessionsStmt.run(now(), userId).changes);
    },
    async setPassword(userId, newPassword) {
      if (!store.getUser(userId)) return false;
      // 先算哈希再写库：hashPassword 会校验长度并可能抛错，
      // 若先写库再哈希失败，就会留下一个「口令已改但会话没撤销」的中间态。
      const passwordHash = await hashPassword(newPassword);
      const at = now();
      setPasswordStmt.run(passwordHash, at, at, userId);
      // 改口令撤销全部会话是安全要求而不是便利性选择：不撤销的话，
      // 旧口令泄露后攻击者已建立的会话在改口令之后仍然有效，改口令就白做了。
      store.revokeUserSessions(userId);
      return true;
    },
    setDisabled(userId, disabled) {
      return Number(setDisabledStmt.run(disabled ? 1 : 0, now(), userId).changes) > 0;
    },
    setRole(userId, role) {
      return Number(setRoleStmt.run(role, now(), userId).changes) > 0;
    },
    async verifyUserPassword(userId, password) {
      // 专用语句只取校验所需两列：哈希不能进 `UserRow`，否则会随 `AccountUser` 一起外泄。
      const row = selectCredentialForUser.get(userId) as
        | { disabled: number; password_hash: string }
        | undefined;
      if (!row) return false;
      // 禁用账号同样判否：否则「禁用」在改口令这类路径上会被绕过。
      if (row.disabled !== 0) return false;
      return (await verifyPassword(password, row.password_hash)).ok;
    },
    close() {
      db.close();
    },
  };

  return store;
}

/**
 * 建库前确保父目录存在；与 `prepareTasksIndexStorage` 同样的启动期职责。
 *
 * FR-3.10：账号库所在目录按 0700 收紧（口令哈希与会话表都在里面）。用
 * `ensureOwnerOnlyDirectory` 而不是裸 `mkdir`——后者对**已存在**的目录不生效，
 * 而"从旧版本升上来的用户"正是这条路径。
 */
export async function prepareAccountsDatabasePath(path: string): Promise<void> {
  if (path === ":memory:") return;
  await ensureOwnerOnlyDirectory(dirname(path));
}
