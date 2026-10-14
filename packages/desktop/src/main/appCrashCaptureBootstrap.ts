import { logger } from "./logger.js";
import {
  initializeCrashCapture,
  registerCrashEventMonitor,
  type CrashCapturePaths,
} from "./desktopCrashCapture.js";

// 遥测移除后崩溃只做本地归档：先由 desktopEarlyDataBaseDirBootstrap 注入 dataBaseDir，再配置 crashDumps。
// 本地 crashReporter（uploadToServer:false）无条件启动；进程崩溃事件监控也在这里挂上，
// 保证 render/child-process-gone 的日志与 dump 延迟归档不依赖任何已删除的稳定性遥测模块。
export const crashCapturePaths: CrashCapturePaths = initializeCrashCapture(logger);
registerCrashEventMonitor(logger, crashCapturePaths);
