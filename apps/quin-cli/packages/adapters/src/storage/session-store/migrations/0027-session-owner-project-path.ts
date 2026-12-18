// 受管 worktree 会话回指源仓库的路径（docs/git/worktree.md §6.6.3）。
//
// 子会话的 cwd 是 worktree，但权限、项目记忆与会话归属必须映射回源仓库；该列记录
// 映射后的路径，普通会话为 NULL（按 workspace 路径派生）。删除快照表同步保留该值，
// 否则删除期间无法判断「这条会话属于哪个项目」。
//
// 迁移号说明：Quin 的 0026 是 session-permanent-deletion，这里顺延到 0027。
const ADD_SESSION_OWNER_PATH = "alter table session add column owner_project_path text;";
const ADD_PURGE_OWNER_PATH = "alter table session_purge add column owner_project_path text;";

export const SESSION_OWNER_PROJECT_PATH_MIGRATION_SQL = `
  ${ADD_SESSION_OWNER_PATH}
  ${ADD_PURGE_OWNER_PATH}
`;

/**
 * 条件执行：旧开发库可能已被手动补过列，只有缺失的一侧才 ALTER。
 * checksum 仍取冻结 SQL，账本稳定。
 */
export function applySessionOwnerProjectPath(db: {
  exec(sql: string): unknown;
  prepare(sql: string): { all(): unknown[] };
}): void {
  const hasColumn = (table: string) =>
    (db.prepare(`pragma table_info(${table})`).all() as Array<{ name?: unknown }>).some(
      (column) => column.name === "owner_project_path",
    );
  if (!hasColumn("session")) db.exec(ADD_SESSION_OWNER_PATH);
  if (!hasColumn("session_purge")) db.exec(ADD_PURGE_OWNER_PATH);
}
