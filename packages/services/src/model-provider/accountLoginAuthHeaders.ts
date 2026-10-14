/**
 * 账号层业务接口的登录态鉴权头。
 *
 * 这两个构造函数原先是 `coding-plan-subscription/bigmodelCodingPlanSubscriptionProvider.ts`
 * 的导出，随官方「套餐与订阅」服务一起被删（PRD FR-4.14 / D3）。但账号层仍有两个存活调用点
 * ——`codingPlanProviderAvailability.ts` 的连通性校验与 `accountProviderTeamPlanRequestKey.ts`
 * 的 Team Plan runtime key 投影——它们构造的是**请求头**而不是对官方套餐服务的调用，
 * 属于可按 D6 保留的 provider 身份信息，因此按原语义搬到这里，行为一字未改。
 *
 * 两者实现相同不是巧合：BigModel 与 Z.ai 的登录态业务接口（`/api/biz/*`）都要求
 * Authorization 直接传 accessToken / 业务 JWT，**不能加 Bearer 前缀**——Bearer 只适用于
 * 模型/API Key 类接口。保留两个名字是因为调用点按 family 分流，合并会让那边多一层判断。
 */

export function createBigModelLoginAuthHeaders(token: string): Record<string, string> {
  return {
    Authorization: token,
    "Content-Type": "application/json",
  };
}

export function createZaiLoginAuthHeaders(token: string): Record<string, string> {
  return {
    Authorization: token,
    "Content-Type": "application/json",
  };
}
