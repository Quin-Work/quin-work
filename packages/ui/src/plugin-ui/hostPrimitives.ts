/** Shared sandbox transport/presentation and existing session admission binding. */
export { createPluginUiMessagePortTransport } from "./adapters/messagePortTransport.js";
export { createPluginUiPagePlane } from "./adapters/pluginUiPagePlane.js";
export { readPluginUiStyleVariables } from "./adapters/readPluginUiStyleVariables.js";
export {
  sandboxPages,
  onSandboxPageRemoved,
  type SandboxPageOwner,
} from "./adapters/sandboxPageOwners.js";
export {
  getPluginUiSessionActions,
  registerPluginUiSessionActions,
} from "./adapters/pluginUiSessionActions.js";
// 扩展视图（extension-slots）复用同一套宿主上下文、能力宣告与拆卸顺序。
export { buildPluginUiHostContext } from "./domain/buildPluginUiHostContext.js";
export { buildPluginUiHostCapabilities } from "./domain/buildPluginUiHostCapabilities.js";
export { runPluginUiHostTeardown } from "./app/pluginUiHostTeardown.js";
