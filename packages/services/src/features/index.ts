/**
 * 本机功能灰度面的对外入口（官方灰度开关下线后的替代口径）。
 *
 * 单独一个小 barrel 的唯一目的与 `self-hosted-account/index.ts` 相同：**让根 barrel 不超行数上限**
 * （`index.ts` 已经贴着 400 行，每加一组导出都要重新排版一次）。这里再 `export *` 一层，
 * 语义上等价于把导出直接写在根里。
 *
 * 工厂函数刻意不进这里：它读进程环境与 Registry 端口（Node 侧），由 `node.ts` 与测试
 * 从实现文件路径直接导入，与 `createOnboardingRecordService` 同惯例。
 */

export { ILocalFeatureConfigService } from "./localFeatureConfig.js";
export type { OffPeakClientConfig } from "./localFeatureConfig.js";
