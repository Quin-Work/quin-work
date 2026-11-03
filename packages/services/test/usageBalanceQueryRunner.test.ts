import { describe, expect, it, vi } from "vitest";
import {
  createUsageBalanceRunner,
  defaultFetchJson,
} from "../src/usage-stats/providers/queryRunner.js";
import type { UsageBalanceAdapter, UsageBalanceSnapshot } from "../src/usage-stats/providers/types.js";

/** 构造默认快照，便于测试断言金额与 stale 标记。 */
function snapshot(providerId: string, amount = 1): UsageBalanceSnapshot {
  return {
    providerId,
    adapterId: "t",
    kind: "balance",
    balance: { amount, currency: "CNY" },
    fetchedAt: 0,
  };
}

/** 构造一个最小适配器；query 由调用方注入以便断言调用次数。 */
function makeAdapter(
  credential: UsageBalanceAdapter["credential"],
  query: UsageBalanceAdapter["query"],
): UsageBalanceAdapter {
  return { id: "t", label: "T", credential, matches: () => true, query };
}

/** 构造适配器「不抛错」的失败快照（Tasks 8-10 的契约）。 */
function failureSnapshot(
  providerId: string,
  reason: NonNullable<UsageBalanceSnapshot["unavailableReason"]> = "network",
): UsageBalanceSnapshot {
  return { providerId, adapterId: "t", kind: "balance", fetchedAt: 0, unavailableReason: reason };
}

/** 构造一个永远成功的 vi.fn 查询函数。 */
function successQuery(amount = 1) {
  return vi.fn(async ({ providerId }: { providerId: string }) => snapshot(providerId, amount));
}

