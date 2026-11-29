# managed-worktree-tasks

受管 worktree 的任务侧编排（docs/git/worktree.md §3.3–§3.6、§3.11、§8）。Host 唯一执行者：

- **创建**：bucket 预留 → `git worktree add --detach` → 建会话（cwd 指向 worktree）→ settle。
  创建记录只在内存，是创建阶段的唯一数据源；renderer 只订阅，不推算。
- **失败回滚**：删除本次 bucket + `git worktree prune`；放弃前必须先向 CLI 确认上一次会话命令是否已执行
  （`commands/query`），无法确认时不做破坏性清理。
- **删除**：受管判定 → 删除租约（`createWorktreeRemovalGate`）→ 等待闸门内会话操作 settle →
  任务 / 终端 / dirty 检查 → 卸载驻留会话 → `git worktree remove` → 删空 bucket → 释放租约。
- **事实来源**：git 事实来自 `git worktree list --porcelain` + 受管目录布局；任务归属来自
  tasks-index 的 `worktree_root`（`listTasksByWorktree`）。本模块不缓存任何副本。

端口（`ports.ts`）：repository、git、runtime（终端 / 会话卸载）、agent（命令派发 / 结果查询 / 能力探测）、
`reportCreatingCount`（退出阻止）、`afterChange`（项目变更广播）。
