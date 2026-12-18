import type { LucideIcon } from "lucide-react";

/** 起始页内置工具入口：由宿主按当前模式/任务能力决定，模块不持有标签 registry。 */
export interface NewTabTool {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  onOpen: () => void;
}

export interface NewTabLauncherProps {
  tools: NewTabTool[];
  workspacePath: string;
  workspaceIdentity?: string;
  workspaceKey: string;
  remoteSessionId?: string;
  ownerTaskId?: string | null;
  supportsBrowser: boolean;
  onOpenBrowserUrl: (url: string) => void;
  onOpenFile: (path: string) => void;
}
