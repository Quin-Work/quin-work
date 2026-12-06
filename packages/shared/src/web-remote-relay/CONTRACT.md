# web-remote-relay

定义 relay V2 消息、HTTP 结构与连接生命周期规则。

contract.ts 是 wire schema 与错误分类；domain 只计算退避和心跳间隔，adapters 拥有定时器。每个 transport 独占 retry/heartbeat，stop 清理两个定时器。不得记录 JWT/token，不持有 task/workspace 状态。

上游 a4b44451 的本模块另含 `mobileLog.ts`（手机日志通道报文）与 `domain/notification.ts`（移动推送事件分类）、
`domain/webRemoteControlActions.ts`（任务置顶/归档与新建项目动作载荷）。Quin 本批只迁入 V2 transport 链路所需的
部分：手机日志在 Quin 已有同源实现（`packages/shared/src/mobileLog.ts`），推送与手机动作通路等 Host 侧消费方接入时再补。

## 与 legacy 的边界

本子包**不**由 `packages/shared/src/index.ts` 重新导出：legacy 的 `web-remote-control-heartbeat.ts`
已经导出了同名的 `getWebRemoteControlHeartbeatDelayMs` / `getWebRemoteControlHeartbeatJitterMs`，
两条链路各自保留自己的常量口径（legacy 10s/30s，V2 5s/15s），合并导出会让「哪个间隔生效」变成
导入顺序的函数。消费方必须显式从 `@quin/shared/web-remote-relay` 取 V2 类型与实现。

## 移动通知

`mobilePushEventSchema` / `mobilePushRunSchema` 只描述 HTTP 通知载荷，不进入 Relay WebSocket 消息。
