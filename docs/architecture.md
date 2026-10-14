# 架构总览：分层、协议与状态所有权

改一处会牵动哪里，答案通常不是"哪些文件引用了它"，而是**谁拥有这份状态**。
本文只讲这条主线；实现约定见仓库根 [AGENTS.md](../AGENTS.md)，界面规范见 [DESIGN.md](../DESIGN.md)。

## 一、包分层

| 包                         | 负责                                                                                                                                                                               | 不负责                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `packages/desktop`         | Electron `main` / `host` / `renderer`（另有 `preload`、`scheduler`、`guestRuntime`）：窗口与原生操作、进程调度、消息转发（main）；窗口级 Host 与业务装配（host）；界面（renderer） | Main **不承载 task/session 业务状态**；Renderer 不直接调 Repo/Service 实现 |
| `packages/web`             | Web 客户端（React + Vite）：登录、分享预览、PWA                                                                                                                                    | 服务端逻辑；本地 workspace 能力                                            |
| `packages/server`          | HTTP/WS 服务与远程连接：远程 workspace 的部署、握手与通道                                                                                                                          | 独立服务端的进程生命周期管理                                               |
| `packages/quin-server-cli` | 独立 Server 的启动/停止/升级与 `server-core`（鉴权、分享、团队、审计、SSO/SCIM、权益）                                                                                             | 桌面端窗口与 UI                                                            |
| `packages/ui`              | 共享 React 组件、hooks 与 Zustand store；平台差异通过注入处理                                                                                                                      | 不直接调用 `window.quin`（走 `IPlatformService`），不持有服务端事实        |
| `packages/services`        | 业务服务与持久化（会话、账号、存储、Provider 等）                                                                                                                                  | 不依赖 UI；不引用 Runtime 具体实现                                         |
| `packages/rpc`             | IPC 通信抽象（channel、protocol、序列化、代理通道）                                                                                                                                | 业务语义                                                                   |
| `packages/shared`          | 共享协议与类型（含 `quin-protocol`、`quin-protocol-v4` 的 zod schema）                                                                                                             | 不依赖上层实现包                                                           |
| `packages/client`          | Agent 客户端 SDK（MessagePort / WebSocket 传输）                                                                                                                                   | 界面与持久化                                                               |
| `apps/quin-cli`            | Agent CLI、TUI、运行时与工具（自带嵌套工作区的 turbo 配置）                                                                                                                        | 桌面端窗口与打包                                                           |

依赖方向是单向的：跨包导入走公开入口，不深引实现细节，也不允许成环。

## 二、协议边界

- Desktop app 与 Agent 通过 **stdio** 通信，协议定义在
  [packages/shared/src/quin-protocol/index.ts](../packages/shared/src/quin-protocol/index.ts)。
  改协议必须**同时**更新严格类型与运行时校验——只改一侧的结果是"某端某字段总是空"，
  没有任何人会报 bug。
- 三端生成物各有**唯一真相源**：协议模型来自 `packages/shared` 的 zod schema，设计令牌来自
  `packages/ui/src/styles.css`。手改生成物会被 `pnpm native:protocol:check` 一类门禁当场拒绝
  （口径见 [native/README.md](../native/README.md)）。
- 不要为同一件事发明第二套校验：协议层已有的判据（例如帧断档判定）在别处一律复用。

## 三、状态所有权：谁跑在哪里

- **每个窗口一个 window-scoped Local Host**。Renderer 与手机都 attachment 到
  同一个 Host（`packages/desktop/src/host/index.ts` 的入口注释），Host 之下挂
  `local services` 与 `remote connection registry` 两块。
- **本地 workspace 共享该 Host；远程 workspace 由窗口内的连接注册表管理**，
  不另起 Desktop Remote Host（`packages/desktop/src/host/windowRemoteConnectionRegistry.ts`）。
- **Main 只负责窗口、原生操作、进程调度与消息转发**，不承载 task/session 业务状态。
- 已接受的 busy/running 输入由 CLI/runtime 的 `CommandInbox` 串行 admission；
  Renderer 只保留未提交草稿与 pending optimistic overlay，路由由 Host owner/lease 决定。
  owner/lease、跨 Host 路由与 stale run 防护不能仅凭单一路径判断就删除。
