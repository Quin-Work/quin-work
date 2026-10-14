import type { UserInfo } from "@luan/shared";

/**
 * 协作准入闸门（用户裁决，2026-09-24）：**登录了账号才有协同**。
 *
 * 未登录（本地模式）时一切协作房间都不加入——输入框、时间线批注都退化为纯本地，
 * `open()` 一次都不会被调（连 socket 都不会建）。这样"本地优先"在未登录时是完整语义：
 * 不是"协作连不上"，而是"这个部署形态下根本没有协同"。
 *
 * 判据是**账号登录态**（`store.user`），不是设备 id：设备 id 只用于协作房间的 awareness 署名，
 * 与"有没有登录"无关。
 */
export function isCollabEnabledForUser(user: UserInfo | null | undefined): boolean {
  return user != null;
}
