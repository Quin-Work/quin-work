# client

渲染进程侧的连接与代理层（PRD-Quin-Work.md FR-12.5 / 12.12）：把宿主或远端 Host 暴露的服务
接成类型安全的可调用对象。依赖 `@quin/rpc`、`@quin/services`、`@quin/shared`。

## 公开入口

跨模块只从 `packages/client/src/contract.ts` 进入（包级入口 `index.ts` 服务既有调用方）：

- `messageport.ts`：`createMessagePortServiceConnection(port)`、`connectViaMessagePort(port)`、
  `MessagePortServiceConnection`；
- `websocket.ts`：`connectViaWebSocket(url, options)`、`connectViaProtocol(protocol)`、
  `WebSocketConnectionCloseEvent`；
- `remoteServiceAccess.ts`：`RemoteServiceAccess`（实现 `IServiceAccessor`，每个服务一个 getter）。

## 最小示例

```ts
// 桌面：utilityProcess / 远端代理通过 MessagePort 暴露 ChannelServer
const connection = createMessagePortServiceConnection(port);
const info = await connection.services.systemService.info();

// 换代 / 页面卸载：必须 dispose，否则旧 attachment 上的挂起 RPC 不会 settle
connection.dispose();
```

```ts
// Web：WebSocket 打开后接成同一份服务访问面
const services = await connectViaWebSocket("ws://127.0.0.1:PORT");
```

完整可编译版本见 `contract.example.ts`。

## 关键不变量

- **生命周期显式**：`dispose` 同时释放 `ChannelClient` 与底层 port；重复调用不抛错；
  dispose 之后的新调用立即以 `ChannelClient is disposed` 拒绝。
- **错误透传**：宿主侧异常原样回到渲染进程（`message` / `name` / `code` 等字段），不吞掉。
- **传输无关**：`MessagePort`、`WebSocket`、内存队列都走同一个 `RemoteServiceAccess`；
  新增服务只需在 getter 列表里加一行，不改调用方。
- **不伪造状态**：本层只做连接与代理，不缓存服务结果；可选服务（如 `auditLogService`）在旧宿主下为
  `undefined`，由 UI 明确降级，不做兜底假数据。

## 边界

- 不实现服务语义、不做权限判断与重试策略（属于 `services` / 宿主）。
- 不直接触达文件系统或数据库；所有副作用都经 RPC 频道。
