// 项目行菜单的 worktree 管理入口 + 对应弹窗（docs/git/worktree.md §3.6）。
// 抽成 hook 是为了让 ProjectNodeContent 保持聚焦：菜单项与弹窗共享同一个开关状态。
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { FolderGit2 } from "lucide-react";
import type { ProjectRowAction } from "@/project-sidebar/contract.js";
import {
  ManagedWorktreesDialog,
  type ManagedWorktreesDialogTask,
} from "@/project-sidebar/ManagedWorktreesDialog.js";
import { useManagedWorktreeService } from "@/project-sidebar/useManagedWorktrees.js";

export function useProjectWorktreesEntry({
  projectId,
  projectName,
  label,
  onSelectTask,
}: {
  projectId: string;
  projectName: string;
  label: string;
  onSelectTask?: (task: ManagedWorktreesDialogTask) => void;
}): { menuAction: ProjectRowAction | null; dialog: ReactNode } {
  // worktree 只在本机 Host 存在：没有服务的壳（手机、旧 Host）不显示入口。
  const service = useManagedWorktreeService();
  const [open, setOpen] = useState(false);
  const menuAction = useMemo<ProjectRowAction | null>(
    () =>
      service
        ? { id: "worktrees", label, icon: FolderGit2, run: () => setOpen(true) }
        : null,
    [label, service],
  );
  const handleOpenChange = useCallback((next: boolean) => setOpen(next), []);
  const dialog = (
    <ManagedWorktreesDialog
      projectId={projectId}
      projectName={projectName}
      open={open}
      onOpenChange={handleOpenChange}
      onSelectTask={onSelectTask}
    />
  );
  return { menuAction, dialog };
}
