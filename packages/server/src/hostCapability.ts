// 实现已收敛到 `@luan/services`（FR-12 第二刀）；这里只做转发，
// 让既有调用点继续从 `./hostCapability.js` 引入而不必全仓改路径。
export { DEFAULT_HOST_CAPABILITY_TTL_MS, createHostCapabilityStore } from "@luan/services";
export type { HostCapabilityStore, HostCapabilityStoreOptions } from "@luan/services";
