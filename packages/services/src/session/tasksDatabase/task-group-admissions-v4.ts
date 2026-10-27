// 冻结 0004 的只增 SQL；后续结构调整必须追加迁移，不能跟随运行期 Repo 修改 checksum。
// 系统分组 id 是 shared 里的稳定契约（CRON_DEFAULT_GROUP_ID / OFF_PEAK_DEFAULT_GROUP_ID），
// 这里写字面量而不 import：迁移文件一旦发布，常量变化不能改写已应用迁移的 checksum。
export const TASK_GROUP_ADMISSIONS_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS task_group_admissions (
  workspace_key TEXT NOT NULL,
  task_id TEXT NOT NULL,
  group_id TEXT,
  system_kind TEXT,
  user_organized INTEGER NOT NULL DEFAULT 0,
  creation_id TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_key, task_id)
);

-- 旧库升级：已经在系统分组里的存量任务先登记为已入组，刷新自愈不会再重复归组。
INSERT OR IGNORE INTO task_group_admissions (
  workspace_key, task_id, group_id, system_kind, user_organized, created_at
)
SELECT
  m.workspace_key,
  m.task_id,
  m.group_id,
  CASE m.group_id
    WHEN 'quin-default-group-cron' THEN 'cron'
    WHEN 'quin-default-group-off-peak' THEN 'off-peak'
  END,
  0,
  CAST(strftime('%s','now') AS INTEGER) * 1000
FROM task_group_members m
WHERE m.group_id IN ('quin-default-group-cron', 'quin-default-group-off-peak');

-- 旧库升级：系统分组已存在、任务却不在组内，按「用户曾手动移出」登记 user_organized=1；
-- 否则升级后首次闲时回填会把它重新拉回系统分组，重新制造本次要修的覆盖问题。
INSERT OR IGNORE INTO task_group_admissions (
  workspace_key, task_id, group_id, system_kind, user_organized, created_at
)
SELECT
  t.workspace_key,
  t.task_id,
  NULL,
  'cron',
  1,
  CAST(strftime('%s','now') AS INTEGER) * 1000
FROM tasks t
WHERE t.cron_automation_id IS NOT NULL
  AND t.deleted = 0
  AND EXISTS (SELECT 1 FROM task_groups g WHERE g.group_id = 'quin-default-group-cron')
  AND NOT EXISTS (
    SELECT 1 FROM task_group_members m
    WHERE m.workspace_key = t.workspace_key
      AND m.task_id = t.task_id
      AND m.group_id = 'quin-default-group-cron'
  );

INSERT OR IGNORE INTO task_group_admissions (
  workspace_key, task_id, group_id, system_kind, user_organized, created_at
)
SELECT
  t.workspace_key,
  t.task_id,
  NULL,
  'off-peak',
  1,
  CAST(strftime('%s','now') AS INTEGER) * 1000
FROM tasks t
WHERE t.off_peak_task_id IS NOT NULL
  AND t.deleted = 0
  AND EXISTS (SELECT 1 FROM task_groups g WHERE g.group_id = 'quin-default-group-off-peak')
  AND NOT EXISTS (
    SELECT 1 FROM task_group_members m
    WHERE m.workspace_key = t.workspace_key
      AND m.task_id = t.task_id
      AND m.group_id = 'quin-default-group-off-peak'
  );
`;
