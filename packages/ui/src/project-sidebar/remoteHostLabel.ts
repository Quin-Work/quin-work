import type { RemoteProjectHost } from "./contract.js";

/**
 * 远程主机在弹窗/列表里的显示名。
 *
 * Quin 的 `RemoteProjectHost.target` 是 `unknown`（单机版还没接远程目标投影），所以这里
 * 只用 Host 自己声明的 `label`；没有就回退到 id——不做按 target.kind 分派，
 * 否则要为 unknown 写四种不可达分支。
 */
export function remoteHostLabel(host: RemoteProjectHost): string {
  const label = host.label?.trim();
  return label && label.length > 0 ? label : host.id;
}
