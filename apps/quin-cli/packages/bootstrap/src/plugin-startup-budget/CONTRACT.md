# 插件启动预算

此模块是进程插件准备 owner 的预算状态实现，不创建第二份插件缓存或持久化状态。入口 `createPluginStartupBudget` 只接收超时长度和取消回调。`resolvePlugins` 包住 seed 与 discovery，返回完整结果或含稳定诊断的空插件结果。

并发调用共享截止时间；批次全部完成后解除计时。任一批次超时后 degraded 保持到进程释放，后续调用不执行 resolve 回调。迟到结果与拒绝被观察，但不能重新启用插件。dispose 拒绝未完成等待并清除定时器。

预算是事件循环可调度时的软上限，不能终止系统内核 IO；目录替换/回滚的事务收口由原 seed owner 负责。调用方的 onTimeout 必须取消后续 IO 并安全发布提示。

回归见 bootstrap/tests/bundled-plugins-resilience.test.ts、bootstrap/tests/plugin-startup-budget.test.ts
与 adapters/tests/plugin-discovery-async.test.ts。

## Quin 现状：已接线（P5-2）

上游把本模块挂在插件准备 owner（`createOfficialPluginPreparation`）上。Quin 不复制那套插件准备
状态机（`completed`/`admission`/revision 复核），只移植它的预算与取消部分：
`createPluginStartupPreparation` 把预算与一个 AbortSignal 组合成最小 owner
（`degraded` / `signal` / `resolvePlugins` / `dispose`），不创建任何插件缓存或持久化状态。

接线位置：

- `adapters`：`discoverNodePlugins`（async）与 `discoverNodePluginsSync` 共用同一条生成器实现，
  异步版在候选之间让出**宏任务**并复查取消信号——这是预算定时器能触发的唯一前提。
- `bootstrap/app/bundled-plugins.ts`：官方插件 seed 已整条异步化，`signal` 一路下传到
  「seed 源解析 → 逐插件复制/替换 → cache-fs 重试等待 → seed lock 等锁」，每个长循环与等待点
  都复查取消信号；`writeBundledOfficialMarketplacePartition`（adapters 异步版）替换同步写盘。
  两个事务性例外：`replaceSeedRoot` 一旦移走旧 target 就不再接受中断（否则会留下半个替换），
  临时目录清理也用去掉 signal 的预算（超时后仍要回收半成品）。
- `bootstrap/plugins.ts`：`resolveQuinPlugins` 已是 async，`pluginStartupPreparation` 提供时包住
  「官方插件 seed + 发现」整段，超时返回空插件集 + `plugin_startup_timeout` 诊断。
- `bootstrap/app/startup-marks.ts`：应用启动路径「默认启用」预算——宿主没传
  `pluginStartupPreparation` 时自建一份（`DEFAULT_PLUGIN_STARTUP_TIMEOUT_MS`，取上游 3000ms），
  本次解析结束即释放；宿主传了就用宿主那份，生命周期归宿主。

**生产入口默认启用预算（2026-11-27 产品决定）**：上游在 Windows 冷启动实测 3 秒预算会被打穿后
停用了它（见 `zcode-protocol-entrypoint.ts` 的「先停用启动预算」注释），Quin 重新启用但保留同一
超时值，避免与上游诊断口径分叉。代价是冷启动 seed 慢于 3 秒时本进程不加载任何插件；收益是
插件永不把启动拖死。超时后：

- seed 与发现的共享信号被 abort（seed 在下一个让出点停下，`replaceSeedRoot` 例外）；
- 本次解析返回空插件集 + 一条 `plugin_startup_timeout` 警告诊断；
- 桌面端用现有 toast + i18n 文案（`plugins.startupTimeout.notice`）提示一次，
  闸门在 `packages/ui/src/store/pluginStartupTimeoutNotice.ts`（进程内一次）。

回归见 `bootstrap/tests/plugin-startup-budget-entry.test.ts`（超时值 / 默认启用 / 宿主注入）。

剩余差异：seed 的取消是「下一个让出点」级别的，单次 `readFile`/`replace` 系统调用本身不可中断，
且 `replaceSeedRoot` 一旦开始替换就必须走完（只有它前后的阶段会被 abort 打断）。
