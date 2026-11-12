import type { ConnectionProfile, RemoteTarget } from "@quin/shared";

/**
 * 连接目标与连接档案是否指向同一台设备。
 *
 * 从 `remoteConnectionWizard.ts` 抽出来：它是纯比较、没有向导状态依赖，而向导文件已经顶到
 * 400 行上限；数据同步入口（`data-sync/ui/entryResolution.ts`）也需要同一份判据，
 * 抽成独立模块后两边共用，避免各自写一套比较规则。
 */
export function profileMatchesRemoteTarget(
  profile: ConnectionProfile,
  target: Exclude<RemoteTarget, { kind: "server" }>,
): boolean {
  if (profile.target.kind !== target.kind) return false;
  switch (target.kind) {
    case "ssh":
      return (
        profile.target.kind === "ssh" &&
        profile.target.host === target.host &&
        (profile.target.port ?? 22) === (target.port ?? 22) &&
        profile.target.username === target.username &&
        (profile.target.sshConfigAlias?.trim() ?? "") === (target.sshConfigAlias?.trim() ?? "")
      );
    case "wsl":
      return (
        profile.target.kind === "wsl" &&
        (profile.target.distro?.trim() ?? "") === (target.distro?.trim() ?? "") &&
        (profile.target.user?.trim() ?? "") === (target.user?.trim() ?? "")
      );
    case "docker":
      return profile.target.kind === "docker" && profile.target.container === target.container;
  }
}
