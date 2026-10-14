/**
 * 本地账号库的 schema（PRD-Luan-Work.md FR-4.2，P0）。
 *
 * 0001 是初始版本；**发布后不得再改这一份声明**——后续变更一律新增 migration，
 * 与 `session/tasksDatabase/schema-v1.ts` 的约定一致（冻结历史列声明，
 * 否则新版构建会改变已应用迁移的 checksum）。
 *
 * 只放自托管必需的最小集合：用户表 + 会话表。多租户（Team → Project → Member/Role）
 * 属 FR-4.3，ACL 属 FR-4.4，都不在这里预埋半成品表。
 */

export const ACCOUNTS_SCHEMA_VERSION_KEY = "accounts_schema_version";
export const ACCOUNTS_SCHEMA_VERSION = 6;

export const ACCOUNTS_SCHEMA_V1 = `
  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    -- 登录名与邮箱都做大小写不敏感的规范化存储：邮箱大小写不敏感是通行约定，
    -- 用户名也一并规范化，避免出现 Alice / alice 两个账号。
    username TEXT NOT NULL,
    username_normalized TEXT NOT NULL,
    email TEXT,
    email_normalized TEXT,
    -- 口令哈希是自描述的 scrypt 串（见 accounts/passwordHash.ts），这里不解析其结构。
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'member',
    disabled INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    password_updated_at INTEGER NOT NULL,
    last_login_at INTEGER
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_normalized
  ON users (username_normalized);

  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_normalized
  ON users (email_normalized)
  WHERE email_normalized IS NOT NULL;

  CREATE TABLE IF NOT EXISTS user_sessions (
    session_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    -- 只存令牌摘要，与 FR-4.6「哈希存储」同一口径：库被读走也不能直接拿来登录。
    token_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    revoked_at INTEGER,
    user_agent TEXT,
    client_ip TEXT
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_user_sessions_token_hash
  ON user_sessions (token_hash);

  CREATE INDEX IF NOT EXISTS idx_user_sessions_user_active
  ON user_sessions (user_id, expires_at DESC)
  WHERE revoked_at IS NULL;
`;

/**
 * 0002：多租户模型（PRD-Luan-Work.md FR-4.3，P0「Team → Project → Member/Role」）。
 *
 * 单独一份声明而不是改写 0001：0001 已经发布，改动它会让已应用迁移的 checksum 对不上。
 * 与 `session/tasksDatabase/schema-v1.ts` 的约定一致——**冻结历史，只新增**。
 *
 * 角色集合取自 PRD 1157 行（FR-5.2）：`owner / admin / member / viewer`。
 */
export const ACCOUNTS_SCHEMA_V2 = `
  CREATE TABLE IF NOT EXISTS teams (
    team_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    -- 规范化名称用于唯一性判断；大小写与空白差异不应产生两个同名团队。
    name_normalized TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    created_by TEXT NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_name_normalized
  ON teams (name_normalized);

  CREATE TABLE IF NOT EXISTS team_members (
    team_id TEXT NOT NULL REFERENCES teams (team_id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (team_id, user_id)
  );

  CREATE INDEX IF NOT EXISTS idx_team_members_user
  ON team_members (user_id);

  CREATE TABLE IF NOT EXISTS projects (
    project_id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams (team_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    name_normalized TEXT NOT NULL,
    -- 与工作区身份的对应关系；FR-4.4 的 ACL 靠它把「某个工作区」归到「某个项目」。
    workspace_identity TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_team_name
  ON projects (team_id, name_normalized);

  CREATE INDEX IF NOT EXISTS idx_projects_workspace
  ON projects (workspace_identity)
  WHERE workspace_identity IS NOT NULL;
`;

/**
 * 0003：项目补上工作区**路径**（PRD-Luan-Work.md FR-4.4，P0）。
 *
 * 0002 只存了 `workspace_identity`——它能回答「这个工作区属于哪个项目」，
 * 但 `ServerRemoteWorkspaceInfo` 的 `path` 是**必填**字段，客户端要靠它去打开工作区。
 * 缺了路径，`/api/server-info` 就只能报空列表，或者说一个假路径。
 *
 * 路径可为空（有些项目是纯文档性容器），因此不设 NOT NULL。
 */
export const ACCOUNTS_SCHEMA_V3 = `
  ALTER TABLE projects ADD COLUMN workspace_path TEXT;
`;

/**
 * 0004：邀请码（PRD-Luan-Work.md FR-5.2，P0「成员与角色…邀请（邮件链接 + 邀请码）」）。
 *
 * **只存码的哈希**，与账号会话令牌同一口径：库被读走时，拿到的摘要不能直接用来加团队。
 * 明文只在创建时返回一次，由管理员自己转达——这也是没有 SMTP 配置时的诚实做法
 * （邮件发送依赖部署方的邮件服务，PRD 未指定提供方，不适合在这里臆造）。
 */
export const ACCOUNTS_SCHEMA_V4 = `
  CREATE TABLE IF NOT EXISTS team_invites (
    invite_id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams (team_id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    max_uses INTEGER NOT NULL,
    used_count INTEGER NOT NULL DEFAULT 0,
    revoked_at INTEGER,
    label TEXT
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_team_invites_code_hash
  ON team_invites (code_hash);

  CREATE INDEX IF NOT EXISTS idx_team_invites_team_active
  ON team_invites (team_id, expires_at DESC)
  WHERE revoked_at IS NULL;
`;

/**
 * 0005：邀请码的**收件人邮箱**（FR-5.2「邮件链接 + 邀请码」）。
 *
 * 有了它，邀请链接才能定向：兑换时校验「登录账号的邮箱与邀请上的邮箱一致」，
 * 于是链接被转发给第三方也无效。`NULL` = 不绑定（沿用旧行为，任何已认证账号都能兑换）。
 *
 * ALTER 类迁移必须自带存在性检查，理由见 `userRepo.ts` 的 `hasColumn`。
 */
export const ACCOUNTS_SCHEMA_V5 = `
  ALTER TABLE team_invites ADD COLUMN email TEXT;
`;

/**
 * 0006：团队的**归档时间**（FR-5.1「删除与归档」）。
 *
 * FR-5.1 把「删除」与「归档」并列为两件事，所以库也必须能同时表达它们：
 * `archived_at IS NULL` = 在用，有值 = 已归档（值就是归档那一刻）。
 *
 * 归档存**时间戳**而不是布尔量，理由有两条：
 *   ① 布尔量只回答「现在是不是归档了」，而界面与审计要回答「什么时候归档的、
 *      是不是归档了很久」；存时间戳这两件事都能答，布尔量答不了第二个。
 *   ② 「在用」被判据写成 `IS NULL` 而不是 `= 0`，于是**这一列缺失的老库**（v5 建的）
 *      在补列之前的读路径行为与「在用」一致——不迁移也不会把团队误判成已归档。
 *
 * 删除**不在这里**建表/建列：删除直接删行，没有「待删除」这种持久状态。
 * 两段式（先归档再删除）是**状态机**上的约束，由仓库层的判据表达，不靠新字段。
 *
 * ALTER 类迁移必须自带存在性检查，理由见 `userRepo.ts` 的 `hasColumn`。
 */
export const ACCOUNTS_SCHEMA_V6 = `
  ALTER TABLE teams ADD COLUMN archived_at INTEGER;
`;
