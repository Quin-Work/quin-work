// 上游 a4b44451 packages/shared/src/web-remote-relay/index.ts
// 新源码原来散落在 legacy 根目录，CI 无法确认归属；公开入口统一收口到受管模块。
export * from "./contract.js";
export * from "./domain/retry.js";
export * from "./domain/heartbeatTiming.js";
export { WebRemoteControlV2Heartbeat } from "./adapters/heartbeat.js";
// TODO(手机远控后续批次)：上游 index.ts 还导出 domain/notification.js（collectMobilePushEvents /
// MobilePushObservation）与 domain/webRemoteControlActions.js（任务置顶/归档、新建项目动作载荷）。
// 本批只迁入 V2 transport 链路所需的 wire schema、退避与心跳，这两块随 Host 侧动作通路一起补，
// 避免现在只有类型没有消费方。上游的 mobileLog.ts 在 Quin 已有同源实现（shared/src/mobileLog.ts），
// 不再重复迁入。
