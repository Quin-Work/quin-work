// 官方插件发现端口：模型可见的 SearchPlugins / SuggestPluginInstall 背后的宿主能力。
// 规格：docs/plugins/agent-plugin-discovery.md。
//
// 只读检索与会话内安装确认分开：`search` 只读目录，`suggest` 绑定发起输入的客户端能力，
// 安装写盘在 bootstrap 侧的实现里复核来源与作用域并持锁写入。
import type { SessionEvent } from "../events/session.events.js";
import type {
  PluginActivationStatus,
  SearchPluginsInput,
  SearchPluginsOutput,
  SuggestPluginInstallInput,
  SuggestPluginInstallOutput,
} from "../tools/plugin-discovery.js";

export interface PluginDiscoveryContext {
  sessionId: string;
  turnId?: string;
  toolCallId: string;
  traceId: string;
  signal: AbortSignal;
  emitEvent?: (event: SessionEvent) => Promise<void>;
}
export interface PluginDiscoveryPort {
  search(input: SearchPluginsInput, context: PluginDiscoveryContext): Promise<SearchPluginsOutput>;
  suggest(
    input: SuggestPluginInstallInput,
    context: PluginDiscoveryContext,
  ): Promise<SuggestPluginInstallOutput>;
}
/** 会话刷新由独立实现接入；没有注入时绝不能把安装完成当作工具已经可用。 */
export interface PluginActivationPort {
  activate(
    input: {
      sessionId: string;
      pluginId: string;
      workspacePath: string;
      workspaceIdentity?: string;
      remoteSessionId?: string;
    },
    context: PluginDiscoveryContext,
  ): Promise<PluginActivationStatus>;
}
