/**
 * collab 标准调用示例：房间 id 拼装 → 连接加入 → 用 state vector 换增量。
 *
 * 调用方只碰 `contract.ts` 的符号；传输（WebSocket / 本机 IPC / relay）不在这份契约里，
 * 所以示例用注册表直接驱动，和真实服务端走的是同一条帧路径。
 */
import {
  CollabRoomRegistry,
  buildCollabRoomId,
  emptyStateVector,
  parseCollabRoomId,
  syncRequestFrame,
  type CollabConnection,
  type CollabFrame,
} from "./contract.js";

/** workspace 段会被转义；Windows 盘符、带空格的路径都能安全拼进房间 id。 */
export const exampleCollabRoomId = buildCollabRoomId({
  kind: "file",
  resourceId: "src/app.ts",
  workspace: "D:\\projects\\Quin",
});

/** 解析回来必须是逐字段相同的三元组，解不出就是 null（调用方据此拒绝路由）。 */
export function exampleParseRoomId(
  roomId: string,
): { kind: string; resourceId: string; workspace: string } | null {
  return parseCollabRoomId(roomId);
}

/** 加入房间后声明"我什么都没有"，服务端回该房间当前的增量。 */
export async function exampleJoinAndSync(
  registry: CollabRoomRegistry,
  connection: CollabConnection,
): Promise<CollabFrame | null> {
  const joined = await registry.join(exampleCollabRoomId, connection);
  if (!joined.ok) return null;
  const outcome = registry.handleFrame(
    exampleCollabRoomId,
    syncRequestFrame(exampleCollabRoomId, emptyStateVector()),
    connection.id,
  );
  return outcome.kind === "handled" ? (outcome.response ?? null) : null;
}
