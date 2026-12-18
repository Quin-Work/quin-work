# managed-worktree-tasks

受管 worktree 的任务侧编排与设备级管理（docs/git/worktree.md §3.3–§3.6、§3.10–§3.13、§6.1、§8）。
由 worktree 所在设备的 Host 运行：本地项目是本机 Window Host，远程项目是该设备的 Source Server Core，同一实现。

- **两个服务同一工厂**：`createManagedWorktreeServices` 一起创建，共享创建记录、删除记录与删除租约。
  `IManagedWorktreeService`（通道 `managed-worktrees`）管创建编排；`IManagedWorktreeInventoryService`
  （通道 `managed-worktree-inventory`）管设备级列表、占用空间与异步删除。
- **创建**：bucket 预留 → `git worktree add --detach` → 建会话（cwd 指向 worktree）→ settle。
  创建记录只在内存，是创建阶段的唯一数据源；renderer 只订阅，不推算。
- **失败回滚**：删除本次 bucket + `git worktree prune`；放弃前必须先向 CLI 确认上一次会话命令是否已执行
  （`commands/query`），无法确认时不做破坏性清理。
- **删除**：受管判定 → 删除租约（`createWorktreeRemovalGate`）→ 等待闸门内会话操作 settle →
  任务 / 终端 / dirty 检查 → 请求本 Host **全部存活 CLI 进程**卸载 cwd 内的驻留会话 →
  租约放宽为「只拦 cwd 内操作与刚卸载的会话」→ 写入「删除中」→ 后台按源仓库排队执行
  `git worktree remove`（源仓库不存在或删除未完成时直接删受管目录），失败写入删除记录。
- **router**（`router.ts`）：本机 Window Host 在 base attachment 上用它代替本机服务（§6.1）。
  按 `workspaceIdentity` 转发到 worktree 所在设备，按 `creationId` 的操作转发到记录所属设备，
  合并各设备的创建记录与结束事件；设备离线冻结记录、转发返回 `source-offline`。
  router 不保存第二份事实，在线设备列表由装配方提供，连接变化时调 `syncSources`。
- **事实来源**：worktree 是否存在以受管根目录扫描 + `git worktree list --porcelain` + 受管目录布局为准；
  任务归属来自 tasks-index 的 `worktree_root`（`listTasksByWorktree`）。本模块不缓存任何副本。

文件划分：`contract.ts`（并再导出 `inventory-contract.ts`，两者各自一个 RPC 通道）、`service.ts` 创建流程、
`inventory.ts` 设备级列表与删除记录、`removal.ts` 删除检查、`removal-gate.ts` 删除租约、
`router.ts` 按设备转发与合并、`ports.ts` 注入端口。

端口（`ports.ts`）：repository、git、runtime（终端 / 会话卸载 / 占用空间）、agent（命令派发 / 结果查询 / 能力探测）、
`reportActivity`（进行中的 worktree 操作，清单变化才上报）、`afterChange`（项目变更广播）。
