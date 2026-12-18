import { getSidePaneTabTitle } from "@/app-shell/SidePaneTabTrigger.js";
import type { WorkspaceSidePaneTab } from "@/lib/workspaceSidePane.js";

export interface SidePaneTabPresentationLabels {
  browserTitle: string;
  reviewTitle: string;
  codeViewerTitle: string;
  treemappingTitle: string;
  whiteboardTitle: string;
  canvasTitle: string;
  auditTitle: string;
  modelTrajectoryTitle: string;
  developerToolsTitle: string;
  browserPermissionsTitle: string;
  terminalTitle: string;
  subagentTypeLabel: string;
  subagentDirectoryTitle: string;
  selectionChatTitle: string;
  planTitle: string;
  workflowRunTitle: string;
  workflowDirectoryTitle: string;
  workflowActorTitle: string;
  workflowScriptTitle: string;
  workflowArtifactTitle: string;
  attachmentPreviewTitle: string;
  /** 起始页标签标题（搜索 + 工具入口 + 最近访问）。 */
  newTabTitle?: string;
  workspaceFileTreeTitle: string;
  /** 扩展日志标签（docs/plugins/extension-host.md §16.8）。 */
  extensionLogsTitle: string;
  /** 扩展视图标签的兜底标题（视图标题为空时用）。 */
  extensionViewTitle: string;
  /** 当前界面语言：扩展视图标题按它取。 */
  locale?: string;
}

export function getSidePaneTabSearchHint(tab: WorkspaceSidePaneTab): string {
  if (tab.type === "plan-detail") {
    return `${tab.parentSessionId} ${tab.toolCallId} plan ExitPlanMode`;
  }
  if (tab.type === "plugin-ui") {
    return `${tab.title} ${tab.pluginId} ${tab.toolCallId ?? tab.surfaceId ?? ""} plugin ui`;
  }
  if (tab.type === "extension-view") {
    // 标题的各语言写法都进搜索面。
    const titles = typeof tab.title === "string" ? [tab.title] : Object.values(tab.title);
    return `${titles.join(" ")} ${tab.viewId} extension view`;
  }
  if (tab.type === "extension-logs") return "extension logs console output";
  if (tab.type === "workflow-run") {
    return `${tab.workflowName ?? ""} ${tab.runId} ${tab.toolCallId} ${tab.parentSessionId} workflow run CreateWorkflow AmendWorkflow`;
  }
  if (tab.type === "workflow-directory") {
    return `${tab.parentSessionId} workflow runs directory history ended`;
  }
  if (tab.type === "workflow-actor-session") {
    // 会话 id 也进搜索面：排查时手里往往只有它（日志与 journal 都记它）。
    return `${tab.actorName ?? ""} ${tab.siteId}@${tab.ordinal} ${tab.actorSessionId ?? ""} ${tab.runId} ${tab.parentSessionId} workflow subagent actor transcript`;
  }
  if (tab.type === "workflow-workspace") {
    return `${tab.workflowName ?? ""} ${tab.runId} ${tab.toolCallId} ${tab.parentSessionId} workflow script steps workspace transcript files git run`;
  }
  if (tab.type === "workflow-artifact") {
    // 产物 id 是脚本里写死的字面量，用户与排查者手里往往就是它。
    return `${tab.title ?? ""} ${tab.artifactId} ${tab.runId} ${tab.parentSessionId} workflow artifact deliverable`;
  }
  if (tab.type === "selection-side-chat") {
    return `${tab.parentSessionId} ${tab.childSessionId} ${tab.ordinal} selection side chat`;
  }
  if (tab.type === "subagent-session") {
    return `${tab.title ?? ""} ${tab.subagentType} ${tab.parentSessionId} ${tab.childSessionId}`;
  }
  if (tab.type === "subagent-directory") {
    return `${tab.rootSessionId} ${tab.parentSessionId} subagent directory`;
  }
  if (tab.type === "browser-permissions") return `${tab.origin} permissions settings`;
  if (tab.type === "browser") return tab.initialUrl ?? "";
  if (tab.type === "browser-use") {
    return `${tab.title ?? ""} ${tab.sessionId} browser use`;
  }
  if (tab.type === "git") return "git diff";
  if (tab.type === "treemapping") return "file activity diff map treemapping";
  if (tab.type === "whiteboard") return `${tab.title} whiteboard canvas draw sketch`;
  if (tab.type === "canvas") return `${tab.title} canvas artifacts layout zoom align`;
  if (tab.type === "audit") return `${tab.title} audit log security events`;
  if (tab.type === "model-trajectory") {
    return `${tab.title ?? ""} ${tab.taskId} model trajectory call io`;
  }
  if (tab.type === "developer-tools") {
    return "developer tools token debug network status request response headers";
  }
  if (tab.type === "terminal" || tab.type === "bash-output")
    return `${tab.title} terminal shell command`;
  if (tab.type === "workspace-file-tree") {
    // 路径也进搜索面：多个文件树 tab 常常只有被浏览的目录不同。
    return `${tab.title ?? ""} ${tab.workspacePath} ${tab.workspaceIdentity ?? ""} workspace files directory tree`;
  }
  if (tab.type === "attachment-preview") {
    return `${tab.filename} ${tab.mediaType} attachment preview`;
  }
  if (tab.type === "new-tab") return "new tab launcher";
  // 兜底只可能是 code-viewer（其它类型上面都已返回）；写成显式判断，
  // 新增 tab 类型时编译器会在这里提醒，而不是让 `tab.source` 读到 undefined。
  return tab.type === "code-viewer" ? (tab.source.path ?? tab.source.title) : "";
}

