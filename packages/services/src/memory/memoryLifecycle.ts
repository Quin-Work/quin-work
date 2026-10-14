/**
 * 记忆生命周期判定（PRD-Luan-Work.md FR-18.M3）——实现已下沉到 `@luan/shared`。
 *
 * 为什么放 shared：判定是纯算法，CLI（apps/luan-cli 的 `luan memory sweep`）与 UI（本包的记忆面板）
 * 都要用它，而两边不能互相依赖。这里只做再导出，保证既有 import 路径不变。
 */
export {
  planMemorySweep,
  textSimilarity,
  type MemoryLifecycleEntry,
  type MemoryLifecycleMetadata,
  type MemorySweepDecision,
  type MemorySweepOptions,
  type MemorySweepPlan,
  type MemorySweepReason,
} from "@luan/shared";
