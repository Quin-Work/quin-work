import { useServices } from "./useServices.js";

/**
 * 审计事件查询服务（PRD-Luan-Work.md FR-4.7；PRD 2237 行要求查看器是 Side Pane tab）。
 *
 * 只有**真的建了审计文件**的宿主注册这个 channel（桌面本地 Host 与自托管 Server Core；
 * 远端 workspace 的 Host、Web、以及没有 ServiceProvider 的纯渲染测试都拿不到）。
 * 拿不到就返回 null，调用方据此说"这次连接不提供审计"——
 * 一个空列表会被读成"系统里什么都没发生过"，那与"这台机器上看不到审计"是两件事。
 *
 * 与 onboarding / networkActivity / toolArtifacts 三条同惯例：
 * `useContext` 在 try 内且每次渲染都执行，hook 调用顺序保持稳定。
 */
export function useAuditLogService() {
  try {
    const services = useServices();
    return services.auditLogService ?? null;
  } catch {
    return null;
  }
}
