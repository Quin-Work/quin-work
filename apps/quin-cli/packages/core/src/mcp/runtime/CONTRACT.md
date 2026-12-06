# mcp-runtime

一个会话对 MCP 配置、连接与工具目录的**唯一**所有者。上游 `core/src/mcp/runtime/session.ts`（v4.0.0，263 行）逐字迁入，仅做品牌映射。

意图：配置与 reconcile 只能有一个所有者。工具目录、可用性判定、执行准入、报错文本与撤销原因都从同一个视图派生，不再各判一次。

## 不变量

- `classifyServer` 是**唯一**的可用性判定，七态：`not_configured` / `disabled` / `absent` / `pending` / `needs_auth` / `failed` / `connected`。目录读取、状态事实、执行准入、原因文本都只读它；任何地方不得自己重判。
- 判定顺序固定：用户关闭（全局或单 server）优先；`servers` 里没有该名字是 `not_configured`；没有连接记录是 `absent`；`authorization` 或 `oauth_authorization_failed` 是 `needs_auth`；`connecting` 是 `pending`；`connected` 是 `connected`；其余是 `failed`。
- 视图按需投影，**不保存第二份连接目录**：`read()` 每次都读 `port.getToolSnapshot()`。连接中与「保留目录的不可用记录」（授权未完成就结束、builtin 来源超过重启上限后的意外断连）仍列出最后有效目录，避免工具离开视图产生撤销、下一次执行失去重连入口。
- 缓存只补**仍在连接**且还没有列表的 server，命中项标 `catalogOnly: true`；租约释放或就绪的空列表不能复活旧工具。
- 配置源订阅只在 owner（非借用）会话里成立：内容未变不通知，变了先 `invalidate` 变动项再 `reconcile`。
- `borrowed` 会话不订阅配置源、不 prepare 工具目录、不关闭源；reconcile 只投影已有连接，不提交配置给端口（子代理借用父连接时不得反向接管父连接）。
- reconcile 有代际：只有最后一次 reconcile 的完成通知才发布目录与记录 `mcp.startup.completed`；启动失败只记 warn 并返回空快照，不抛给调用方。
- `resolve()` 是执行期晚绑定：先按当前分类做准入（关闭 / 未配置直接拒绝），再等 `waitForServer`（端口未实现则跳过），然后用**同步快照**复查「已连接 + 配置未变 + 仍提供该工具」。`checkTarget()` 在权限或 hook 等待之后复查同一组条件；`authorizationReason()` 只在 server 仍处于 `needs_auth` 时返回固定文本。
- `close()` 幂等：置关闭位、退订全部订阅、关闭配置源；之后 `read()`/`resolve()` 一律按不可用处理。

## 与上游的差异

- 品牌：`@zcode/*` → `@quin/*`、`ZCode MCP settings` → `Quin MCP settings`。
- `port.waitForServer` 在 Quin 仍是**未实现的可选方法**（随 3.4 的 WaitForMcpServers + ToolSearch 接入），因此执行准入里这一步目前恒为 `undefined`。
- 遥测：无。
