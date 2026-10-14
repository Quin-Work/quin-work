// 能力路由在端口层的统一构造
// ============================================================
// 图像 / 视频 / 语音合成 / 语音转写四个端口都要"按能力挑 provider"，此前各自抄了一份
// `createCapabilityRouting` 的调用（含 `cheapest` 的价格查询、provider 视图投影与策略读取）。
// 四份重复的代价不是行数，而是**漂移**：`fastest` 落地时只改一处，另外三处就会静默地
// 继续按 `local-first` 选——表现是"设置里选了最快，图像快了、视频没快"，而且不报错。
//
// 所以收敛成一个函数，端口只需要交出 registry 视图、策略与自己的延迟账本。

import {
  createCapabilityPriceLookup,
  createCapabilityRouting,
  ProviderConfigMap,
  type CapabilityLatencyLedger,
  type CapabilityRouting,
  type CapabilityRoutingStrategy,
  type Provider,
} from "@luan/provider";

export function routingForPort(input: {
  /**
   * 能力级实测延迟账本（FR-10.7 的 `fastest`）。缺省时该策略退化为 `local-first` 的顺序
   * ——"没有观测"就是没有观测，不猜。
   */
  latency?: CapabilityLatencyLedger | undefined;
  providers: readonly Provider[];
  strategy: CapabilityRoutingStrategy;
}): CapabilityRouting {
  return createCapabilityRouting({
    // `cheapest` 需要"这家在这个能力上多贵"：价格挂在模型上，只有端口层看得全。
    cheapestPriceOf: createCapabilityPriceLookup(input.providers),
    // `fastest` 需要"这家在这个能力上实测多快"：账本在端口层被写入（每次成功尝试记一条）。
    fastestLatencyOf: input.latency?.lookup,
    providers: new ProviderConfigMap(
      input.providers.map((provider) => ({
        config: provider.config,
        providerId: provider.providerId,
      })),
    ),
    strategy: input.strategy,
  });
}
