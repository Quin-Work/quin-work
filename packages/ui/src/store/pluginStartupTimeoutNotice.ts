import type { QuinPluginDiagnostic } from "@quin/shared";

/**
 * 插件启动预算超时的「只提示一次」闸门。
 *
 * 启动预算在 bootstrap 侧（`plugin-startup-budget`）超时后，本进程到重启前都不再加载插件，
 * 结果是插件列表里一条都没有。诊断里那条 `plugin_startup_timeout` 是唯一能说明原因的事实，
 * 但插件列表会被多次刷新（切 scope、手动刷新、安装后回读），每次都弹一次只会变成噪音。
 *
 * 因此闸门放在 UI 进程级：第一次看到该诊断时返回 true（调用方据此处以 toast + i18n 文案提示），
 * 之后一律返回 false。不新增设置项，也不缓存任何与插件状态相关的业务数据。
 */
let notified = false;

export function hasPluginStartupTimeoutDiagnostic(
  diagnostics: readonly QuinPluginDiagnostic[] | undefined,
): boolean {
  return (diagnostics ?? []).some((diagnostic) => diagnostic.code === "plugin_startup_timeout");
}

/** 需要提示时返回 true，并永久记住已提示（进程内一次）。 */
export function markPluginStartupTimeoutNotified(): boolean {
  if (notified) return false;
  notified = true;
  return true;
}

/** 仅测试用：重置闸门，避免用例之间互相污染。 */
export function resetPluginStartupTimeoutNotice(): void {
  notified = false;
}
