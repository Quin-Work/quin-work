import type { PluginLoadOutcome } from "@quin/contracts";
import { createPluginStartupPreparation } from "./module.js";

/**
 * 宿主侧接线示例：准备 owner（预算 + 取消信号）包住整段插件准备。
 *
 * 生产入口目前不创建预算（见 CONTRACT.md「生产入口默认不创建预算」），
 * 需要保护的宿主按这个形状接入即可；`resolve` 必须使用传入的信号，超时后
 * 发现链会在下一个候选边界停下，不再继续 IO。
 */
export async function resolveWithinStartupBudget(
  resolve: (signal: AbortSignal) => Promise<PluginLoadOutcome>,
): Promise<PluginLoadOutcome> {
  const preparation = createPluginStartupPreparation({
    timeoutMs: 3_000,
    onTimeout: () => {
      // 宿主在此记录日志或发布「插件本次不可用」的可见提示；此处信号已 abort。
    },
  });
  try {
    return await preparation.resolvePlugins(() => resolve(preparation.signal));
  } finally {
    preparation.dispose(new Error("Process closed"));
  }
}
