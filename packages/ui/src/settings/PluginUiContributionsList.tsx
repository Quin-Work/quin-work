import { TID_PLUGIN_UI_CONTRIBUTIONS, testId } from "@quin/shared";
import type { QuinInstalledPluginSummary } from "@quin/shared";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

type PluginUiContributions = NonNullable<QuinInstalledPluginSummary["ui"]>;

/**
 * 插件声明的只读 UI 贡献（FR-11）。
 *
 * 只渲染插件清单里的**纯数据**（分区标题 / 说明 / 标签-值条目），
 * 用与 Hook 明细相同的既有样式；插件没有任何注入 HTML、脚本或事件的能力，
 * 因此这里全部走文本节点，不存在 HTML 注入面（`sinks:check` 守的正是这一条）。
 */
export function PluginUiContributionsList({
  contributions,
}: {
  contributions: PluginUiContributions;
}) {
  const { intl } = useQuinIntl();
  const sections = contributions.settingsSections;
  if (sections.length === 0) return null;
  return (
    <div data-testid={TID_PLUGIN_UI_CONTRIBUTIONS}>
      <div className="mb-2 text-ui-xs font-medium text-foreground">
        {intl.formatMessage({ id: "settings.plugins.detail.uiContributions" })}
      </div>
      <p className="mb-2 text-ui-xs text-foreground-subtle">
        {intl.formatMessage({ id: "settings.plugins.detail.uiContributions.description" })}
      </p>
      <div className="space-y-2">
        {sections.map((section) => (
          <div
            key={section.id}
            className="min-w-0 space-y-2 rounded-lg border border-border bg-surface px-3 py-2"
            data-testid={testId(TID_PLUGIN_UI_CONTRIBUTIONS, section.id)}
          >
            <div className="text-ui-xs font-medium text-foreground">{section.title}</div>
            {section.description ? (
              <div className="text-ui-xs text-foreground-subtle">{section.description}</div>
            ) : null}
            {section.items.length === 0 ? (
              <div className="text-ui-xs text-foreground-subtle">
                {intl.formatMessage({ id: "settings.plugins.detail.none" })}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {section.items.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="min-w-0">
                    <div className="text-ui-xs text-foreground-subtle">{item.label}</div>
                    <div className="mt-0.5 break-all font-mono text-ui-xs text-foreground">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
