// cli-session-data 对外契约：v4/storage/sessionData/* 执行面依赖的窄宿主接口。
// 归档会话永久删除（D1）只用到这里三个方法；项目数据 measure/purge（D2）落同一模块时再扩。
import type { SessionStorePort } from "@quin/contracts";
import type { SessionDataFilesPort } from "@quin/adapters/storage";

export interface SessionDeletionHost {
  store: Required<
    Pick<
      SessionStorePort,
      "inspectSessionDeletions" | "beginSessionDeletion" | "completeSessionDeletion"
    >
  >;
  files: SessionDataFilesPort;
  /** 本进程里这条会话是否还有阻塞工作（排队命令 / 待应答交互 / 运行中的轮）。 */
  busy(id: string): boolean;
  /** 会话记录是否仍在本进程的 sessions 表里；used 判定「登记在场但已卸载」。 */
  loaded?(id: string): boolean;
  /** 卸载运行时；删除成功前不发布 session.removed —— 会话仍是存活事实。 */
  release(id: string): Promise<void>;
  /** 从本进程所有 sessions-index 投影中移除；会话未加载时也要做，防止下次快照复活。 */
  forget(id: string): void;
}
