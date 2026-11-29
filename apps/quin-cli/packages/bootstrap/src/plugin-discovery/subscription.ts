import type { ConversationDelta, ConversationSnapshot } from "@quin/shared/quin-protocol-v4";

type Pending = ConversationSnapshot["pendingInteractions"];

/** 旧客户端严格解析交互 kind（闭集里没有 pluginInstall），因此这个裁剪必须留在连接侧。 */
function isPluginInstallInteraction(item: Pending[number]): boolean {
  return item.kind === "pluginInstall";
}

// 旧客户端严格解析交互 kind；只裁剪该连接的载荷，保留原序号和其他交互。
function visibleInteractions(all: Pending, supported: boolean): Pending {
  return supported || !all.some(isPluginInstallInteraction)
    ? all
    : all.filter((item) => !isPluginInstallInteraction(item));
}
export function pluginInstallSnapshotForConnection(
  snapshot: ConversationSnapshot,
  supported: boolean,
): ConversationSnapshot {
  const pendingInteractions = visibleInteractions(snapshot.pendingInteractions, supported);
  return pendingInteractions === snapshot.pendingInteractions
    ? snapshot
    : { ...snapshot, pendingInteractions };
}
export function pluginInstallDeltasForConnection(
  deltas: readonly ConversationDelta[],
  supported: boolean,
): readonly ConversationDelta[] {
  if (supported) return deltas;
  return deltas.map((delta) => {
    if (delta.op !== "state.updated" || !delta.patch.pendingInteractions) return delta;
    const pendingInteractions = visibleInteractions(delta.patch.pendingInteractions, false);
    return pendingInteractions === delta.patch.pendingInteractions
      ? delta
      : { ...delta, patch: { ...delta.patch, pendingInteractions } };
  });
}
