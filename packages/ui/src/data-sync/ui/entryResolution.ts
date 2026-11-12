import { useEffect, useState } from "react";
import type { AppSettings, ConnectionProfile, RemoteTarget } from "@quin/shared";
import { profileMatchesRemoteTarget } from "@/lib/remoteConnectionWizard.js";
import { getSettingsStore, type SettingsSnapshot } from "@/hooks/useSettingService.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import {
  isDataSyncEntryRemoteTarget,
  resolveDataSyncEntrySourceServerId,
} from "@/data-sync/domain/entry.js";

/**
 * 只读订阅设置快照：设备归属信息由 Host 维护，侧栏每一行都要读它，
 * 因此不能走 `useSettings()`——那个 hook 每次挂载都会触发一次设置刷新。
 */
function useSettingsSnapshot(): SettingsSnapshot {
  const services = useOptionalServices();
  const store = getSettingsStore(services?.settingService);
  const [snapshot, setSnapshot] = useState<SettingsSnapshot>(store.snapshot);
  useEffect(() => {
    const listener = (next: SettingsSnapshot) => setSnapshot(next);
    store.listeners.add(listener);
    setSnapshot(store.snapshot);
    return () => {
      store.listeners.delete(listener);
    };
  }, [store]);
  return snapshot;
}

/**
 * 设备档案 → 设备 id：Quin 现有远端 tab 仍带 legacy identity（`remote:ssh:…`），
 * 解析不出 sourceServerId，只能按连接目标反查该目标归属的 Source 设备。
 * 只有唯一归属才算数——换代历史产生歧义时保持「待识别」，不按 host 猜设备。
 */
function resolveSourceServerIdFromProfiles(
  profiles: readonly ConnectionProfile[] | undefined,
  target: Exclude<RemoteTarget, { kind: "server" }>,
): string | null {
  if (!profiles) return null;
  const matched = new Set<string>();
  for (const profile of profiles) {
    if (profile.lifecycleState === "retired") continue;
    const sourceServerId = profile.sourceServerId?.trim();
    if (!sourceServerId) continue;
    if (profileMatchesRemoteTarget(profile, target)) matched.add(sourceServerId);
  }
  return matched.size === 1 ? (matched.values().next().value ?? null) : null;
}

function resolveSourceServerId(
  settings: AppSettings | null,
  tab: {
    workspacePath: string;
    workspaceIdentity?: string | null;
    remoteTarget?: RemoteTarget | null;
  },
): string | null {
  const target = tab.remoteTarget;
  if (!isDataSyncEntryRemoteTarget(target)) return null;
  const fromIdentity = resolveDataSyncEntrySourceServerId(tab, {
    workspaceHistory: settings?.sourceServerWorkspaceHistory,
  });
  if (fromIdentity) return fromIdentity;
  if (!target || target.kind === "server") return null;
  return resolveSourceServerIdFromProfiles(settings?.connectionProfiles, target);
}

/**
 * 旧同步入口（Header、侧栏项目菜单、设置页）统一解析数据同步设备。
 * 解析不出设备时入口不显示；弹窗只经该设备的 source-settings attachment 读写。
 */
export function useDataSyncEntrySourceServerId(tab: {
  workspacePath: string;
  workspaceIdentity?: string | null;
  remoteTarget?: RemoteTarget | null;
}): string | null {
  const snapshot = useSettingsSnapshot();
  return resolveSourceServerId(snapshot.settings, tab);
}
