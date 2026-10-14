import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import type { ModelDiscoveryDetails, ModelDiscoveryResult } from "@luan/services";
import { Button } from "@/components/ui/button.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";

/**
 * 「探测模型」（PRD-Luan-Work.md FR-3.3）：问一次端点有哪些模型，并支持把它们加入列表。
 *
 * 三条判断：
 *
 * 1. **探测与导入分开**：探测只读（不写任何配置），导入必须由用户点。
 *    自动把端点上所有模型写进配置，会污染用户的模型列表——尤其本地端点上常有一堆试验模型；
 * 2. **已经在列表里的模型显示为"已在列表"**而不是可点：用模型名做判据（同名会被后端
 *    视为同一个模型），避免用户点出一个重复项；
 * 3. **探测失败原样说**：Host 那句话已经带了地址与状态码（"…http://127.0.0.1:11434/v1 返回 404…"），
 *    这里不再改写成第二套文案。
 */

export function ProviderModelDiscovery({
  existingModelIds,
  onDiscover,
  onImport,
}: {
  existingModelIds: readonly string[];
  onDiscover: () => Promise<ModelDiscoveryResult>;
  /** 导入一个探测到的模型；`details` 是它的权威能力（FR-3.4，可能没有）。 */
  onImport: (modelId: string, details?: ModelDiscoveryDetails) => Promise<void>;
}) {
  const { intl } = useLuanIntl();
  const formatters = useLocaleFormatters();
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "running" }
    | { kind: "done"; result: ModelDiscoveryResult }
    | { kind: "failed"; message: string }
  >({ kind: "idle" });
  const [importing, setImporting] = useState<string | null>(null);

  const existing = new Set(existingModelIds);

  const run = async () => {
    setState({ kind: "running" });
    try {
      setState({ kind: "done", result: await onDiscover() });
    } catch (error) {
      setState({
        kind: "failed",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const importOne = async (modelId: string, details?: ModelDiscoveryDetails) => {
    setImporting(modelId);
    try {
      await onImport(modelId, details);
    } finally {
      setImporting(null);
    }
  };

  /** 能力标注的展示口径：拿不到的**不显示**（未知不是 false，见 FR-10.10 的同一条纪律）。 */
  const describeDetails = (details: ModelDiscoveryDetails | undefined): string[] => {
    if (!details) return [];
    const chips: string[] = [];
    if (details.supportsToolCall === true) {
      chips.push(intl.formatMessage({ id: "settings.modelProvider.discovery.detail.tools" }));
    }
    if (details.supportsImage === true) {
      chips.push(intl.formatMessage({ id: "settings.modelProvider.discovery.detail.vision" }));
    }
    if (details.contextWindow !== undefined) {
      chips.push(
        intl.formatMessage(
          { id: "settings.modelProvider.discovery.detail.context" },
          { tokens: formatters.number(Math.round(details.contextWindow / 1024)) },
        ),
      );
    }
    return chips;
  };

  return (
    <div className="flex flex-col gap-2" data-provider-model-discovery="true">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-lg"
          disabled={state.kind === "running"}
          onClick={() => {
            void run();
          }}
        >
          {state.kind === "running" ? (
            <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          {intl.formatMessage({ id: "settings.modelProvider.discovery.button" })}
        </Button>
        {state.kind === "done" ? (
          <span className="text-ui-sm text-foreground-subtle">
            {state.result.success
              ? intl.formatMessage(
                  { id: "settings.modelProvider.discovery.found" },
                  { count: state.result.models.length },
                )
              : state.result.error.message}
          </span>
        ) : null}
        {state.kind === "failed" ? (
          <span className="text-ui-sm text-danger">{state.message}</span>
        ) : null}
      </div>

      {state.kind === "done" && state.result.success && state.result.models.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {state.result.models.map((modelId) => (
            <li key={modelId}>
              <Button
                type="button"
                variant={existing.has(modelId) ? "ghost" : "outline"}
                size="sm"
                className="h-7 rounded-md text-ui-sm"
                disabled={existing.has(modelId) || importing !== null}
                title={state.result.success ? state.result.endpoint : undefined}
                onClick={() => {
                  void importOne(
                    modelId,
                    state.result.success ? state.result.details?.[modelId] : undefined,
                  );
                }}
              >
                {existing.has(modelId)
                  ? intl.formatMessage(
                      { id: "settings.modelProvider.discovery.already" },
                      { model: modelId },
                    )
                  : `+ ${modelId}`}
              </Button>
              {(() => {
                const details = state.result.success ? state.result.details?.[modelId] : undefined;
                const chips = describeDetails(details);
                return chips.length === 0 ? null : (
                  <span className="ms-1 text-ui-xs text-foreground-subtlest">
                    {chips.join(" · ")}
                  </span>
                );
              })()}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
