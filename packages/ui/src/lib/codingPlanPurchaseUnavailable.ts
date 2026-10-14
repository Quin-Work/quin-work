/**
 * 官方「套餐与订阅」调用面的不可用结果（PRD FR-4.14 / D3）。
 *
 * **自托管实例不提供商品目录/收款，接口位保留。**
 *
 * 商品清单、企业定价、Start Plan 预览、购买/签名/支付/订单这些界面**组件与入口一律保留**
 * （R-UI-2 只增不减），只是数据源不能再是官方服务（`codingPlanSubscriptionService` 已删除）。
 * 这些 hook 因此统一返回这里的类型化结果：不抛错、不返回 `undefined`，
 * 也不塞一个空对象让调用方猜。
 *
 * 为什么不复用 `error`——三件事必须能分开：
 * - `loading` 是"还没问到"；
 * - `unavailable` 是"这个部署根本没有这个面"（重试也不会变）；
 * - `error` 是"有这个面，但这次读失败了"（值得重试）。
 *
 * 合并任意两项都会让界面说谎：把 unavailable 混进 loading 会永远转圈，混进 error 会给出一个
 * 永远失败的重试按钮，返回 `undefined` 会退化成加载态。所以它是**常量**而不是运行时探测
 * ——判据是"官方服务已随 D3 删除"这一条恒定事实；将来接上自托管计费接口时改这里，
 * 各界面随状态自然恢复，不需要逐处回改。
 */

/** 调用面不可用：数据源随官方服务删除（D3）。 */
export const CODING_PLAN_SURFACE_UNAVAILABLE = "unavailable" as const;

/** 这些 hook 的状态口径：loading 待查、unavailable 无此面、error 读失败、ready 有数据。 */
export type CodingPlanSurfaceStatus = "loading" | "unavailable" | "error" | "ready";

export interface CodingPlanSurfaceUnavailableState {
  readonly status: typeof CODING_PLAN_SURFACE_UNAVAILABLE;
  readonly loading: false;
  readonly error: null;
}

/** 无数据面的统一状态：显式 `unavailable`，且既不是 loading 也不是 error。 */
export function codingPlanSurfaceUnavailable(): CodingPlanSurfaceUnavailableState {
  return { status: CODING_PLAN_SURFACE_UNAVAILABLE, loading: false, error: null };
}

/** 空商品目录 + `unavailable`：商品清单/企业定价的接口位结果。 */
export function unavailableCodingPlanProductList<TProduct>(): {
  readonly status: typeof CODING_PLAN_SURFACE_UNAVAILABLE;
  readonly productList: TProduct[];
} {
  return { status: CODING_PLAN_SURFACE_UNAVAILABLE, productList: [] };
}
