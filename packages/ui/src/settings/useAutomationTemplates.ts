import { useEffect, useMemo } from "react";
import { isValidCronExpr, type IClientScenesService } from "@quin/services";
import {
  isClientScenesBusinessError,
  useClientScenesResource,
} from "@/hooks/useClientScenesResource.js";
import { logger } from "@/logger.js";
import {
  mapClientScenesToAutomationTemplates,
  type AutomationTemplateCatalog,
} from "@/settings/automationTemplateCatalog.js";
import { mergeScheduledAutomationTemplates } from "@/settings/builtinAutomationTemplates.js";

export type AutomationTemplateCatalogState = AutomationTemplateCatalog & {
  loading: boolean;
};

export function useAutomationTemplates(
  clientScenesService: IClientScenesService,
): AutomationTemplateCatalogState {
  const { scenes, loading, error } = useClientScenesResource(clientScenesService);
  const catalog = useMemo(
    () => mapClientScenesToAutomationTemplates(scenes, isValidCronExpr),
    [scenes],
  );
  // 内置模板（本地优先）永远在，远端同 id 覆盖：见 builtinAutomationTemplates.ts。
  const scheduled = useMemo(
    () => mergeScheduledAutomationTemplates(catalog.scheduled),
    [catalog.scheduled],
  );

  useEffect(() => {
    if (!error) return;
    if (isClientScenesBusinessError(error)) {
      logger.warn("[automation-templates] Client Scenes 返回失败，保留手动创建入口", {
        code: error.code,
        message: error.responseMessage,
      });
      return;
    }
    logger.warn("[automation-templates] Client Scenes 请求失败，保留手动创建入口", {
      error: error.message,
    });
  }, [error]);

  useEffect(() => {
    if (catalog.rejectedScheduledTemplateIds.length === 0) return;
    logger.warn("[automation-templates] 已拒绝标题为空或调度无法安全编辑的定时模板", {
      templateIds: catalog.rejectedScheduledTemplateIds,
    });
  }, [catalog.rejectedScheduledTemplateIds]);

  return {
    ...catalog,
    scheduled,
    loading,
  };
}
