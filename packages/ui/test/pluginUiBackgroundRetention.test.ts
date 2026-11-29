import { afterEach, describe, expect, it, vi, type Mock } from "vitest";
import { PluginUiBackgroundRetention } from "@/plugin-ui/app/pluginUiBackgroundRetention.js";
import type { Page } from "@/plugin-ui/adapters/pluginUiHostTypes.js";
import { pluginUiPages } from "@/plugin-ui/adapters/pluginUiPageRegistry.js";

const MINUTE = 60_000;
const INACTIVE_MS = 30 * MINUTE;

/** 假页面：只铺后台保留策略读取的四个成员，不做任何真实沙箱动作。 */
interface FakePage {
  visible: boolean;
  busy(): boolean;
  running(): boolean;
  suspend: Mock<() => Promise<boolean>>;
  setBusy(value: boolean): void;
}

/**
 * `suspend` 缺省模拟「Agent 同意回收」：页面停止运行；
 * 传入自定义实现可模拟「Agent 拒绝」（返回 false 且页面保持运行）。
 */
const makePage = (
  options: { visible?: boolean; busy?: boolean; suspend?: () => Promise<boolean> } = {},
): FakePage => {
  let busy = options.busy ?? false;
  let running = true;
  return {
    visible: options.visible ?? false,
    busy: () => busy,
    running: () => running,
    suspend: vi.fn(
      options.suspend ??
        (async () => {
          running = false;
          return true;
        }),
    ),
    setBusy: (value: boolean) => {
      busy = value;
    },
  };
};

/** timer 与 now 都走假时钟：`advanceTimersByTimeAsync` 会同时推进 Date.now。 */
const pool = () =>
  new PluginUiBackgroundRetention<FakePage>(
    (run, ms) => {
      const id = setTimeout(run, ms);
      return () => clearTimeout(id);
    },
    () => Date.now(),
  );

/** 让 `changed()` 的合并回收微任务跑完；0 毫秒不会触发任何到期计时器。 */
const flush = () => vi.advanceTimersByTimeAsync(0);

/**
 * 依次注册页面、每页间隔一分钟，避免所有页面同时闲置；
 * 注册完成后把时钟推到「最早一页刚满 30 分钟、其余还没到」的位置。
 */
const registerStaggered = async (
  retention: PluginUiBackgroundRetention<FakePage>,
  pages: FakePage[],
) => {
  for (const page of pages) {
    retention.register(page);
    await vi.advanceTimersByTimeAsync(MINUTE);
  }
  // 4 页共推进 4 分钟，再补 26.5 分钟 ⇒ 首页面闲置 30.5 分钟，次页面 29.5 分钟。
  await vi.advanceTimersByTimeAsync(INACTIVE_MS - 3.5 * MINUTE);
};

afterEach(() => {
  vi.useRealTimers();
});

