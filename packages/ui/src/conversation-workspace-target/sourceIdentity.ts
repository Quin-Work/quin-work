import {
  parseRemoteWorkspaceIdentity,
  type ConnectionProfile,
  type RemoteTarget,
  type SourceServerWorkspaceHistoryEntry,
} from "@quin/shared";
import type { WorkspaceTabState } from "@/store/tabStore.js";
import { profileMatchesRemoteTarget } from "@/lib/remoteProfileMatching.js";

interface WorkspaceSourceResolutionOptions {
  workspaceHistory?: readonly SourceServerWorkspaceHistoryEntry[];
}

export function getWorkspaceSourceServerId(
  tab: Pick<WorkspaceTabState, "workspaceIdentity" | "workspacePath" | "remoteTarget">,
  options: WorkspaceSourceResolutionOptions = {},
): string | null {
  // Direct URL Server 不属于 Source 管理域；不能仅凭相同的 identity 格式冒充 Source 设备。
  if (tab.remoteTarget?.kind === "server") return null;
  const parsed = tab.workspaceIdentity ? parseRemoteWorkspaceIdentity(tab.workspaceIdentity) : null;
  if (parsed?.kind === "server") return parsed.sourceServerId ?? null;

  const legacyWorkspaceIdentity = tab.workspaceIdentity?.trim();
  if (!legacyWorkspaceIdentity) return null;
  const matchingSourceServerIds = new Set(
    options.workspaceHistory
      ?.filter(
        (entry) =>
          entry.workspacePath === tab.workspacePath &&
          entry.legacyWorkspaceIdentity?.trim() === legacyWorkspaceIdentity &&
          Boolean(entry.sourceServerId?.trim()),
      )
      .map((entry) => entry.sourceServerId!.trim()) ?? [],
  );
  // 修复原因：旧版本回退兼容会在 lastWorkspaceSession 中保留 route identity，
  // 即使 Source Directory 已经确认设备，侧栏也会把同一个 tab 再画成“待识别线路”。
  // 这里只消费 Directory 已持久化的精确 legacy alias，不改写旧数据，也不按 hostname/账号猜测；
  // 若换代历史产生歧义则继续保持待识别，避免把 workspace 归到错误设备。
  return matchingSourceServerIds.size === 1
    ? (matchingSourceServerIds.values().next().value ?? null)
    : null;
}

/**
 * 连接档案 → 设备 id：Quin 现有远端 tab 仍带 legacy identity（`remote:ssh:…`），
 * 不一定能反解出 sourceServerId，只能按连接目标反查该目标归属的 Source 设备。
 * 只有唯一归属才算数——换代历史产生歧义时保持「待识别」，不按 host 猜设备。
 */
export function resolveSourceServerIdFromProfiles(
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

interface SessionEntrySourceResolutionOptions {
  workspaceHistory?: readonly SourceServerWorkspaceHistoryEntry[];
  profiles?: readonly ConnectionProfile[];
}

/**
 * 远端历史条目 → Source 设备：identity 解析 → 历史别名 → 连接档案三级反解。
 * 启动自动重连只对已确认设备的条目生效，任何一级有歧义都返回 null 保持手动入口。
 */
export function resolveSessionEntrySourceServerId(
  entry: {
    workspacePath: string;
    workspaceIdentity?: string;
    target?: RemoteTarget;
  },
  options: SessionEntrySourceResolutionOptions = {},
): string | null {
  if (entry.target?.kind === "server") return null;
  const fromIdentity = getWorkspaceSourceServerId(
    {
      workspacePath: entry.workspacePath,
      workspaceIdentity: entry.workspaceIdentity,
      remoteTarget: entry.target,
    },
    { workspaceHistory: options.workspaceHistory },
  );
  if (fromIdentity) return fromIdentity;
  if (!entry.target) return null;
  return resolveSourceServerIdFromProfiles(options.profiles, entry.target);
}
