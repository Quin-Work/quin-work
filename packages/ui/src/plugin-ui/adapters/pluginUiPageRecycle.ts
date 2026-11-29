import type { PluginUiHostController } from "@/plugin-ui/app/pluginUiHostController.js";
import type { PluginSandboxHandle } from "@quin/shared/mcp-apps";
import { pluginUiPages } from "./pluginUiPageRegistry.js";
import type { Page } from "./pluginUiHostTypes.js";

/**
 * 非强制回收（`page.suspend()` 不带 force）的上下文。
 *
 * 只有资源显式声明了 `backgroundRetention` 的页面才能走到这里：是否放行由
 * `pluginUiPages.claimRecycle` 按「4 页 / 30 分钟」策略裁决（见 pluginUiPageRegistry.ts）。
 */
export interface PluginUiPageRecycleState {
  page(): Page;
  /** 当前 controller；回收前后必须仍是同一个，否则说明等待期间已经换代。 */
  controller(): PluginUiHostController | null;
  /** 正在预备新实例时不参与回收。 */
  starting(): boolean;
  disposed(): boolean;
  /** 同一页面同时只允许一条回收链，重复调用复用同一次结果。 */
  inFlight(): Promise<boolean> | undefined;
  setInFlight(attempt: Promise<boolean> | undefined): void;
}

/**
 * 非强制回收：向后台保留策略预占名额 → 让 Agent 原子裁决忙闲 → 销毁实例。
 *
 * 返回 false 表示保持页面存活：未声明 `backgroundRetention`、Agent 拒绝回收、
 * 或等待期间已被重载/删除（旧 controller 不得释放新实例）。
 */
export async function recyclePluginUiPage(state: PluginUiPageRecycleState): Promise<boolean> {
  const running = state.inFlight();
  if (running) return running;
  const page = state.page();
  if (state.starting() || !pluginUiPages.claimRecycle(page)) return false;
  const candidate = state.controller();
  const attempt = (async () => {
    // Agent 原子裁决 busy/审批；拿不到回收凭证就保持页面存活。
    if (candidate && !(await candidate.tryRecycle().catch(() => false))) return false;
    // 等待期间被重载或删除的旧 controller 不得释放新实例。
    if (candidate !== state.controller() || state.disposed()) return false;
    await page.suspend(true);
    return true;
  })();
  state.setInFlight(attempt);
  try {
    return await attempt;
  } finally {
    if (state.inFlight() === attempt) state.setInFlight(undefined);
    pluginUiPages.finishRecycle(page);
  }
}

/**
 * 读取句柄上的资源级常驻策略。
 *
 * `backgroundRetention` 目前只声明在沙箱登记载荷上（`PluginSandboxRegisterRequestBase`），
 * shared 的 `PluginSandboxResourceMeta`（句柄 `resourceMeta` 的类型）还没有这个字段，
 * 所以按扩展形状读取：字段缺失时一律视为「未声明」，页面不进入后台保留策略。
 */
type ResourceMetaWithRetention = NonNullable<PluginSandboxHandle["resourceMeta"]> & {
  backgroundRetention?: boolean;
};
export function readsBackgroundRetention(meta: PluginSandboxHandle["resourceMeta"]): boolean {
  return (meta as ResourceMetaWithRetention | undefined)?.backgroundRetention === true;
}
