import type { CapabilityRouting } from "./capability-routing.js";
import type { ProviderCapability } from "./config/provider-data-schema.js";
import type { ProviderId } from "./config/ids.js";

/**
 * 能力降级链的执行者（PRD-Quin-Work.md FR-10.8）。
 *
 * 链本身（`createCapabilityRouting`）早就会给出**有序降级序**，但在此之前没有人按它重试：
 * 端口取到链首就调用一次，失败即失败。这里补上"失败后按配置顺序换下一个"这一半。
 *
 * 四条判断：
 *
 * 1. **点名不走降级**：用户/模型显式指定了 provider，就是指定了那一个——
 *    失败了要如实报错，而不是悄悄换一个（那是"设置里显示 A、实际跑了 B"的经典形态）。
 * 2. **只对"可换 provider 的失败"降级**：`attempt` 自己决定哪些失败算"这个 provider 不行"
 *    （网络、鉴权、端点缺失），哪些是"这次请求本身不合法"（提示词为空、尺寸越界）——
 *    后者换谁来都一样，重试只会把同一个错误说 N 遍。所以判定权在 `attempt`，不在这里猜。
 * 3. **降级要有记录**：成功的 provider 若不是链首，结果里带 `downgraded: true` 与试过的
 *    顺序，界面/工具输出才能"标注降级"。
 * 4. **全失败要把试过谁说出来**：只回最后一条错误会让人以为只试了一个。
 */

export interface CapabilityFallbackSuccess<T> {
  readonly ok: true;
  readonly value: T;
  readonly providerId: ProviderId;
  /** 实际使用的不是链首时 true。 */
  readonly downgraded: boolean;
  /** 实际调用过的 provider 顺序（含成功那个）。 */
  readonly attempted: readonly ProviderId[];
}

export interface CapabilityFallbackFailure {
  readonly ok: false;
  /** 面向用户/模型的失败说明；多次尝试时逐条列出。 */
  readonly message: string;
  readonly attempted: readonly ProviderId[];
}

export type CapabilityFallbackResult<T> = CapabilityFallbackSuccess<T> | CapabilityFallbackFailure;

/** `attempt` 的失败形状：`retryable` = "换一个 provider 也许能成"。 */
export type CapabilityAttemptResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly message: string; readonly ok: false; readonly retryable: boolean };

export async function runWithCapabilityFallback<T>(input: {
  routing: CapabilityRouting;
  capability: ProviderCapability;
  /** 点名时只试这一个，失败不换（见上文判断 1）。 */
  requestedProviderId?: ProviderId | undefined;
  attempt: (providerId: ProviderId) => Promise<CapabilityAttemptResult<T>>;
}): Promise<CapabilityFallbackResult<T>> {
  if (input.requestedProviderId !== undefined) {
    const result = await input.attempt(input.requestedProviderId);
    return result.ok
      ? {
          attempted: [input.requestedProviderId],
          downgraded: false,
          ok: true,
          providerId: input.requestedProviderId,
          value: result.value,
        }
      : { attempted: [input.requestedProviderId], message: result.message, ok: false };
  }

  const chain = input.routing.chain(input.capability);
  if (chain.length === 0) {
    const availability = input.routing.availability(input.capability);
    return {
      attempted: [],
      message: availability.available ? "没有可用的 provider。" : availability.reason,
      ok: false,
    };
  }

  const attempted: ProviderId[] = [];
  const failures: string[] = [];
  for (const [index, providerId] of chain.entries()) {
    attempted.push(providerId);
    const result = await input.attempt(providerId);
    if (result.ok) {
      return {
        attempted,
        // 链首就是"默认"，排在它后面的都算降级；本地优先的排序已经体现在链里。
        downgraded: index > 0,
        ok: true,
        providerId,
        value: result.value,
      };
    }
    failures.push(`「${providerId}」：${result.message}`);
    // 不可换 provider 的失败（请求本身不合法）立即停：换谁来都是同一个错。
    if (!result.retryable) return { attempted, message: result.message, ok: false };
  }

  // 只试过一个时原样返回它的那句话：加一层"所有 provider 都失败了"的包装在单 provider
  // 场景下只是噪音，而且会让既有的错误文案（代理/域名提示）被稀释。
  // 不带能力 id：那是内部词汇，调用方才知道该说「图像生成」还是「语音转写」。
  return {
    attempted,
    message:
      failures.length === 1
        ? failures[0]!.replace(/^「[^」]*」：/u, "")
        : `所有可用的 provider 都失败了：\n${failures.join("\n")}`,
    ok: false,
  };
}
