import { readHostFacts } from "../host-facts.js";
import type { HostFacts, IHostFactsService } from "./hostFacts.js";

/**
 * 「宿主事实」的 Node 侧实现（**不要**从 `@luan/services` 根入口导出：它 import 了 fs）。
 *
 * 只有本机 Host 注册这个 channel：远端 workspace 与 Web 端拿不到，界面因此**不渲染**那一块——
 * 显示"0 份副本/模板不存在"与"这台机器读不到"是两件事。
 */
export interface CreateHostFactsServiceOptions {
  /** 显式存储根（测试注入）。 */
  readonly storageRoot?: string | undefined;
  /**
   * 存储根解析器（`resolveLuanStorageRoot`）。**异步**，因为它要读用户配置文件；
   * 注入是为了让测试不依赖真实用户目录。
   */
  readonly resolveStorageRoot?: (() => Promise<string | undefined>) | undefined;
}

export function createHostFactsService(
  options: CreateHostFactsServiceOptions = {},
): IHostFactsService {
  return {
    async get(): Promise<HostFacts> {
      const root = options.storageRoot ?? (await options.resolveStorageRoot?.());
      return readHostFacts({ storageRoot: root });
    },
  };
}
