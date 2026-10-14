import { getNetworkActivityLog } from "@quin/shared";
import type { INetworkActivityService } from "./networkActivity.js";

/**
 * Host 出网记录的 Host 侧实现（FR-3.9）。
 *
 * 实现薄到几乎没有逻辑——这是刻意的：**记录发生在出网点**（`nodeApiNetwork` 的 fetch，与拦截同源），
 * 这里只把那份进程内缓冲读出去。如果在这里再攒一份副本，就会出现"拦截记的是 A、页面看的是 B"。
 */
export function createNetworkActivityService(): INetworkActivityService {
  return {
    async snapshot() {
      return getNetworkActivityLog().snapshot();
    },
    async clear() {
      getNetworkActivityLog().clear();
    },
  };
}
