import { useMemo } from "react";
import {
  useAutomationProjectOptions,
  type AutomationProjectOption,
} from "@/hooks/useAutomationProjectOptions.js";
import { useOptionalProjectSelectionDirectory } from "@/project-sidebar/ProjectDirectoryProvider.js";
import { normalizeWorkspacePath } from "@/settings/externalImportSessionTargets.js";

/**
 * 数据导入可用的目标工作区列表。
 *
 * 除了当前已打开的本地 workspace tab，还必须包含已保存项目的根目录：
 * ZCode（Quin Work）等来源的会话带原始工作目录，只要命中项目 root 就应导回对应项目，
 * 不能要求该项目此刻已经打开为 tab。
 */
export function useExternalImportWorkspaceOptions(): AutomationProjectOption[] {
  const openWorkspaceOptions = useAutomationProjectOptions();
  const projectSelection = useOptionalProjectSelectionDirectory();
  const projectWorkspaceOptions = useMemo<AutomationProjectOption[]>(() => {
    const options: AutomationProjectOption[] = [];
    for (const project of projectSelection?.projects ?? []) {
      if (project.hostId && project.hostId !== "local") continue;
      for (const root of project.roots) {
        options.push({ workspacePath: root.rootPath, label: project.name });
      }
    }
    return options;
  }, [projectSelection?.projects]);

  return useMemo(() => {
    const seen = new Set(
      openWorkspaceOptions.map((option) => normalizeWorkspacePath(option.workspacePath)),
    );
    const merged = [...openWorkspaceOptions];
    for (const option of projectWorkspaceOptions) {
      const key = normalizeWorkspacePath(option.workspacePath);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(option);
    }
    return merged;
  }, [openWorkspaceOptions, projectWorkspaceOptions]);
}
