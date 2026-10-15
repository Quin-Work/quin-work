/**
 * 金额的微单位（1 美元 = 1_000_000）。
 *
 * 钱不该有浮点误差，所以跨层传递金额时统一用微单位整数，换算只在边界做一次。
 * 这个口径由**自托管服务端的权益端点**（`packages/quin-server-cli` 的
 * `/api/entitlement` 与预算折算）与客户端共用，因此放在 services 里而不是服务端本地：
 * 两边各写一遍数字，漂移一次就是"额度差一百万倍"。
 */
export const ENTITLEMENT_MICRO_UNITS_PER_USD = 1_000_000;
