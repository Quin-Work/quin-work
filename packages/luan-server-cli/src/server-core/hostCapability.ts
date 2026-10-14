// 实现已收敛到 `@luan/services`（FR-12 第二刀）；这里只做转发。
// 此前两份实现靠人工同步语义，共享包消除了那个理由。
export {
  DEFAULT_HOST_CAPABILITY_TTL_MS,
  createHostCapabilityStore,
} from "@luan/services";
export type { HostCapabilityStore, HostCapabilityStoreOptions } from "@luan/services";
