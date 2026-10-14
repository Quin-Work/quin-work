import { useServices } from "./useServices.js";

/**
 * 宿主事实服务（沙箱副本占用、本地工作流模板存在性）。
 *
 * 只有**本机 Host** 注册这个 channel（远端 workspace 与 Web 端拿不到）。拿不到就返回 null，
 * 调用方据此**不渲染**这两行——显示"0 份/不存在"与"这台机器读不到"是两件事，
 * 把后者显示成前者会让人以为自己的副本被清空了。
 *
 * 与 useToolArtifactsService 同惯例：`useContext` 在 try 内且每次渲染都执行，hook 顺序稳定。
 */
export function useHostFactsService() {
  try {
    const services = useServices();
    return services.hostFactsService ?? null;
  } catch {
    return null;
  }
}
