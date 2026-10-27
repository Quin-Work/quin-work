import { readSafeLocalStorage, writeSafeLocalStorage } from "@/lib/browserEnvironment.js";

/**
 * 文件面板导航显隐偏好。
 *
 * 原因：显隐原本由每个文件面板（每个 Tab）自己的 useState 持有，新 Tab 或 App 重启会再次默认展开；
 * 这里按 workspace 收敛为一份持久化偏好，缺席时由调用方视为默认展开。
 */
export const FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY =
  "quin-file-manager-navigation-preferences";

export interface FileManagerNavPreferenceState {
  /** 各 workspace 的文件导航显隐偏好；缺席时默认展开。 */
  fileManagerNavigationOpenByWorkspace: Record<string, boolean>;
  setFileManagerNavigationOpen: (workspaceKey: string, open: boolean) => void;
}

type FileManagerNavPreferenceUpdater = (
  updater: (state: FileManagerNavPreferenceState) => Partial<FileManagerNavPreferenceState>,
) => void;

/** 读取按 workspace 记录的导航显隐偏好；数据损坏或非法时回退为空表。 */
export function loadFileManagerNavigationPreferences(): Record<string, boolean> {
  try {
    const raw = readSafeLocalStorage(FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, boolean] =>
          entry[0].trim().length > 0 && typeof entry[1] === "boolean",
      ),
    );
  } catch {
    return {};
  }
}

function saveFileManagerNavigationPreferences(preferences: Record<string, boolean>): void {
  writeSafeLocalStorage(
    FILE_MANAGER_NAVIGATION_PREFERENCES_STORAGE_KEY,
    JSON.stringify(preferences),
  );
}

/**
 * 构造导航显隐偏好 slice：读取本地持久化并给出按 workspace 写入的 action。
 * 写入失败由浏览器存储封装兜底，不影响内存态。
 */
export function createFileManagerNavPreferenceState(
  writeState: FileManagerNavPreferenceUpdater,
): FileManagerNavPreferenceState {
  return {
    fileManagerNavigationOpenByWorkspace: loadFileManagerNavigationPreferences(),
    setFileManagerNavigationOpen: (workspaceKey, open) => {
      const normalizedWorkspaceKey = workspaceKey.trim();
      if (!normalizedWorkspaceKey) {
        return;
      }
      writeState((state) => {
        const next = {
          ...state.fileManagerNavigationOpenByWorkspace,
          [normalizedWorkspaceKey]: open,
        };
        saveFileManagerNavigationPreferences(next);
        return { fileManagerNavigationOpenByWorkspace: next };
      });
    },
  };
}
