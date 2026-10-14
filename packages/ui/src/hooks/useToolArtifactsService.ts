import { useServices } from "./useServices.js";

/**
 * 工具产物清单服务（PRD-Luan-Work.md FR-20 的产物清单）。
 *
 * 只有**本机 Host** 注册这个 channel（远端 workspace、Web、以及没有 ServiceProvider 的
 * 纯渲染测试都拿不到）。拿不到就返回 null，调用方据此**不渲染**产物清单——
 * 一个空清单会被读成"这个会话还没生成过东西"，而那与"这台机器读不到"是两件事。
 *
 * 与 onboarding / networkActivity 两条同惯例：`useContext` 在 try 内且每次渲染都执行，
 * hook 调用顺序保持稳定。
 */
export function useToolArtifactsService() {
  try {
    const services = useServices();
    return services.toolArtifactsService ?? null;
  } catch {
    return null;
  }
}
