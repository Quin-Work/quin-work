// context-composition（CLI core 部分）公开入口。规格：apps/quin-cli/docs/design/v2/model/context-composition.md。
//
// Quin 差异：请求前公告收在 runtime/methods/context-refresh.ts，由真实请求与预演共用；
// 环境 / 模型 / 指令 / Git / 日期 / 技能名单由 ContextBuilder 烘进 context 前缀，不做逐请求公告。
// 预演覆盖范围与仍然 fail-closed 的部分见 query.ts 顶部。
export {
  classifyContextComposition,
  projectContextCompositionToUsageSources,
  toContextCompositionCategories,
  CONTEXT_USAGE_SOURCE_ORDER,
  type ContextCompositionBreakdown,
  type ContextCompositionBreakdownCategory,
  type ContextCompositionBreakdownItem,
  type ContextCompositionClassifierInput,
  type ContextCompositionNamedSize,
} from "./classifier.js";
export { collectContextCompositionItems } from "./items.js";
export {
  markContextCompositionChanged,
  recordRequestContextComposition,
  recordRequestContextCompositionUsage,
  subscribeContextCompositionChanged,
  supersedeContextComposition,
  type ContextCompositionChangeListener,
  type ContextCompositionChangeReason,
  type ContextCompositionMeasurement,
} from "./state.js";
export {
  buildContextCompositionMeasurement,
  getContextComposition,
  type ContextCompositionQuery,
} from "./query.js";
