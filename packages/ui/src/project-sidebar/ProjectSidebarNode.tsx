import { memo } from "react";
import { shallow } from "zustand/shallow";
import type {
  IProjectService,
  IRemoteProjectService,
  ProjectRowAction,
  ProjectSidebarProps,
  VirtualProject,
} from "@/project-sidebar/contract.js";
import { ProjectNode } from "@/project-sidebar/ProjectNode.js";
import type { ProjectNodeProps } from "@/project-sidebar/ProjectNodeContent.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";

export function runProjectAction(body: () => Promise<void>) {
  void body().catch((cause) => {
    logger.error("[project-sidebar] 操作失败", cause);
    toast(String(cause));
  });
}

type Props = Pick<
  ProjectNodeProps,
  | "project"
  | "remoteHost"
  | "deviceLabel"
  | "diagnostics"
  | "expanded"
  | "hasUnread"
  | "availability"
  | "tasks"
  | "onSelect"
  | "refresh"
> &
  Pick<ProjectSidebarProps, "isDesktop" | "isWebRemoteControl" | "onCreateTask"> & {
    /** 单机版没有远端重连；保留可选签名给共用调用点，未注入时不显示连接动作。 */
    onReconnectRemoteWorkspace?: (workspaceKey: string) => Promise<void>;
    service?: IProjectService;
    remoteService?: IRemoteProjectService;
    onExpandedChange(project: VirtualProject, expanded: boolean): void;
    onEdit(value: { project: VirtualProject }): void;
    onViewFiles(project: VirtualProject, rootPath: string): Promise<void>;
    remoteActions(project: VirtualProject): ProjectRowAction[];
  };

// Bug 根因：任务活动每秒更新目录，父组件随之重建所有项目的菜单与回调，穿透内容层 memo。
// 按项目隔离装配；数组只比较元素与顺序，其余属性完整比较，真实状态和回调变化仍需更新。
export const ProjectSidebarNode = memo(
  function ProjectSidebarNode({
    project,
    remoteHost,
    service,
    remoteService: _remoteService,
    isDesktop: _isDesktop,
    isWebRemoteControl: _isWebRemoteControl,
    onCreateTask,
    onReconnectRemoteWorkspace: _onReconnectRemoteWorkspace,
    onExpandedChange,
    onEdit,
    onViewFiles,
    remoteActions,
    ...display
  }: Props) {
    const { intl } = useQuinIntl();
    const confirm = useConfirmDialog();
    const msg = (id: string) => intl.formatMessage({ id: `project.${id}` });
    const { refresh } = display;
    return (
      <ProjectNode
        {...display}
        project={project}
        remoteHost={remoteHost}
        additionalActions={[
          ...remoteActions(project),
        ]}
        onExpandedChange={(expanded) => onExpandedChange(project, expanded)}
        onCreate={() =>
          runProjectAction(async () => {
            // 项目行「新建任务」就是草稿归属的交付点：同 cwd 可属于多个项目，
            // 必须由用户点的这一行决定归属，不能留给后续按目录猜测。
            onCreateTask({ projectId: project.id });
          })
        }
        onEdit={() => onEdit({ project })}
        onViewFiles={(rootPath) => runProjectAction(() => onViewFiles(project, rootPath))}
        onDelete={() =>
          runProjectAction(async () => {
            await service!.deleteProject(project.id, project.hostId);
            await refresh();
          })
        }
        onPin={() =>
          runProjectAction(async () => {
            await service!.saveProject({
              id: project.id,
              hostId: project.hostId,
              pinned: !project.pinned,
            });
            await refresh();
          })
        }
        onMove={(task) =>
          runProjectAction(async () => {
            if (!service) return;
            try {
              await service.moveTask({ task, projectId: project.id, hostId: project.hostId });
            } catch (cause) {
              if (
                project.hostId !== "local" ||
                !String(cause).includes("project.root-confirmation-required")
              )
                throw cause;
              if (!(await confirm({ title: msg("addFolder"), description: task.workspacePath })))
                return;
              await service.moveTask({
                task,
                projectId: project.id,
                hostId: project.hostId,
                addMissingRoot: true,
              });
            }
            await refresh();
          })
        }
      />
    );
  },
  (previous, next) => {
    const { tasks: previousTasks, ...previousProps } = previous;
    const { tasks: nextTasks, ...nextProps } = next;
    return shallow(previousProps, nextProps) && shallow(previousTasks, nextTasks);
  },
);