- 外部 relay 与 Main 只做鉴权、配对、心跳、转发与 attachment 调度，
  **不保存任务队列、快照等业务状态**。

### 手机远控

手机复用桌面**已有**的 Host attachment 与会话运行时：不为手机另起 Agent、Local Host 或远程会话。
代价是两条链路语义必须分清，改动 stream / snapshot / queue / 重连时要同时验证：

| 链路                    | 场景                | 要求                               |
| ----------------------- | ------------------- | ---------------------------------- |
| `desktop-continuous`    | 桌面端实时链路      | 连续、低延迟，可信任 relay         |
| `web-remote-replayable` | 手机/Web 可恢复链路 | 快照是唯一重置点，断档只降级不静默 |

两者的区分在协议里是 `clientMode` 枚举（`packages/shared/src/quin-protocol-v4/transport.ts`），
不是实现细节——服务端会据此决定哪些能力对普通 Web 客户端不可见。

## 四、workspaceIdentity 与 workspacePath

| 用途                                               | 用哪个              |
| -------------------------------------------------- | ------------------- |
| 身份隔离、去重、绑定、缓存、队列、持久化、请求关联 | `workspaceIdentity` |
| 文件操作、命令 cwd、Git 操作、路径展示             | `workspacePath`     |

- 身份 key 统一为 `workspaceIdentity?.trim() || workspacePath`，不要各写一遍。
- 远程链路要**贯穿传递** `workspaceIdentity` 与 `remoteSessionId`，不得只按路径匹配；
  两台机器上的同名路径是两个 workspace。
- 新接口保留本地路径 fallback；远程 identity 复用既有构造与解析工具，
  不在业务代码里手写格式。

## 五、门禁与策略：长期保持绿色

这些检查不是一次性的大扫除，而是"引入了就再也回不去"的自动约束：

| 命令                      | 守的坏情况                                                                                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm architecture:check` | 分层与依赖：循环依赖、深引实现细节、UI 直连实现、模块越权依赖、契约与文件超长、`disable` 注释堆积、过期例外（策略见 [architecture-policy.yaml](../architecture-policy.yaml)） |
| `pnpm knip:check`         | 有文件没人 import、import 解析不到、脚本声明了不存在的可执行文件                                                                                                              |
| `pnpm brand:check`        | 旧品牌名被带回仓库（`third-party/`、许可文本等按来源保留的除外）                                                                                                              |
| `pnpm official:check`     | 白名单之外的官方服务引用重新出现；白名单条目变陈旧也会失败（那份清单同时是移除进度表）                                                                                        |
| `pnpm sinks:check`        | 新增 HTML 注入点却没写下"内容来自哪里、为什么可以注入"的声明                                                                                                                  |

架构检查会把**存量**违规记在 `.architecture-baseline.json`（当前为空）里，
新增违规一律当场失败。想让它"记住"一条新违规，只能显式重跑 `pnpm architecture:baseline:update`——
那应该是一次被评审的决定，不是让绿灯亮起来的顺手操作。

## 六、文件长度与模块边界

- **单文件 ≤ 400 有效行**（`.oxlintrc.json` 的 `max-lines`，不计空行与注释；
  测试文件与 i18n 语言包豁免）。超了就按内聚性拆模块，不要堆。
- 模块策略另有一条原始行数上限（`architecture-policy.yaml` 的 `maxFileLines`，
  只作用于标了 `managed: true` 的模块，当前是 `storage`）。
- UI 只通过 hooks 访问服务，平台操作走 `IPlatformService`；
  Zustand 状态集中在 `packages/ui/src/store/`，跨端广播的字段要防回环。

其它入口：[CONTEXT.md](../CONTEXT.md)（插件商店领域词汇）、[CONTRIBUTING.md](../CONTRIBUTING.md)（环境与命令）、
[testing.md](testing.md)（改动该配哪种测试）。
