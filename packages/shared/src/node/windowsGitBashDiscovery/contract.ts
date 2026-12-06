/**
 * windows-git-bash-discovery 对外契约：在 Windows 上找到可用的 Git Bash。
 *
 * 实现见 `discovery.ts`；调用方（adapters 的 shell provider）只依赖这里导出的两样：
 * 安装结果的最小形状，以及唯一的探测入口。探测按「固定路径 → PATH → 环境变量 →
 * 安装记录 → 包管理器」的顺序进行，全部线索都缺失时返回 undefined，由调用方决定
 * 是否回落到 CMD。
 */
export type { WindowsGitBashDiscoveryOptions, WindowsGitBashInstallation } from "./types.js";
export { discoverWindowsGitBash } from "./discovery.js";