export function getLocalizedSidePaneTabTitle(
  tab: WorkspaceSidePaneTab,
  labels: SidePaneTabPresentationLabels,
): string {
  return getSidePaneTabTitle(tab, (descriptor) => {
    const titleByMessageId: Record<string, string> = {
      "browser.title": labels.browserTitle,
      "browser.permission.settings": labels.browserPermissionsTitle,
      "sidePane.review": labels.reviewTitle,
      // 起始页 tab 的标题由 getSidePaneTabTitle 返回 message id，这里必须显式映射，
      // 否则总览/搜索面板会直接显示字面量 `sidePane.newTab`（与上游同款兜底）。
      "sidePane.newTab": labels.newTabTitle ?? "New tab",
      "codeViewer.title": labels.codeViewerTitle,
      "treemapping.title": labels.treemappingTitle,
      "whiteboard.title": labels.whiteboardTitle,
      "canvas.title": labels.canvasTitle,
      "audit.title": labels.auditTitle,
      "modelTrajectory.title": labels.modelTrajectoryTitle,
      "developerTools.title": labels.developerToolsTitle,
      "terminal.title": labels.terminalTitle,
      "sidePane.subagent": labels.subagentTypeLabel,
      "sidePane.subagentDirectory": labels.subagentDirectoryTitle,
      "sidePane.selectionChat": labels.selectionChatTitle,
      "planTool.panel.planTab": labels.planTitle,
      "sidePane.workflowRun": labels.workflowRunTitle,
      "sidePane.workflowActor": labels.workflowActorTitle,
      "sidePane.workflowScript": labels.workflowScriptTitle,
      "sidePane.workflowArtifact": labels.workflowArtifactTitle,
      // getSidePaneTabTitle 的兜底 id（文件树 tab 没有冻结标题时落在它上面）。
      "sidePane.fileTree": labels.workspaceFileTreeTitle,
      "extensions.logs.title": labels.extensionLogsTitle,
      "extensions.view.title": labels.extensionViewTitle,
    };
    return titleByMessageId[descriptor.id] ?? descriptor.id;
  }, labels.locale);
}

export function getSidePaneTabTypeLabel(
  tab: WorkspaceSidePaneTab,
  labels: SidePaneTabPresentationLabels,
): string {
  if (tab.type === "plan-detail") return labels.planTitle;
  if (tab.type === "plugin-ui") return tab.title;
  if (tab.type === "extension-view") return getLocalizedSidePaneTabTitle(tab, labels);
  if (tab.type === "extension-logs") return labels.extensionLogsTitle;
  if (tab.type === "workflow-run") return labels.workflowRunTitle;
  if (tab.type === "workflow-directory") return labels.workflowDirectoryTitle;
  if (tab.type === "workflow-actor-session") return labels.workflowActorTitle;
  if (tab.type === "workflow-workspace") return labels.workflowScriptTitle;
  if (tab.type === "workflow-artifact") return labels.workflowArtifactTitle;
  if (tab.type === "selection-side-chat") return labels.selectionChatTitle;
  if (tab.type === "subagent-session") {
    return tab.subagentType.trim() || labels.subagentTypeLabel;
  }
  if (tab.type === "subagent-directory") return labels.subagentDirectoryTitle;
  if (tab.type === "audit") return labels.auditTitle;
  if (tab.type === "browser" || tab.type === "browser-use") return labels.browserTitle;
  if (tab.type === "browser-permissions") return labels.browserPermissionsTitle;
  if (tab.type === "git") return labels.reviewTitle;
  if (tab.type === "treemapping") return labels.treemappingTitle;
  if (tab.type === "whiteboard") return labels.whiteboardTitle;
  if (tab.type === "model-trajectory") return labels.modelTrajectoryTitle;
  if (tab.type === "developer-tools") return labels.developerToolsTitle;
  if (tab.type === "terminal" || tab.type === "bash-output") return labels.terminalTitle;
  if (tab.type === "workspace-file-tree") return labels.workspaceFileTreeTitle;
  if (tab.type === "attachment-preview") return labels.attachmentPreviewTitle;
  if (tab.type === "new-tab") return labels.newTabTitle ?? "New tab";
  return labels.codeViewerTitle;
}
