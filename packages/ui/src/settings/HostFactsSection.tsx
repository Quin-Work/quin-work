import { useEffect, useState } from "react";
import type { HostFacts } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useHostFactsService } from "@/hooks/useHostFactsService.js";
import { presentHostFacts } from "@/settings/hostFactsPresentation.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 宿主事实（本机状态）——目前两条：沙箱副本占用、本地生成的工作流模板位置。
 *
 * 存在的理由：这两件事都发生在**本机文件系统**上，而设置页在渲染进程里看不到它们。
 * 没有这一屏时，用户只能靠 `quin doctor` 或去看目录才知道"我的副本占了多少空间""模板放对了吗"。
 *
 * 两条口径：
 * - **只读**：这里不提供清理按钮。清理要调 `pruneSandboxWorkspaces`（带三道删除闸），
 *   而那是一个独立动作；在设置页里点一下就把用户数据删掉，不该在"显示一行字"这一屏顺手做；
 * - **不显示 = 不渲染**：拿不到宿主事实（远端 workspace / Web 端）时整块不渲染，
 *   而不是显示"0 份副本"——那会被读成"我的副本被清空了"。
 */
export function HostFactsSection() {
  const { intl } = useQuinIntl();
  const service = useHostFactsService();
  const [facts, setFacts] = useState<HostFacts | null>(null);

  useEffect(() => {
    if (!service) return;
    let isMounted = true;
    void service.get().then(
      (next: HostFacts) => {
        if (isMounted) setFacts(next);
      },
      () => {
        // 读失败与"读不到这个面"同处置：不渲染，不显示 0。
        if (isMounted) setFacts(null);
      },
    );
    return () => {
      isMounted = false;
    };
  }, [service]);

  const presented = presentHostFacts(facts, {
    copies: ({ count, humanBytes, staleCount }) =>
      intl.formatMessage(
        { id: "settings.hostFacts.copies" },
        { count, humanBytes, staleCount },
      ),
    copiesEmpty: intl.formatMessage({ id: "settings.hostFacts.copiesEmpty" }),
    workflowImage: ({ exists, path }) =>
      intl.formatMessage({ id: exists ? "settings.hostFacts.workflowPresent" : "settings.hostFacts.workflowMissing" }, { path }),
    workflowVideo: ({ exists, path }) =>
      intl.formatMessage({ id: exists ? "settings.hostFacts.workflowPresent" : "settings.hostFacts.workflowMissing" }, { path }),
  });

  if (presented.sandboxCopies === null) return null;

  return (
    <div className="min-w-0 space-y-3" data-host-facts="true">
      <div>
        <h3 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "settings.hostFacts.title" })}
        </h3>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.hostFacts.description" })}
        </p>
      </div>
      <SettingsGroupCard>
        <SettingsRow
          label={intl.formatMessage({ id: "settings.hostFacts.copiesLabel" })}
          description={presented.sandboxCopies}
          control={null}
        />
        {presented.workflowImage === null ? null : (
          <SettingsRow
            label={intl.formatMessage({ id: "settings.hostFacts.imageWorkflowLabel" })}
            description={presented.workflowImage}
            control={null}
          />
        )}
        {presented.workflowVideo === null ? null : (
          <SettingsRow
            label={intl.formatMessage({ id: "settings.hostFacts.videoWorkflowLabel" })}
            description={presented.workflowVideo}
            control={null}
          />
        )}
      </SettingsGroupCard>
      {presented.imageWorkflowMissing ? (
        <p className="text-ui-base text-foreground-subtle" data-host-facts-workflow-missing="true">
          {intl.formatMessage({ id: "settings.hostFacts.workflowHowTo" })}
        </p>
      ) : null}
    </div>
  );
}
