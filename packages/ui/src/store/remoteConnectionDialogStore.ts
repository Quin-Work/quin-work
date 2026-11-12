import { create } from "zustand";

/**
 * 远程连接对话框的跨层开关。
 *
 * 设置页「远程设备」的新建连接入口需要拉起 Root 里的全局对话框；走 props 传递时，
 * SettingsPage 位于深层条件渲染分支，实测拿不到回调。用一个模块级单例 store 传递意图，
 * 避免依赖宿主组件的参数链路。
 */
export interface RemoteConnectionOpenIntent {
  /** `device-management` 时隐藏步骤条（设置页的设备管理入口）。 */
  completion?: "device-management";
  /** 从设备行「连接」进入时，直接定位到该 profile，而不是让用户重新选一次设备。 */
  preferredProfileId?: string;
}

interface RemoteConnectionDialogStore {
  /** 递增的打开请求计数；Root 监听变化后打开对话框。 */
  openRequest: number;
  /** 打开意图：`device-management` 时隐藏步骤条（设置页的设备管理入口）。 */
  completion: "device-management" | undefined;
  /** 需要预选的连接档案（设备行「连接」）。 */
  preferredProfileId: string | undefined;
  requestOpen(intent?: RemoteConnectionOpenIntent | "device-management"): void;
}

export const useRemoteConnectionDialogStore = create<RemoteConnectionDialogStore>((set) => ({
  openRequest: 0,
  completion: undefined,
  preferredProfileId: undefined,
  requestOpen: (intent) => {
    const normalized: RemoteConnectionOpenIntent =
      typeof intent === "string" ? { completion: intent } : (intent ?? {});
    set((state) => ({
      openRequest: state.openRequest + 1,
      completion: normalized.completion,
      preferredProfileId: normalized.preferredProfileId,
    }));
  },
}));
