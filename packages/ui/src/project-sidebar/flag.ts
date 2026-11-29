/**
 * 项目侧栏开关。
 *
 * **默认开启，与上游一致**：上游没有这个开关，`ProjectSidebar` 就是侧栏本体。
 * Quin 保留它只为两件事：
 *  - 应急回退：`VITE_QUIN_PROJECT_SIDEBAR=0` 或设置项 `projectSidebarEnabled: false` 时，
 *    回到旧的 `WorkspaceSidebar`；
 *  - 单测/裸渲染里显式关闭，避免拉起整棵项目目录。
 */
export const PROJECT_SIDEBAR_ENV_FLAG = "VITE_QUIN_PROJECT_SIDEBAR";

/** 显式覆盖（`1/true` 开、`0/false` 关）；未设置时返回 `null`，由设置项决定。 */
export function readProjectSidebarEnvFlag(): boolean | null {
  try {
    const raw = (import.meta.env as Record<string, unknown> | undefined)?.[PROJECT_SIDEBAR_ENV_FLAG];
    if (raw === undefined || raw === null || raw === "") return null;
    const value = String(raw).trim().toLowerCase();
    return !(value === "0" || value === "false" || value === "off");
  } catch {
    // 非 Vite 运行时不读环境变量，只认设置项。
    return null;
  }
}

export function isProjectSidebarEnabled(
  settings?: { projectSidebarEnabled?: boolean } | null,
): boolean {
  const override = readProjectSidebarEnvFlag();
  if (override !== null) return override;
  // 默认开启：只有显式写成 false 才退回旧侧栏。
  return settings?.projectSidebarEnabled !== false;
}