describe("createUsageBalanceRunner", () => {
  it("TTL 内命中缓存", async () => {
    let t = 0;
    const query = successQuery();
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t = 1_000;
    const second = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(1);
    expect(second.balance?.amount).toBe(1);
  });

  it("凭据变化立即重查", async () => {
    let t = 0;
    const query = successQuery();
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t = 1_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("account-oauth 使用 10 分钟 TTL，其余 15 分钟", async () => {
    let t = 0;
    const query = successQuery();
    const adapter = makeAdapter("account-oauth", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t = 9 * 60 * 1000;
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(1);
    t = 10 * 60 * 1000;
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("失败后退避期内不再请求，返回上次快照并标 stale", async () => {
    let t = 0;
    const query = successQuery(5);
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });

    // 越过 15 分钟 TTL 后再查，触发一次失败；抛错路径回退到上次成功快照并标 stale。
    t = 15 * 60 * 1000;
    query.mockRejectedValueOnce(new Error("boom"));
    const failed = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(2);
    expect(failed.unavailableReason).toBeUndefined();
    expect(failed.stale).toBe(true);
    expect(failed.balance?.amount).toBe(5);

    // 30 秒退避期内：不再请求，回退到上次成功快照并标记 stale。
    t += 1_000;
    const stale = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(2);
    expect(stale.stale).toBe(true);
    expect(stale.balance?.amount).toBe(5);
  });

  it("退避期过后重试", async () => {
    let t = 0;
    const query = successQuery(5);
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });

    t = 15 * 60 * 1000;
    query.mockRejectedValueOnce(new Error("boom"));
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(2);

    // 超过 30 秒退避后应再次发起请求，并采用新结果。
    t += 31_000;
    query.mockResolvedValueOnce(snapshot("p", 7));
    const fresh = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(3);
    expect(fresh.balance?.amount).toBe(7);
    expect(fresh.stale).toBeUndefined();
  });

  it("同一 key 并发 2 次只触发 1 次查询", async () => {
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const query = vi.fn(async ({ providerId }: { providerId: string }) => {
      await gate;
      return snapshot(providerId, 3);
    });
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner();

    const first = runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    const second = runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    release?.();
    const [a, b] = await Promise.all([first, second]);

    expect(query).toHaveBeenCalledTimes(1);
    expect(a).toEqual(b);
  });

  it("默认 fetchJson 将 401 映射为带数字 status 的错误", async () => {
    const fakeFetch = vi.fn(async () => ({ ok: false, status: 401, text: async () => "" }));
    vi.stubGlobal("fetch", fakeFetch);
    try {
      await expect(
        defaultFetchJson("https://example.test/usage", { headers: { authorization: "Bearer x" } }),
      ).rejects.toMatchObject({ status: 401 });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });

  it("失败快照不写缓存：计失败、保留上次余额，退避期内不请求", async () => {
    let t = 0;
    const query = successQuery(5);
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });

    // 越过 TTL 后适配器返回失败快照（不抛错）。
    t = 15 * 60 * 1000;
    query.mockResolvedValueOnce(failureSnapshot("p", "network"));
    const failed = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(2);
    // 失败快照不覆盖上次成功余额，直接回退为 stale 快照。
    expect(failed.unavailableReason).toBeUndefined();
    expect(failed.stale).toBe(true);
    expect(failed.balance?.amount).toBe(5);

    // 30 秒退避期内不再请求，仍返回上次成功快照的 stale 副本。
    t += 1_000;
    const stale = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(2);
    expect(stale.stale).toBe(true);
    expect(stale.balance?.amount).toBe(5);
  });

  it("无缓存时失败后换凭据立即重查", async () => {
    let t = 0;
    let calls = 0;
    const query = vi.fn(async ({ providerId }: { providerId: string }) => {
      calls += 1;
      return calls === 1 ? failureSnapshot(providerId, "auth_failed") : snapshot(providerId, 9);
    });
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });

    const first = await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(1);
    expect(first.unavailableReason).toBe("auth_failed");

    // 30 秒退避期内换凭据：旧失败不误挡新凭据，应立即重查。
    t = 1_000;
    const second = await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(query).toHaveBeenCalledTimes(2);
    expect(second.balance?.amount).toBe(9);
    expect(second.unavailableReason).toBeUndefined();
  });

  it("同凭据连续失败走退避，即使缓存属于其他凭据", async () => {
    let t = 0;
    const query = successQuery(5);
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    // token a 成功建立缓存，指纹与 token b 不同。
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });

    t = 1_000;
    query.mockResolvedValueOnce(failureSnapshot("p", "auth_failed"));
    const first = await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(query).toHaveBeenCalledTimes(2);
    expect(first.unavailableReason).toBe("auth_failed");

    // 同凭据再次查询落在退避期：不再调用适配器，且无同指纹缓存 → network 占位。
    t += 1_000;
    const second = await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(query).toHaveBeenCalledTimes(2);
    expect(second.unavailableReason).toBe("network");
    expect(second.stale).toBeUndefined();
  });

  it("换凭据后失败计数归零，不继承旧凭据的退避档位", async () => {
    let t = 0;
    const query = vi.fn(async () => {
      throw new Error("boom");
    });
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });

    // token a 连续失败 3 次：每次失败后越过当前退避档位再重试。
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t += 31_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    t += 121_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "a" } });
    expect(query).toHaveBeenCalledTimes(3);

    // 此时旧凭据已进入 10 分钟档；1 秒后换 token b，应立即重查。
    t += 1_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(query).toHaveBeenCalledTimes(4);

    // b 的首次失败应从第 1 档（30 秒）重新计数，31 秒后必须再次调用。
    t += 31_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "b" } });
    expect(query).toHaveBeenCalledTimes(5);
  });

  it("extras 变化改变指纹并立即重查", async () => {
    let t = 0;
    const query = successQuery();
    const adapter = makeAdapter("reuse-api-key", query);
    const runner = createUsageBalanceRunner({ now: () => t });
    await runner.query({ adapter, providerId: "p", credential: { token: "a", extras: { userId: "a" } } });

    t = 1_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "a", extras: { userId: "a" } } });
    expect(query).toHaveBeenCalledTimes(1);

    // 仅 extras 不同也算换凭据，跳过 TTL 立即重查。
    t = 2_000;
    await runner.query({ adapter, providerId: "p", credential: { token: "a", extras: { userId: "b" } } });
    expect(query).toHaveBeenCalledTimes(2);
  });
});
