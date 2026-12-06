// 上游 a4b44451 packages/web/src/web-remote-control/app/webRemoteControlWorkspaceBridgeSession.ts
//
// Quin 适配点（client/rpc 的 v4 能力缺口，不是本模块的语义选择）：
//   1. 上游 `connectViaProtocol(protocol, { windowProjectDirectory, signal })` 的第二参数
//      Quin 还没有：`@quin/client` 的 `connectViaProtocol` 只接收 protocol，`@quin/rpc` 也没有
//      v4 的 window-project-directory service。这里退回单参调用，能力校验改为运行期探测
//      （服务不存在即视为 unsupported），这样第 3 批接线时调用方签名与上游保持 1:1。
//   2. 上游用 `relayProtocol.signal` 把在途 RPC 绑到 adapter 生命周期；Quin 的 adapter 没有
//      对外暴露 signal。本文件保留可用的那部分：abort/degraded 时一律 `relayProtocol.dispose()`，
//      由 adapter 自己终结帧；待 client 补齐 signal 后再改成透传。
//   3. 上游注释里的 REMOTE_WORKSPACE_DISCONNECTED 错误码带产品前缀，按品牌改为 QUIN_*。
import type {
  WebRemoteControlExternalWorkspaceBridge,
  WebRemoteControlWorkspaceBridge,
} from "@quin/shared";
import {
  connectViaProtocol,
  type AcknowledgedWebRemoteControlRelayProtocolAdapter,
} from "@quin/client";
import {
  bindRemoteWorkspaceIdentity,
  bindRemoteWorkspacePath,
  getRemoteWorkspaceSession,
  registerRemoteWorkspaceSession,
  unregisterRemoteWorkspaceSession,
  type RemoteWorkspaceSession,
} from "@quin/ui/remote-workspace-session-store";

/** v4 的 window-project-directory 服务形状；@quin/client 尚未提供，只用于运行期探测。 */
interface WindowProjectDirectoryCapabilityCarrier {
  windowProjectDirectory?: {
    changesService: {
      getCapabilities(): Promise<{ version?: number } | null | undefined>;
    };
  };
}

type WebRemoteControlBridgeWithRemoteSession =
  | WebRemoteControlExternalWorkspaceBridge
  | WebRemoteControlWorkspaceBridge;

export interface WebRemoteControlWorkspaceBridgeServiceRegistration {
  dispose: () => void;
}

export function replayWebRemoteControlWorkspaceBridgeFrames(params: {
  activeRelayProtocol?: AcknowledgedWebRemoteControlRelayProtocolAdapter;
  pendingRelayProtocol?: AcknowledgedWebRemoteControlRelayProtocolAdapter;
}): void {
  // 能力校验未完成时新 bridge 仍是 pending；只重放 active 会让丢帧请求一直等到降级。
  // 先恢复 pending，避免旧 active 已降级时阻断新 bridge；重放仍由各自 adapter 去重和限时。
  params.pendingRelayProtocol?.replayUnacknowledged();
  if (params.activeRelayProtocol?.isDegraded()) return;
  // same-socket matched 也可能只丢了上一批 data/ACK；沿原序号去重和原始 45 秒期限重放。
  params.activeRelayProtocol?.replayUnacknowledged();
}

/** 先接入待就绪 bridge 的收帧路径，验证能力后才由调用者发布服务。 */
export async function connectWebRemoteControlWorkspaceBridgeServices(params: {
  relayProtocol: AcknowledgedWebRemoteControlRelayProtocolAdapter;
  windowProjectDirectory: boolean;
  activateTransport(): () => void;
  isCurrent(): boolean;
  signal?: AbortSignal;
}) {
  const superseded = () => new Error("Workspace bridge request was superseded.");
  if (params.signal?.aborted || !params.isCurrent()) {
    params.relayProtocol.dispose();
    throw superseded();
  }
  const releaseTransport = params.activateTransport();
  let interrupt!: (error: Error) => void;
  const interrupted = new Promise<never>((_, reject) => {
    interrupt = reject;
  });
  const onAbort = () => interrupt(superseded());
  params.signal?.addEventListener("abort", onAbort, { once: true });
  const degraded = params.relayProtocol.onDegraded(() =>
    interrupt(new Error("Workspace bridge degraded before directory readiness.")),
  );
  try {
    // TODO(切换入口前)：`@quin/client` 补齐 connectViaProtocol 的 { windowProjectDirectory, signal }
    // 之后，这里改回上游的双参调用，删掉下面这段运行期探测与 `as unknown` 造型。
    const services = connectViaProtocol(params.relayProtocol.protocol);
    // 事件监听没有就绪回包。若先等待 RPC 再接入收帧，回复会落到旧 bridge 而永久等待。
    // 新导航或连接终止同时取消等待，迟到回复不能复活旧服务，也不回落 Source 目录。
    const capabilityService = params.windowProjectDirectory
      ? (services as unknown as WindowProjectDirectoryCapabilityCarrier).windowProjectDirectory
      : undefined;
    const capability = params.windowProjectDirectory
      ? capabilityService
        ? capabilityService.changesService.getCapabilities().then((result) => {
            if (result?.version !== 1) throw new Error("window-project-directory.unsupported");
          })
        : // 当前 client 还没有该服务：声明需要它却没拿到，必须按 unsupported 失败，
          // 不能静默回落到 Source 目录（上游语义：能力校验未通过就不发布服务）。
          Promise.reject(new Error("window-project-directory.unsupported"))
      : Promise.resolve();
    await Promise.race([capability, interrupted]);
    if (!params.isCurrent() || params.signal?.aborted) throw superseded();
    return services;
  } catch (error) {
    releaseTransport();
    params.relayProtocol.dispose();
    throw error;
  } finally {
    params.signal?.removeEventListener("abort", onAbort);
    degraded.dispose();
  }
}

export function registerWebRemoteControlWorkspaceBridgeServices(params: {
  bridge: WebRemoteControlBridgeWithRemoteSession;
  services: RemoteWorkspaceSession["services"];
}): WebRemoteControlWorkspaceBridgeServiceRegistration {
  const { bridge, services } = params;
  if (bridge.kind !== "remote") {
    return { dispose: () => {} };
  }

  // Bugfix: 手机 web relay 的远程 bridge 已经连上 host，但之前没有写入 remote session store。
  // 这会让 hooks 按 workspaceIdentity 解析不到 session，转而走断连代理并报 QUIN_REMOTE_WORKSPACE_DISCONNECTED。
  registerRemoteWorkspaceSession({
    sessionId: bridge.remoteSessionId,
    services,
  });
  bindRemoteWorkspaceIdentity(bridge.workspaceIdentity, bridge.remoteSessionId);
  bindRemoteWorkspacePath(bridge.workspacePath, bridge.remoteSessionId);

  return {
    dispose: () => {
      // Bugfix: 手机硬恢复会为同一个 SSH session 重新创建 bridge，remoteSessionId 可能不变。
      // 旧 bridge 的 dispose 晚于新 bridge 注册时，不能只按 sessionId 清理，否则会把新 services
      // 和 identity/path 映射删掉，hooks 随后会误判为 QUIN_REMOTE_WORKSPACE_DISCONNECTED。
      if (getRemoteWorkspaceSession(bridge.remoteSessionId)?.services !== services) {
        return;
      }
      unregisterRemoteWorkspaceSession(bridge.remoteSessionId);
    },
  };
}
