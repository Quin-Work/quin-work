// 会话软删除标记。
//
// 归档（time_archived）与删除是两个不同的事实：归档是「用户先放一边」，会话仍然存在、
// 可以恢复、可以续发；删除是「用户要求抹掉」，之后的归属校验与远端恢复都必须当它不存在。
// 上游会话模型一直有 time_deleted，Quin 之前只有归档，导致按上游语义写的归属校验
// 只能拿 archived 硬凑，会把归档会话误判成已删。
const COLUMN = "time_deleted";

/** 冻结 SQL：只用于 checksum，实际执行走 apply（SQLite 不支持 ALTER COLUMN IF NOT EXISTS）。 */
export const SESSION_SOFT_DELETE_MIGRATION_SQL = `
  alter table session add column ${COLUMN} integer;
  create index if not exists session_time_deleted_idx on session(${COLUMN});
`;

/** 条件执行：列已存在时跳过 ALTER，只补索引（索引本身幂等）。 */
export function applySessionSoftDelete(db: {
  exec(sql: string): unknown;
  prepare(sql: string): { all(): unknown[] };
}): void {
  const columns = new Set(
    (db.prepare("pragma table_info(session)").all() as Array<{ name?: string }>).map(
      (row) => row.name,
    ),
  );
  if (!columns.has(COLUMN)) db.exec(`alter table session add column ${COLUMN} integer`);
  db.exec(`create index if not exists session_time_deleted_idx on session(${COLUMN})`);
}
