import {
  parseSessionEventEnvelope,
  type SessionEvent,
} from "@quin/contracts/events";

/**
 * 校验持久化 receipt 里的 `event` 帧，失败即抛。
 *
 * 为什么失败必须抛、而不是退回「按当前队列重新合成一条」：
 * `contracts/src/interfaces/permission-full-access.ts` 写明
 * 「持久化 receipt 是授权重试事实源；**损坏时拒绝重试**，不能按当前队列重新扩大授权范围」。
 * 退回合成恰好会做那件被禁止的事——在记录损坏时按当前队列放宽授权。
 *
 * 单独抽成函数是为了能被单测直接驱动：core 的测试惯例是纯函数测试，
 * 没有 runtime 脚手架，写在流程里就没法给这条安全相关的判断上测试。
 */
export function parsePermissionReceiptEventOrThrow(event: unknown): SessionEvent {
  const parsed = parseSessionEventEnvelope(event);
  if (!parsed.ok) {
    throw new Error(`Permission receipt event frame is invalid: ${parsed.issues.join("; ")}`);
  }
  return parsed.event;
}
