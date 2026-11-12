import type { WindowHostAttachmentScope } from "@quin/shared";
import type { QuinAgentV4ClientMode } from "@quin/services";

/**
 * 已审阅的 attachment scope 种类白名单。
 *
 * fail-closed：新增 scope 必须先在 shared 的 schema 与本集合同步登记，
 * 否则 attach 直接拒绝，不会被当作 remote 分支处理。
 */
const KNOWN_ATTACHMENT_SCOPE_KINDS = new Set<WindowHostAttachmentScope["kind"]>([
  "local",
  "source-settings",
  "remote",
]);

/** 唯一受信任、可挂载高权限 scope 的 attachment 来源。 */
const DESKTOP_CLIENT_MODE = "desktop-continuous" satisfies QuinAgentV4ClientMode;

export interface WindowHostAttachmentPort {
  once(event: "close", listener: () => void): unknown;
}

export interface WindowHostAttachmentHandle {
  dispose(): void;
}

export interface WindowHostResolvedAttachmentScope<TServices, TCapabilities = never> {
  services: TServices;
  generation: number;
  capabilities?: TCapabilities;
}

export interface WindowHostExposeAttachmentParams<TServices, TPort, TCapabilities = never> {
  requestId: string;
  attachmentId: string;
  clientMode: QuinAgentV4ClientMode;
  scope: WindowHostAttachmentScope;
  terminalOwnerId?: string;
  services: TServices;
  generation: number;
  capabilities?: TCapabilities;
  port: TPort;
}

interface TrackedAttachment<TServices, TPort, TCapabilities = never> {
  params: WindowHostExposeAttachmentParams<TServices, TPort, TCapabilities>;
  handle: WindowHostAttachmentHandle;
  disposed: boolean;
}

export function createWindowHostAttachmentRegistry<
  TServices,
  TPort extends WindowHostAttachmentPort,
  TCapabilities = never,
>(options: {
  resolveScope: (
    scope: WindowHostAttachmentScope,
  ) => WindowHostResolvedAttachmentScope<TServices, TCapabilities>;
  expose: (
    params: WindowHostExposeAttachmentParams<TServices, TPort, TCapabilities>,
  ) => WindowHostAttachmentHandle;
}) {
  const attachments = new Map<string, TrackedAttachment<TServices, TPort, TCapabilities>>();

  function disposeTracked(tracked: TrackedAttachment<TServices, TPort, TCapabilities>): void {
    if (tracked.disposed) {
      return;
    }
    tracked.disposed = true;
    tracked.handle.dispose();
  }

  function attach(params: {
    requestId: string;
    attachmentId: string;
    clientMode: QuinAgentV4ClientMode;
    scope: WindowHostAttachmentScope;
    terminalOwnerId?: string;
    port: TPort;
  }): void {
    // fail-closed：只接受 schema 审阅过的 scope 种类；未来新增或运行期无法识别的
    // scope 一律在进入 resolveScope 之前拒绝，避免未审阅的服务集合被暴露。
    if (!KNOWN_ATTACHMENT_SCOPE_KINDS.has(params.scope.kind)) {
      throw new Error(`Unknown attachment scope: ${String(params.scope.kind)}`);
    }
    // 源设备配置读写只允许桌面控制端：手机拿到该 attachment 等于拿到目标设备的设置写入面。
    // fail-closed：来源不是明确识别的桌面模式时一律拒绝，而不是只挡 web-remote-replayable。
    if (params.scope.kind === "source-settings" && params.clientMode !== DESKTOP_CLIENT_MODE) {
      throw new Error("Source settings attachments are Desktop-only");
    }
    // scope 必须先由 Host registry 验证；验证失败时不能影响同 attachmentId 的现有端口。
    const resolved = options.resolveScope(params.scope);
    const exposedParams: WindowHostExposeAttachmentParams<TServices, TPort, TCapabilities> = {
      ...params,
      services: resolved.services,
      generation: resolved.generation,
      ...(resolved.capabilities !== undefined ? { capabilities: resolved.capabilities } : {}),
    };
    const handle = options.expose(exposedParams);
    const tracked: TrackedAttachment<TServices, TPort, TCapabilities> = {
      params: exposedParams,
      handle,
      disposed: false,
    };
    const previous = attachments.get(params.attachmentId);
    attachments.set(params.attachmentId, tracked);
    if (previous) {
      disposeTracked(previous);
    }
    params.port.once("close", () => {
      if (attachments.get(params.attachmentId) !== tracked) {
        return;
      }
      attachments.delete(params.attachmentId);
      disposeTracked(tracked);
    });
  }

  function detach(attachmentId: string): void {
    const tracked = attachments.get(attachmentId);
    if (!tracked) {
      return;
    }
    attachments.delete(attachmentId);
    disposeTracked(tracked);
  }

  function detachStaleRemoteSessionAttachments(
    remoteSessionId: string,
    currentGeneration: number,
  ): void {
    for (const [attachmentId, tracked] of attachments) {
      if (
        tracked.params.scope.kind !== "remote" ||
        tracked.params.scope.remoteSessionId !== remoteSessionId ||
        tracked.params.generation === currentGeneration
      ) {
        continue;
      }
      attachments.delete(attachmentId);
      disposeTracked(tracked);
    }
  }

  function detachRemoteSessionAttachments(remoteSessionId: string): void {
    for (const [attachmentId, tracked] of attachments) {
      if (
        tracked.params.scope.kind !== "remote" ||
        tracked.params.scope.remoteSessionId !== remoteSessionId
      ) {
        continue;
      }
      attachments.delete(attachmentId);
      disposeTracked(tracked);
    }
  }

  /** 设备断开/移除时回收它的配置 attachment，避免旧世代继续读写目标端设置。 */
  function detachSourceSettingsAttachments(sourceServerId: string): void {
    for (const [attachmentId, tracked] of attachments) {
      if (
        tracked.params.scope.kind !== "source-settings" ||
        tracked.params.scope.sourceServerId !== sourceServerId
      ) {
        continue;
      }
      attachments.delete(attachmentId);
      disposeTracked(tracked);
    }
  }

  return {
    attach,
    detach,
    detachRemoteSessionAttachments,
    detachSourceSettingsAttachments,
    detachStaleRemoteSessionAttachments,
    size: () => attachments.size,
    list: () =>
      Array.from(attachments.values(), (tracked) => ({
        requestId: tracked.params.requestId,
        attachmentId: tracked.params.attachmentId,
        clientMode: tracked.params.clientMode,
        scope: tracked.params.scope,
        generation: tracked.params.generation,
      })),
    dispose(): void {
      for (const tracked of attachments.values()) {
        disposeTracked(tracked);
      }
      attachments.clear();
    },
  };
}
