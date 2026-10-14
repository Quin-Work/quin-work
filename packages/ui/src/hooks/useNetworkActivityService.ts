import { useServices } from "./useServices.js";

/**
 * Host 出网记录服务（PRD-Quin-Work.md FR-3.9）。
 *
 * 只有**本机 Host** 注册这个 channel；远端 workspace 的 Host、Web 端、以及没有
 * ServiceProvider 的纯渲染测试都拿不到。两处都返回 null 而不是抛错，
 * 调用方据此显示"当前连接不提供出网记录"——比"面板崩掉"或"假装是空列表"都诚实。
 *
 * `useContext` 放在 try 内且每次渲染都执行，hook 调用顺序保持稳定（与 onboarding 那条同惯例）。
 */
export function useNetworkActivityService() {
  try {
    const services = useServices();
    return services.networkActivityService ?? null;
  } catch {
    return null;
  }
}
