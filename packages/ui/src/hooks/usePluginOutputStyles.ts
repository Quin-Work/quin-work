import { useEffect, useMemo } from "react";
import { useServices } from "@/hooks/useServices.js";
import { usePluginManagementStore } from "@/store/pluginManagementStore.js";
import { useTabStore } from "@/store/TabStoreProvider.js";

/**
 * 可选的插件人设（PRD-Quin-Work.md FR-19.18）。
 *
 * 为什么做成 hook 而不是让设置页各自读 store：插件清单要先 `initialize` 才有数据，
 * 而 `initialize` 需要 workspacePath/identity 与插件服务。缺了这一步的表现很隐蔽——
 * 选择器只有「跟随身份文件」一项，看起来像"没装插件"，其实是清单根本没加载。
 *
 * 只列**启用中**的插件：停用的插件在 agent 侧不会贡献人设，
 * 列出来会让用户选到一个永远不会生效的选项。
 */

export interface PluginOutputStyleOption {
  /** 与 agent 侧一致的稳定键：`<pluginId>:<名字>`。 */
  readonly id: string;
  readonly name: string;
  readonly pluginName: string;
}

export function usePluginOutputStyles(
  options: { enabled?: boolean } = {},
): readonly PluginOutputStyleOption[] {
  const enabled = options.enabled !== false;
  const { pluginManagementService } = useServices();
  const plugins = usePluginManagementStore((state) => state.plugins);
  const storeWorkspacePath = usePluginManagementStore((state) => state.workspacePath);
  const storeWorkspaceIdentity = usePluginManagementStore((state) => state.workspaceIdentity);
  const initialize = usePluginManagementStore((state) => state.initialize);
  // 工作区路径与「插件」设置页同源（tab store），不另造一套解析——
  // 两处解析不一致会让这个选择器读到与插件页不同的清单。
  const activeWorkspacePath = useTabStore((state) => state.activeWorkspacePath);
  const activeWorkspaceIdentity = useTabStore((state) => state.activeWorkspaceIdentity);

  useEffect(() => {
    if (!enabled) return;
    const workspacePath = storeWorkspacePath ?? activeWorkspacePath;
    if (!workspacePath) return;
    const workspaceIdentity = storeWorkspaceIdentity ?? activeWorkspaceIdentity ?? undefined;
    void initialize({
      workspacePath,
      ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
      pluginService: pluginManagementService,
    });
  }, [
    activeWorkspaceIdentity,
    activeWorkspacePath,
    enabled,
    initialize,
    pluginManagementService,
    storeWorkspaceIdentity,
    storeWorkspacePath,
  ]);

  return useMemo(
    () =>
      plugins
        .filter((plugin) => plugin.enabled)
        .flatMap((plugin) =>
          (plugin.components ?? [])
            .filter((group) => group.kind === "outputStyle")
            .flatMap((group) =>
              group.items.map((item) => ({
                id: `${plugin.id}:${item.name}`,
                name: item.name,
                pluginName: plugin.name,
              })),
            ),
        ),
    [plugins],
  );
}
