import type { EditorInfo, OpenInEditorRemoteTarget } from "@quin/shared";
import type { IDisposable } from "@quin/rpc";
import type { CodeViewerSource } from "@/lib/codeViewer.js";
import type { WorkspaceFileGitStatus, WorkspaceFileTreeRow } from "@/workspace-file-tree/model.js";

export interface WorkspaceFileTreeProps {
  workspacePath: string;
  workspaceName?: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  revealPath?: string;
  temporaryExternalDirectory?: boolean;
  canOpenLocalFileManager?: boolean;
  /** 侧栏内浮层显示返回入口；作为右侧面板 tab 时由 tab 关闭按钮承担，隐藏该行。 */
  showBackButton?: boolean;
  /** 右侧面板 tab 形态：顶部显示「收起文件导航」按钮 + 分隔线 + 文件标题。 */
  sidePaneHeader?: boolean;
  activePreviewPath?: string | null;
  onClose: () => void;
  onOpenBrowserUrl?: (url: string) => void;
  onOpenPreview?: (source: CodeViewerSource) => void;
}

export interface WorkspaceFileTreeWatcherRegistration {
  id: string;
  subscription: IDisposable;
  unwatch: () => Promise<void>;
}

export interface WorkspaceFileTreeStickyFolderItem {
  row: WorkspaceFileTreeRow;
  index: number;
}

export interface WorkspaceFileTreeContextMenuLabels {
  addToChat: string;
  copyAbsolutePath: string;
  copyRelativePath: string;
  open: string;
  openInBrowser: string;
  openFailed: string;
  openWith: string;
  reveal: string;
}

export interface WorkspaceFileTreeEditorState {
  canOpenLocalFileManager: boolean;
  installedEditors: EditorInfo[];
  isRemoteWorkspaceFileTree: boolean;
  remoteTarget?: OpenInEditorRemoteTarget;
  /** 用户偏好：单击本地 .html 文件时进内置浏览器，而不是源码预览 */
  htmlClickOpensBrowser?: boolean;
}

export type WorkspaceFileGitStatusLabels = Record<WorkspaceFileGitStatus, string>;
