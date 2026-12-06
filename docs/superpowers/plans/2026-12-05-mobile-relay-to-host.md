# 手机远控改成「操作桌面 Host」——实现计划（2026-12-05）

> 背景与证据见 `2026-12-03-handoff.md` §九「真机验证发现」。目标：手机 RPC 落到桌面 Host 的 agent，而不是 `@quin/server` 子进程自己 spawn 的 agent。

## 一、现状（实测）

- 手机连 `65408`（桌面 spawn 的 `@quin/server`），server 的 `/ws` 用本地 `ServiceCollection` 提供服务，并靠 `QUIN_AGENT_SERVER_COMMAND` 自起一个 bundled agent。
- 桌面 Host（`packages/desktop/src/host/index.ts`）手里有完整 `ServiceCollection`（`createLocalServices` 返回值），但它没有对外的 RPC 监听；与 main 之间只有 `process.parentPort` 自定义消息。
- `server/src/http.ts` 的 `/ws/host`（capability 鉴权 + `desktop-continuous`）语义是「桌面连入后使用 server 的服务」，方向与需求相反，且桌面从未连接。

## 二、目标架构

```
手机 ──WS /ws──▶ @quin/server（代理通道，无本地 agent）
                      │  ChannelClient
                      ▼
              桌面 Host（ChannelServer，暴露白名单服务 + web-remote-replayable scope）
                      │  同一进程内
                      ▼
                   Host 的 agent / 会话 / 任务服务
```

- Host 起一个 **loopback WS RPC 服务端**，暴露 `ServiceCollection`（仅手机白名单通道），并套用与 server `/ws` 相同的 `web-remote-replayable` 连接 scope。
- server 连上该端点后，把手机 `/ws` 的每个通道注册为**代理**（`ProxyChannel.toService` → `fromService`），不再用本地服务。
- server 的本地 agent spawn（`QUIN_AGENT_SERVER_COMMAND`）保留为「Host 不可用」的降级或直接移除（批 3 决定）。

## 三、批次

### 批 1 · Host 侧 relay 端点（本次先做）

1. 新模块 `packages/desktop/src/host/mobileRelayServer.ts`：
   - `startHostMobileRelay({ services, token, host, port? })` → 用 `ws` + `@quin/rpc` 的 `ChannelServer`/`SocketProtocol` 建服务端（参考 `server/src/http.ts` 的 `wrapWebSocket` + `setupChannelServer`）。
   - 鉴权：握手 URL/首帧校验一次性 token（由 main 下发）。
   - 暴露：遍历 `ServiceCollection`，仅 `WEB_REMOTE_REPLAYABLE_ALLOWED_CHANNELS` 内的通道；`quin-agent` 用 `createQuinAgentConnectionScope(..., { clientMode: "web-remote-replayable", role: "terminal-client" })` 包装。
   - 多客户端串行/并发策略：至少支持 1 个（server 单连接）。
2. `host/index.ts` 在 services 建好后启动，`parentPort.postMessage({ type: "MobileRelayReady", port, token })`。

### 批 2 · server 侧代理

3. `server/src/http.ts` 新增 `POST /api/host-relay`（Bearer `QUIN_SERVER_AUTH_TOKEN`）接收 `{ port, token }`，建立 `ChannelClient`。
4. `setupChannelServer` 增加 `hostProxy?: ChannelClient`：手机 `/ws` 建连时，`registerChannel` 一律注册代理（白名单），无 host 时回落本地集合并保持现有行为。
5. `GET /api/host-relay/status` 供排障。

### 批 3 · main 接线

6. `desktopMobilePairing.ts`：收到 Host 的 `MobileRelayReady` → `POST /api/host-relay`。
7. 视情况移除/降级 `QUIN_AGENT_SERVER_COMMAND`（保留 flag，默认由 host 接管）。

### 批 4 · 验证

8. 单测：Host relay 的 token 拒绝、白名单、agent scope 透传；server 代理的通道转发与无 host 降级。
9. 真机：手机发消息 → 桌面同一 session 的 agent 处理 → PC 与手机双向实时；手机不再触发 `Unknown channel: window-controller`。

## 四、安全

- relay 只监听 `127.0.0.1`；server 与 Host 在同机。
- token 一次性、仅内存；server 校验后再建连接。
- 通道白名单：复用 `WEB_REMOTE_REPLAYABLE_ALLOWED_CHANNELS`（fail-closed）。
- 不新增对外端口。

## 五、风险

- `createQuinAgentConnectionScope` 在多连接下的 dispose 语义（server 断线需释放）。
- 手机侧 `workspace-bridge` 消息仍走 desktop main（`webRemoteControlManager`），本次不动；只改 RPC 数据面。
- 同一 sessionId 被两个 agent 打开的旧风险：Host 接管后自然消失，但 server 本地 agent 若仍启动需在批 3 关掉。
