# collab

CRDT 协同引擎（PRD-Quin-Work.md FR-5）：房间标识、线协议帧、Yjs 房间服务端语义、
客户端与磁盘单一序列化器。包内只依赖 `yjs` / `y-protocols` / `lib0` / `zod`，不依赖本仓库其它包。

## 公开入口

跨模块只从 `packages/collab/src/contract.ts` 进入（子路径导出 `@quin/collab/room` 等仍服务既有调用方）：

- 房间标识：`collabRoomIdSchema`、`COLLAB_ROOM_KINDS`、`buildCollabRoomId`、`parseCollabRoomId`；
- 线协议：`COLLAB_PROTOCOL_VERSION`、`collabFrameSchema`、`parseCollabFrame`、`encodeCollabFrame`、
  `updateFrame` / `syncRequestFrame` / `syncResponseFrame` / `awarenessFrame`、`toBase64` / `fromBase64`；
- 房间：`CollabRoom`、`PEER_STALE_AFTER_MS`、`readAwarenessClientIds`；
- 服务端：`CollabRoomRegistry`、`emptyStateVector`、`broadcastTargets`、`CollabConnection`；
- 客户端与持久化：`CollabClient`、`defaultCollabSocketFactory`、`CollabDiskSerializer`、`describeSnapshot`。

## 最小示例

```ts
const roomId = buildCollabRoomId({
  kind: "file",
  resourceId: "src/app.ts",
  workspace: "D:\\projects\\Quin", // workspace 段会被 encodeURIComponent 转义
});

const registry = new CollabRoomRegistry();
const joined = await registry.join(roomId, { id: "c1", userId: "alice" });
// joined.ok === true 时 joined.response 是该房间的 sync-response（冷启动对齐）

const outcome = registry.handleFrame(roomId, syncRequestFrame(roomId, emptyStateVector()), "c1");
// outcome.kind === "handled"，outcome.response 只含对方缺的增量
```

完整可编译版本见 `contract.example.ts`。

## 关键不变量

- **房间 id 单向可解**：格式 `<转义 workspace>:<kind>:<id>`；解析从左切，id 段可含冒号
  （Windows 路径）；转义坏掉、kind 未知、id 为空一律返回 `null`，不猜 workspace。
- **构造即自证**：`buildCollabRoomId` 拼完立刻解析回读，逐字段不一致就抛错。
- **非法帧不进房间**：`parseCollabFrame` 严格校验（含 base64 上限）；脏帧污染会让所有人收敛到同一个错文档。
- **广播不回发**：`handleFrame` 的 `update` / `sync-response` 先应用到权威副本，再交给调用方广播给他人。
- **过期即离线**：awareness 没有 TTL，`peers` 按**帧到达时间**过滤超过 `PEER_STALE_AFTER_MS` 的 peer。
- **回收有界**：房间数、每房连接数有硬上限；没人且超过 TTL、不被 `keepAlive` 保活的房间在 `sweep` 中回收，
  回收前做最后一次落盘。
- **磁盘只有一个写者**：`CollabDiskSerializer` 由服务端持有，房间本身不写文件。

## 边界

- 不校验权限与共享档位（属于上层）；不缓存"最近的帧"（Yjs state vector 已够）。
- `CollabClient` 只负责连接与重连，不解释文档内容。
