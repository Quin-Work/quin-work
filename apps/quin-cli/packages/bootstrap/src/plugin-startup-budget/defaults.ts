/**
 * 插件启动预算的默认超时（毫秒）。
 *
 * 来源：上游 `zcode-cli` 的 `plugin-startup-budget`——`contract.example.ts` 与
 * `bundled-plugins-resilience.test.ts` 都取 3000ms，是上游给「官方插件 seed + 发现」
 * 整段留的历史默认值。上游后来在生产入口停用了预算（`zcode-protocol-entrypoint.ts`：
 * Windows 冷启动 seed 官方插件约 3.0~3.1 秒，插件版本升级后的首次启动必然超时），
 * Quin 按产品决定重新启用，但保留同一数值，避免与上游的诊断口径分叉。
 *
 * 只在这里定义一处：改这个常量会同时改变 seed 与发现的等待上限。
 */
export const DEFAULT_PLUGIN_STARTUP_TIMEOUT_MS = 3_000;
