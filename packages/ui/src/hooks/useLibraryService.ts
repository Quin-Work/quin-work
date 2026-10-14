import { useServices } from "./useServices.js";

/**
 * 资料库服务获取 hook。
 *
 * 与 useAuditLogService 同惯例：`useContext` 在 try 内且每次渲染都执行，
 * hook 调用顺序保持稳定。拿不到 channel（远端 workspace / 纯渲染测试）返回 null，
 * 调用方据此显示「当前连接不提供资料库」而不是一个错误的空列表。
 */
export function useLibraryService() {
  try {
    const services = useServices();
    return services.libraryService ?? null;
  } catch {
    return null;
  }
}
