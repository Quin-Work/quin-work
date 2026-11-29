import { readPluginUiStyleVariables } from "@/plugin-ui/adapters/readPluginUiStyleVariables.js";
import type { PluginUiHostController } from "@/plugin-ui/app/pluginUiHostController.js";
import { buildPluginUiHostContext } from "../domain/buildPluginUiHostContext.js";
import { pluginUiPages } from "./pluginUiPageRegistry.js";
import type { Page, UsePluginUiHostInput } from "./pluginUiHostTypes.js";

/**
 * 页面 owner 对外暴露的两条投喂通道：会话上下文（`update`）与工具数据（`updateToolFeed`）。
 *
 * 两者共享同一份 `latest` 指针和四个去重键（上下文输入、上下文快照、工具投喂、活动），
 * 而且 `update` 末了还要转给 `updateToolFeed`；从 owner 里拆出去单独成模块，
 * 是为了让 `pluginUiManagedPage.ts` 保持在 max-lines 之内，逻辑与去重语义保持不变。
 */
export function createPluginUiPageFeedSync(state: {
  latest: { current: UsePluginUiHostInput };
  page(): Page;
  controller(): PluginUiHostController | null;
  isDisposed(): boolean;
}) {
  let contextInputs = "";
  let lastContext = "";
  let lastFeed = "";
  let activityFeed = "";
  const update = (next: UsePluginUiHostInput) => {
    // 背景内联锚点不能覆盖侧栏当前的交互上下文。
    if (next.enabled === false) return;
    state.latest.current = next;
    const nextContextInputs = JSON.stringify([
      next.theme,
      next.locale,
      next.displayMode,
      next.width,
      next.titleBar,
      next.availableDisplayModes,
    ]);
    if (nextContextInputs !== contextInputs) {
      contextInputs = nextContextInputs;
      const context = buildPluginUiHostContext({
        theme: next.theme,
        locale: next.locale,
        displayMode: next.displayMode,
        width: next.width,
        titleBar: next.titleBar,
        availableDisplayModes: next.availableDisplayModes,
        styleVariables: readPluginUiStyleVariables(),
      });
      const contextKey = JSON.stringify(context);
      if (contextKey !== lastContext) {
        lastContext = contextKey;
        state.controller()?.updateHostContext(context);
      }
    }
    updateToolFeed(next);
  };
  const updateToolFeed = (
    next: Pick<UsePluginUiHostInput, "toolCallId" | "toolInput" | "toolResult" | "toolCancelled">,
  ) => {
    if (state.isDisposed()) return;
    // 新的一次调用（toolCallId 变化）算活动；同一调用的增量重投递不刷新闲置计时。
    // 与上游不同，这里不 ensure()：离屏页面的结果已落在 latest 里，重建握手时按
    // getToolFeed 读取最新值，不为后台投递单独拉起沙箱。
    const activityKey = `${next.toolCallId ?? ""}:${Boolean(next.toolResult)}:${next.toolCancelled === true}`;
    if (next.toolCallId && activityKey !== activityFeed) {
      activityFeed = activityKey;
      pluginUiPages.activity(state.page());
    }
    state.latest.current = { ...state.latest.current, ...next };
    const feed = JSON.stringify([
      next.toolCallId,
      next.toolInput,
      next.toolResult,
      next.toolCancelled,
    ]);
    if (feed !== lastFeed) {
      lastFeed = feed;
      const controller = state.controller();
      if (next.toolInput) controller?.notifyToolInput({ arguments: next.toolInput });
      if (next.toolResult) controller?.notifyToolResult(next.toolResult);
      if (next.toolCancelled) controller?.notifyToolCancelled();
    }
  };
  return { update, updateToolFeed };
}