describe("插件 UI 后台保留策略", () => {
  it("后台页不超过 4 页时不可回收，超过后只有最早且闲置满 30 分钟的页面可回收", async () => {
    vi.useFakeTimers();
    const retention = pool();
    const pages = [makePage(), makePage(), makePage(), makePage()];
    await registerStaggered(retention, pages);

    // 恰好 4 页：即使首页面已闲置 30 分钟也不回收。
    for (const page of pages) expect(retention.canRecycle(page)).toBe(false);

    const fifth = makePage();
    retention.register(fifth);
    expect(retention.canRecycle(fifth)).toBe(false);
    expect(retention.canRecycle(pages[0])).toBe(true);
    expect(retention.canRecycle(pages[1])).toBe(false);

    await flush();
    expect(pages[0].suspend).toHaveBeenCalledTimes(1);
    expect(pages[1].suspend).not.toHaveBeenCalled();
    expect(fifth.suspend).not.toHaveBeenCalled();
  });

  it("窗口可见且页面可见时永不可回收", async () => {
    vi.useFakeTimers();
    const retention = pool();
    const background = Array.from({ length: 5 }, () => makePage({ suspend: async () => false }));
    for (const page of background) retention.register(page);
    // 先让 5 个后台页闲置两小时，再把可见页注册进来。
    await vi.advanceTimersByTimeAsync(INACTIVE_MS * 2);

    const shown = makePage({ visible: true });
    retention.register(shown);
    expect(retention.canRecycle(shown)).toBe(false);
    expect(retention.claim(shown)).toBe(false);

    await vi.advanceTimersByTimeAsync(INACTIVE_MS * 2);
    expect(shown.suspend).not.toHaveBeenCalled();
  });

  it("busy() 为真时不可回收", async () => {
    vi.useFakeTimers();
    const retention = pool();
    const pages = [makePage(), makePage(), makePage(), makePage()];
    await registerStaggered(retention, pages);
    pages[0].setBusy(true);

    const fifth = makePage();
    retention.register(fifth);
    expect(retention.canRecycle(pages[0])).toBe(false);
    expect(retention.claim(pages[0])).toBe(false);

    await flush();
    expect(pages[0].suspend).not.toHaveBeenCalled();
  });

  it("claim 预占名额防止并发双淘汰，finish 之后可以再次 claim", async () => {
    vi.useFakeTimers();
    const retention = pool();
    // 全部页面都「拒绝回收」，让后台数量稳定停在 5 页，便于观察预占语义。
    const pages = Array.from({ length: 5 }, () => makePage({ suspend: async () => false }));
    await registerStaggered(retention, pages.slice(0, 4));
    retention.register(pages[4]);
    await flush();
    expect(pages[0].suspend).toHaveBeenCalledTimes(1);

    expect(retention.claim(pages[0])).toBe(true);
    // 已预占：第二次 claim 直接拒绝，避免同时把后台淘汰到 4 页以下。
    expect(retention.claim(pages[0])).toBe(false);
    // 预占把后台压回 4 页，别的页面此刻也不再有资格。
    expect(retention.claim(pages[1])).toBe(false);

    retention.finish(pages[0]);
    expect(retention.claim(pages[0])).toBe(true);
  });

  it("窗口从可见切到不可见时重置可见页的闲置计时", async () => {
    vi.useFakeTimers();
    const retention = pool();
    // 后台页永远拒绝回收，保证后台始终保持 5 页以上。
    const background = Array.from({ length: 5 }, () => makePage({ suspend: async () => false }));
    const shown = makePage({ visible: true });
    for (const page of [...background, shown]) retention.register(page);

    // 窗口可见两小时：可见页不累计闲置时间。
    await vi.advanceTimersByTimeAsync(INACTIVE_MS * 2);
    expect(retention.canRecycle(shown)).toBe(false);
    expect(shown.suspend).not.toHaveBeenCalled();

    retention.setWindowVisible(false);
    await flush();
    // 最小化那一刻重新起算，不是「已经闲置了两小时」。
    expect(retention.canRecycle(shown)).toBe(false);

    await vi.advanceTimersByTimeAsync(INACTIVE_MS - MINUTE);
    expect(retention.canRecycle(shown)).toBe(false);

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(retention.canRecycle(shown)).toBe(true);
    expect(shown.suspend).toHaveBeenCalled();
  });

  it("changed() 异步回收，被 suspend() 拒绝的候选不会零延时重试", async () => {
    vi.useFakeTimers();
    const retention = pool();
    const pages = [makePage(), makePage(), makePage(), makePage()];
    await registerStaggered(retention, pages);
    // 最早一页拒绝回收：宁可保留沙箱，也不能丢页面状态。
    pages[0].suspend = vi.fn(async () => false);

    const fifth = makePage();
    retention.register(fifth);
    // 回收在微任务里做：注册当下不重入页面释放。
    expect(pages[0].suspend).not.toHaveBeenCalled();
    await flush();
    expect(pages[0].suspend).toHaveBeenCalledTimes(1);

    // 推进 0 毫秒不得再次尝试：被拒的候选等下一次状态事件，不能零延时循环。
    await flush();
    expect(pages[0].suspend).toHaveBeenCalledTimes(1);
    // 下一个候选的到期计时器仍然在排，所以不是「放弃回收」。
    expect(vi.getTimerCount()).toBe(1);
  });
});

/** 注册表把页面当 `Page` 用；这里只铺保留策略读到的成员，其余成员不会被触碰。 */
const asPage = (page: FakePage) => page as unknown as Page;

describe("插件 UI 页面注册表的后台保留接线", () => {
  it("未声明 backgroundRetention 的页面 claimRecycle 返回 false（与上游分歧）", async () => {
    vi.useFakeTimers();
    const optIn = Array.from({ length: 5 }, () => makePage({ suspend: async () => false }));
    for (const page of optIn) pluginUiPages.prepared(asPage(page), true);
    await vi.advanceTimersByTimeAsync(INACTIVE_MS * 2);

    const plain = makePage();
    pluginUiPages.prepared(asPage(plain), false);
    // Quin 不采纳上游「未登记页面 claim() 返回 true」：普通页面永远不进入后台保留策略。
    expect(pluginUiPages.claimRecycle(asPage(plain))).toBe(false);
    // 对照：同样条件下 opt-in 页面拿得到名额，说明拒绝来自「未声明」而不是策略本身。
    expect(pluginUiPages.claimRecycle(asPage(optIn[0]))).toBe(true);

    for (const page of [...optIn, plain]) pluginUiPages.released(asPage(page));
  });
});
