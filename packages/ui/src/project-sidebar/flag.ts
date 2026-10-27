/**
 * 项目侧栏开关。
 *
 * 默认关闭：关闭时完全走现有 `WorkspaceSidebar`，布局与行为零变化。
 * 开启途径（任一成立即可）：
 *  - 设置项 `projectSidebarEnabled`（AppSettings，持久化，默认 false）
 *  - 构建/运行期环境变量 `VITE_QUIN_PROJECT_SIDEBAR=1`（开发者本地验证用）
 */
export const PROJECT_SIDEBAR_ENV_FLAG = "VITE_QUIN_PROJECT_SIDEBAR";

export function readProjectSidebarEnvFlag(): boolean {
  try {
    const value = (import.meta.env as Record<string, unknown> | undefined)?.[PROJECT_SIDEBAR_ENV_FLAG];
    return value === "1" || value === "true";
  } catch {
    // 非 Vite 运行时不读环境变量，只认设置项。
    return false;
  }
}

export function isProjectSidebarEnabled(
  settings?: { projectSidebarEnabled?: boolean } | null,
): boolean {
  return settings?.projectSidebarEnabled === true || readProjectSidebarEnvFlag();
}
