import { z } from "zod";

export { fromBase64, toBase64 } from "./base64.js";

/**
 * CRDT 协同的线协议（PRD-Quin-Work.md FR-5：`quin:collab:*`）。
 *
 * 为什么先定义协议而不是直接接 Yjs：
 * - 房间服务、桌面 Host、Web 客户端、未来的原生端要**互相对话**，先把帧形状钉住，
 *   后面换传输（本机 WebSocket / 远端 relay / 原生 NAPI）都不需要改语义；
 * - Yjs 的 update 是二进制，跨进程/跨语言必须选一种编码。这里统一用 **base64**：
 *   它能进 JSON、能被现有日志与调试面板看见，代价是 33% 体积——协同的瓶颈是往返延迟而不是带宽，
 *   这个交换是划算的（真到了大文档 streaming 时，再在传输层换二进制帧，协议语义不变）。
 *
 * 校验刻意严格：任何一帧非法都**拒绝**并不进房间，而不是 try/catch 兜底。
 * 协同数据一旦被脏帧污染，收敛出来的文档是"所有人都错"，比直接断开更难排查。
 */

export const COLLAB_PROTOCOL_VERSION = 1;

/**
 * 房间标识：`<workspace>:<kind>:<id>`，例如 `ssh%3A%2F%2Fbox:file:src/app.ts`。
 *
 * **workspace 段必须转义**（`encodeURIComponent`）：它可能是 Windows 盘符路径
 * （`D:\projects\Quin`）、带空格的路径或 `ssh://box` 这类身份串——里面既会有冒号也会有空格，
 * 直接拼进 id 会让"第一个冒号"不再是分隔符。转义后首段永远不含冒号与空白，
 * 而 `:kind:` 与"其余全是 id"这条约定保持原样。
 *
 * **id 段可以含冒号**（Windows 上的文件路径就是 `D:\repo\a.ts`）——所以解析必须从左切，
 * 不能从右切。这也是这个格式唯一还能容忍的歧义来源：**workspace 段被转义，id 段不转义**。
 *
 * `local` 这类不含特殊字符的 workspace 转义后不变，所以既有房间 id 不会因为这次改动而改变。
 */
export const collabRoomIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(512)
  .regex(/^[^\s:]+:[a-z-]+:.+$/u, "房间 id 形如 <workspace>:<kind>:<id>");

export const COLLAB_ROOM_KINDS = [
  "composer",
  "timeline",
  "file",
  "whiteboard",
  "artifact",
] as const;
export const collabRoomKindSchema = z.enum(COLLAB_ROOM_KINDS);
export type CollabRoomKind = (typeof COLLAB_ROOM_KINDS)[number];

/** base64 载荷：长度上限防止一帧把内存吃满（16MB 的 Yjs update 已经远超任何正常编辑）。 */
const payloadSchema = z
  .string()
  .min(1)
  .max(22 * 1024 * 1024)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/u, "载荷必须是 base64");

/** 取消订阅用的一次性令牌：客户端重连后不该再收旧房间的帧。 */
const subscriptionIdSchema = z.string().trim().min(1).max(128);

export const collabFrameSchema = z.discriminatedUnion("type", [
  /** 客户端声明"我有这些"（state vector），服务端据此回增量。 */
  z
    .object({
      roomId: collabRoomIdSchema,
      stateVector: payloadSchema,
      type: z.literal("sync-request"),
    })
    .strict(),
  /** 服务端回应增量（只含对方缺的那部分）。 */
  z
    .object({
      roomId: collabRoomIdSchema,
      type: z.literal("sync-response"),
      update: payloadSchema,
    })
    .strict(),
  /** 任意方向的增量广播。 */
  z
    .object({
      roomId: collabRoomIdSchema,
      type: z.literal("update"),
      update: payloadSchema,
    })
    .strict(),
  /** awareness（在线状态/光标）——不落盘、不持久化，断线即失效。 */
  z
    .object({
      awareness: payloadSchema,
      roomId: collabRoomIdSchema,
      type: z.literal("awareness"),
    })
    .strict(),
  z
    .object({
      roomId: collabRoomIdSchema,
      subscriptionId: subscriptionIdSchema,
      type: z.literal("unsubscribe"),
    })
    .strict(),
]);

export type CollabFrame = z.infer<typeof collabFrameSchema>;

export type CollabFrameParseResult =
  | { ok: true; frame: CollabFrame }
  | { ok: false; error: string };

export function parseCollabFrame(raw: unknown): CollabFrameParseResult {
  const result = collabFrameSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    return {
      ok: false,
      error: issue ? `${issue.path.join(".") || "frame"}: ${issue.message}` : "帧格式不合法",
    };
  }
  return { ok: true, frame: result.data };
}

export function encodeCollabFrame(frame: CollabFrame): string {
  return JSON.stringify(frame);
}

/**
 * 从房间 id 解出 workspace 与类别。
 * 解不出就返回 null——调用方据此拒绝路由，而不是拿一个"猜出来的" workspace 去挂房间。
 */
/**
 * 解析房间 id：**从左切**（首段是转义过的 workspace，所以第一个冒号一定是分隔符）。
 *
 * id 段后面再出现的冒号都属于 id 本身（Windows 文件路径 `D:\repo\a.ts` 就带冒号）。
 */
export function parseCollabRoomId(
  roomId: string,
): { kind: CollabRoomKind; resourceId: string; workspace: string } | null {
  const firstColon = roomId.indexOf(":");
  const secondColon = roomId.indexOf(":", firstColon + 1);
  if (firstColon <= 0 || secondColon <= firstColon + 1) return null;
  const workspaceSegment = roomId.slice(0, firstColon);
  const kind = roomId.slice(firstColon + 1, secondColon);
  const resourceId = roomId.slice(secondColon + 1);
  const parsedKind = collabRoomKindSchema.safeParse(kind);
  if (!parsedKind.success || resourceId.length === 0) return null;
  let workspace: string;
  try {
    workspace = decodeURIComponent(workspaceSegment);
  } catch {
    // 转义序列坏掉（手改过或旧客户端）：当作不认识这个 id，而不是抛给调用方。
    return null;
  }
  if (workspace.length === 0) return null;
  return { kind: parsedKind.data, resourceId, workspace };
}

export function buildCollabRoomId(input: {
  kind: CollabRoomKind;
  resourceId: string;
  workspace: string;
}): string {
  const workspaceSegment = encodeURIComponent(input.workspace);
  const roomId = collabRoomIdSchema.parse(`${workspaceSegment}:${input.kind}:${input.resourceId}`);
  // **构造即自证**：解析回来必须与输入逐字段相同。这条断言是防"以后又把某段直接拼进去"
  // 的唯一机械保障——2026-09-22 的线上事故就是它缺位时发生的（Windows 盘符里的冒号让首段越界）。
  const parsed = parseCollabRoomId(roomId);
  if (
    !parsed ||
    parsed.kind !== input.kind ||
    parsed.resourceId !== input.resourceId ||
    parsed.workspace !== input.workspace
  ) {
    throw new Error(
      `房间 id 拼接有歧义：workspace=${input.workspace} kind=${input.kind} id=${input.resourceId}`,
    );
  }
  return roomId;
}
