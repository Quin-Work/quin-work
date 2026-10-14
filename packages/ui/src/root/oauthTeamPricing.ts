import type { IServiceAccessor } from "@luan/services";
import type { EnterpriseCodingPlanPricingProduct, ProviderFamilyDomain } from "@luan/shared";
import { unavailableCodingPlanProductList } from "@/lib/codingPlanPurchaseUnavailable.js";

type EnterprisePricingProductsResult =
  | { status: "success"; productList: EnterpriseCodingPlanPricingProduct[] }
  | { status: "unavailable"; productList: EnterpriseCodingPlanPricingProduct[] }
  | { status: "error" };

/**
 * 团队（企业）套餐定价的读取面。
 *
 * 原实现经 `services.codingPlanSubscriptionService.getEnterprisePricing({ authenticated, family })`
 * 读官方定价（失败与"明确空列表"分开，不能据此自动改掉已有连接）。
 * 该服务已随官方商业集成删除（PRD FR-4.14 / D3）：
 * **自托管实例不提供商品目录/收款，接口位保留**——函数签名与结果联合类型都不动，
 * 只把官方调用换成不可用结果：空商品列表 + `status: "unavailable"`（不是 `error`：
 * 重试也不会变；也不是 `undefined`：调用方要能一眼看出"这个部署没有定价面"）。
 *
 * 调用点原本就只认 `status === "success"` 才遍历商品，因此自动落到"没有团队套餐可切换"的空态。
 */
export async function getEnterprisePricingProducts(
  services: IServiceAccessor,
  domain: ProviderFamilyDomain,
): Promise<EnterprisePricingProductsResult> {
  // 入参是保留的接口位：接上自托管计费接口后，仍要按 domain 取对应 family 的定价。
  void services;
  void domain;
  return unavailableCodingPlanProductList<EnterpriseCodingPlanPricingProduct>();
}

export async function getEnterprisePricingProductsOrEmpty(
  services: IServiceAccessor,
  domain: ProviderFamilyDomain,
): Promise<EnterpriseCodingPlanPricingProduct[]> {
  const pricing = await getEnterprisePricingProducts(services, domain);
  return pricing.status === "success" ? pricing.productList : [];
}
