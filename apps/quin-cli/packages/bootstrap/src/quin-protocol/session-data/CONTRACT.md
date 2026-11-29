# cli-session-data

会话数据执行面（`v4/storage/sessionData/*`），当前承载归档会话的永久删除。

- `permanent-deletion.ts`：`previewSessionDeletion` / `executeSessionDeletion` 及可注入宿主的 `*With` 变体。
- `contract.ts`：`SessionDeletionHost` 窄接口（store 三个方法 + 文件端口 + busy/loaded/release/forget）。

不变量：

- **预览只读**：合并数据库快照与磁盘清单后返回三段明细（将删除 / 将保留 / 不可删除），`revision` 再叠加文件列表与 `blockedReason` 的哈希，文件变化也必须重新预检。
- **执行幂等**：`operationId` 是幂等键；已完成直接返回 `deleted`；被 blocked 或 revision 不符时不写任何东西；中途失败返回 `incomplete` 并保留 `deleting` 凭据供重试。
- **删除顺序**：落凭据 → 卸载运行时 → 清磁盘（按 `retainedArtifactIds` 保留被引用附件）→ 删数据库行 → 从 sessions-index 投影移除。凭据独立于 session 行，重启与旧 create/upsert 都不能复活同一 ID（由 `0026` 迁移的触发器守住）。
- 依赖缺失时 fail-closed 抛 `session-data.unavailable`，绝不降级成"只删一部分"。
