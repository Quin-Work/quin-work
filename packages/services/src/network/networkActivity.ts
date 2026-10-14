import { ServiceChannels, type NetworkActivityEntry } from "@quin/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * Host 出网记录的**读取面**（PRD-Quin-Work.md FR-3.9 隐私仪表盘的第二层）。
 *
 * 数据本身在 `@quin/shared` 的环形缓冲里（那一层只记 host、不落盘），
 * 这里只负责把它**送到渲染层**——所以是一个只读服务面：`snapshot` + `clear`，没有第三个动词。
 *
 * 两个刻意的决定：
 * 1. **不做分页/过滤**：容量只有 200 条、字段只有五项，加参数只会让人以为这里有更多东西；
 * 2. `clear` 允许调用：用户看完"刚才是谁在出网"之后清空是合理诉求，而且它只清进程内缓冲，
 *    不影响任何持久化状态（没有持久化状态）。
 */
export interface INetworkActivityService {
  /** 最近的出网记录，**最新在前**（进程内环形缓冲，不落盘）。 */
  snapshot(): Promise<readonly NetworkActivityEntry[]>;
  /** 清空当前缓冲。 */
  clear(): Promise<void>;
}

export const INetworkActivityService = createServiceDescriptor<INetworkActivityService>(
  ServiceChannels.NetworkActivity,
);
