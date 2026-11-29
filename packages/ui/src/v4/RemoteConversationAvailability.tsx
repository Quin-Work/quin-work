import { createContext, useContext, type ReactNode } from "react";

/**
 * 远端会话「附件门禁」可用性。
 *
 * 默认 true：本地 workspace、静态回放、以及没有远端语义的宿主都不需要关心连接态，
 * 它们不该被这个上下文挡住。远端目标由 V4ConversationProvider 按 workspace 解析结果
 * （resolution.rpcReady）显式下发 false。
 *
 * 只投影附件/发送这一类写入口径；会话数据、草稿和消息仍由既有 owner 管理，
 * 断连时保留渲染是为了让用户看得见最后的内容，而不是把整块 pane 变成空白。
 */
const RemoteConversationAvailabilityContext = createContext(true);

export function RemoteConversationAvailability({
  available,
  banner,
  children,
}: {
  available: boolean;
  /** 断连等不可用态下展示在内容上方的说明；不传则不占位。 */
  banner?: ReactNode;
  children: ReactNode;
}) {
  return (
    <RemoteConversationAvailabilityContext.Provider value={available}>
      <div className="flex h-full min-h-0 flex-1 flex-col">
        {!available ? banner : null}
        {/* 修复原因：不可用时整棵子树必须挡住指针与焦点，否则用户仍能点到发送按钮，
            点完才收到断连错误（等价于 upstream 的 inert 门禁）。 */}
        <div className="relative flex min-h-0 flex-1 flex-col" inert={!available ? true : undefined}>
          <div className={available ? "contents" : "flex min-h-0 flex-1 flex-col opacity-60"}>
            {children}
          </div>
        </div>
      </div>
    </RemoteConversationAvailabilityContext.Provider>
  );
}

/** 当前子树是否允许向远端会话写入（发送消息、创建会话、修改配置）。 */
export function useRemoteConversationAvailable(): boolean {
  return useContext(RemoteConversationAvailabilityContext);
}
