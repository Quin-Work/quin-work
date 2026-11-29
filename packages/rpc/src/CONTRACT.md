# rpc

仓库的传输层底座（PRD-Quin-Work.md FR-12.5 / 12.12）：二进制序列化、消息通道、服务代理与远端连接抽象。
本包对仓库内其它包**零依赖**，只使用 Node 内置与 TypeScript 工具类型。

## 公开入口

本模块登记两个同源导出的公开入口，跨模块只能从它们进入：

- `packages/rpc/src/contract.ts`：跨模块契约落点（re-export 下列导出面）；
- `packages/rpc/src/index.ts`：包级入口，即 `import ... from "@quin/rpc"` 实际落到的文件。

两者导出同一批符号，区别只在用途：既有调用方继续走包名导入，契约是"外部可以依赖什么"的单一答案。
契约导出面覆盖：

- `buffer.ts`：`VSBuffer`（零拷贝二进制视图）；
- `serialization.ts`：`serialize` / `deserialize`、`BufferReader` / `BufferWriter`；
- `protocol.ts`：`IMessagePassingProtocol`、`SocketProtocol`、`MessagePortProtocol`、`createQueuePair`、`ChunkStream`；
- `channels.ts`：`ChannelServer` / `ChannelClient` / `IChannel` / `IServerChannel`；
- `proxy-channel.ts`：`ProxyChannel.fromService` / `ProxyChannel.toService`；
- `foundation.ts`：`Event` / `Emitter` / `DisposableStore` 等生命周期原语；
- `ipc.ts` / `remote.ts` / `persistent-protocol.ts` / `logging-middleware.ts`：进程与远端连接形态。

## 最小示例

```ts
// 任意参数在二进制边界往返
const writer = new BufferWriter();
serialize(writer, { bytes: new Uint8Array([1, 2]) });
const value = deserialize(new BufferReader(writer.buffer));

// 服务实现 → 通道 → 客户端同类型代理
const [serverProtocol, clientProtocol] = createQueuePair();
const server = new ChannelServer(serverProtocol, "ctx");
const client = new ChannelClient(clientProtocol);
server.registerChannel("counter", ProxyChannel.fromService({ increment: async (n: number) => n + 1 }));
const counter = ProxyChannel.toService<{ increment(n: number): Promise<number> }>(
  client.getChannel("counter"),
);
await counter.increment(1); // 2
```

完整可编译版本见 `contract.example.ts`。

## 关键不变量

- **二进制不降级**：对象里的 `Uint8Array` 经 JSON fallback 后仍是二进制（带私有标记编码），不能被展开成 `{"0":...}`。
- **发送端负责拒绝**：整体不可序列化（函数、Symbol）在 `serialize` 抛错，绝不把 `JSON.parse("")` 的崩溃留给对端。
- **错误透传**：服务端异常经 `PromiseError` 回到调用方，保留 `message` / `name` / `stack` 与 `code`、`kind`、`status` 等字段。
- **生命周期显式**：`ChannelClient.dispose()` 后新调用立即拒绝；挂起的 Promise 以 `ConnectionClosed` 收敛，不悬挂。
- **分帧容错**：`SocketProtocol` 先 peek 整帧再消费，粘包/分片不会让消息永久卡住。

## 边界

- 不做权限、重试、限流与业务路由；这些属于上层（`services` / `client` / `desktop`）。
- 边界由架构治理检查：包名导入（`@quin/rpc`）与相对导入同口径判定，都只能落到上面两个公开入口。
