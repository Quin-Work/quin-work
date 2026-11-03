import { useCallback, useEffect, useMemo, useState } from "react";
import {
  findUsageBalanceAdapterMeta,
  UNSUPPORTED_USAGE_TEMPLATE_IDS,
  type UsageCredentialField,
  type UsageCredentialMode,
} from "@quin/shared";
import type { ProviderUsageQueryData } from "@quin/provider";
import { Button } from "@/components/ui/button.js";
import { Switch } from "@/components/ui/switch.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useServices } from "@/hooks/useServices.js";
import { useProviderDetailFeedback } from "./ProviderDetailFeedback.js";
import { ProviderUsageQueryCredentialForm } from "./ProviderUsageQueryCredentialForm.js";

/** 远端 workspace 未装配额度链路时服务端返回的错误码。 */
const USAGE_STATS_UNAVAILABLE = "usage_stats_unavailable";

const SAVE_FEEDBACK_KEY = "usage-query-save";
const TEST_FEEDBACK_KEY = "usage-query-test";

/**
 * 远端 workspace 没有额度查询链路，服务端会抛稳定错误码。
 * RPC 层可能把它包在 message 里，也可能放在 code 字段，两种都认。
 */
export function isUsageStatsUnavailableError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    const code = (error as { code?: unknown }).code;
    if (code === USAGE_STATS_UNAVAILABLE) return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes(USAGE_STATS_UNAVAILABLE);
}

/**
 * 探测三态。`pending` 也隐藏区块：远端 workspace 会在探测时收到
 * `usage_stats_unavailable`，先渲染再收起会让区块闪一下。
 */
type ProbeState = "pending" | "shown" | "hidden";

function createUsageQueryConfig(
  adapterId: string,
  credentialMode: UsageCredentialMode,
  enabled: boolean,
): ProviderUsageQueryData {
  return { adapterId, enabled, credentialMode };
}

export interface ProviderUsageQuerySectionProps {
  providerId: string;
  templateId?: string;
  /** 已保存的额度查询配置；缺失表示未配置，开关按凭据模式取默认值（见下方 enabled）。 */
  value?: ProviderUsageQueryData;
  /** Switch 写回回调；由供应商卡片合并进既有草稿保存链路。 */
  onValueChange?: (next: ProviderUsageQueryData) => void;
}

/**
 * 供应商详情里的「额度用量查询」区块。
 *
 * 是否渲染完全由 `findUsageBalanceAdapterMeta` 决定：没有适配器的模板不显示，
 * 避免给用户一个填了也没用的入口；其中 `UNSUPPORTED_USAGE_TEMPLATE_IDS` 明确列出的
 * 模板改为渲染一行说明（无开关 / 输入框 / 测试按钮），未分类的新模板保持完全不渲染。
 * 远端 workspace 抛 `usage_stats_unavailable` 时整块隐藏——那是环境能力缺失，不是用户配置错误。
 */
export function ProviderUsageQuerySection({
  providerId,
  templateId,
  value,
  onValueChange,
}: ProviderUsageQuerySectionProps) {
  const { intl } = useQuinIntl();
  const services = useServices();
  const usageStatsService = services.usageStatsService;
  const { dismissFeedback, showFeedback } = useProviderDetailFeedback();
  const meta = useMemo(
    () => findUsageBalanceAdapterMeta({ providerId, templateId }),
    [providerId, templateId],
  );
  const [probeState, setProbeState] = useState<ProbeState>("pending");
  const [hasCredential, setHasCredential] = useState(false);
  const [credentialDraft, setCredentialDraft] = useState<
    Partial<Record<UsageCredentialField, string>>
  >({});

  // 远端 workspace 在第一次凭据探测时就会拒绝；探测成功则恢复显示（本地 workspace 切换）。
  useEffect(() => {
    // 测试里的局部 ServiceProvider 只装配部分服务；缺席时保持隐藏而不是抛错。
    if (!meta || !usageStatsService) return;
    let cancelled = false;
    setProbeState("pending");
    void usageStatsService
      .hasUsageQueryCredential({ providerId, templateId })
      .then((has) => {
        if (cancelled) return;
        setHasCredential(has);
        setProbeState("shown");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setHasCredential(false);
        setProbeState(isUsageStatsUnavailableError(error) ? "hidden" : "shown");
      });
    return () => {
      cancelled = true;
    };
  }, [meta, providerId, templateId, usageStatsService]);

  const handleEnabledChange = useCallback(
    (enabled: boolean) => {
      if (!meta) return;
      onValueChange?.(createUsageQueryConfig(meta.id, meta.credential, enabled));
    },
    [meta, onValueChange],
  );

  const handleTest = useCallback(async () => {
    if (!usageStatsService) return;
    showFeedback({
      key: TEST_FEEDBACK_KEY,
      message: intl.formatMessage({ id: "settings.modelProvider.usageQuery.testing" }),
      state: "pending",
      durationMs: 0,
    });
    try {
      // 服务契约：失败同样以快照返回（unavailableReason），无适配器时返回 null。
      // 只有拿到可展示的额度才算成功，不能把 promise resolve 当成功。
      const snapshot = await usageStatsService.getUsageBalance({
        providerId,
        ...(templateId ? { templateId } : {}),
      });
      if (!snapshot) {
        // 该 provider 没有可用适配器。
        showFeedback({
          key: TEST_FEEDBACK_KEY,
          state: "failure",
          message: intl.formatMessage({ id: "settings.modelProvider.usageQuery.unsupported" }),
        });
        return;
      }
      if (snapshot.unavailableReason) {
        // 复用状态栏同一套原因文案，避免两处口径漂移。
        showFeedback({
          key: TEST_FEEDBACK_KEY,
          state: "failure",
          message: intl.formatMessage({
            id: `usageStatusBar.quotaReason.${snapshot.unavailableReason}`,
          }),
        });
        return;
      }
      showFeedback({
        key: TEST_FEEDBACK_KEY,
        message: intl.formatMessage({ id: "settings.modelProvider.usageQuery.testSucceeded" }),
        state: "success",
      });
    } catch (error) {
      if (isUsageStatsUnavailableError(error)) {
        dismissFeedback(TEST_FEEDBACK_KEY);
        setProbeState("hidden");
        return;
      }
      showFeedback({
        key: TEST_FEEDBACK_KEY,
        message: intl.formatMessage(
          { id: "settings.modelProvider.usageQuery.testFailed" },
          { error: error instanceof Error ? error.message : String(error) },
        ),
        state: "failure",
        dismissible: true,
      });
    }
  }, [dismissFeedback, intl, providerId, showFeedback, templateId, usageStatsService]);

  const credentialFields = meta?.credentialFields ?? [];

  const handleCredentialChange = useCallback((field: UsageCredentialField, next: string) => {
    setCredentialDraft((current) => ({ ...current, [field]: next }));
  }, []);

  const handleSaveCredentials = useCallback(async () => {
    if (!meta || !usageStatsService) return;
    const values = credentialFields.map((field) => ({
      field,
      value: credentialDraft[field]?.trim() ?? "",
    }));
    // 未配置过的 provider 必须一次填全所有字段，否则会存下一份残缺凭据。
    if (!hasCredential && values.some((entry) => entry.value.length === 0)) {
      showFeedback({
        key: SAVE_FEEDBACK_KEY,
        message: intl.formatMessage({ id: "settings.modelProvider.usageQuery.needAllFields" }),
        state: "failure",
        dismissible: true,
      });
      return;
    }
    // 每个字段要么本次填写，要么沿用已保存值（留空即不修改）。
    const entries = values.filter((entry) => entry.value.length > 0);
    if (entries.length === 0) return;

    showFeedback({
      key: SAVE_FEEDBACK_KEY,
      message: intl.formatMessage({ id: "settings.modelProvider.usageQuery.saving" }),
      state: "pending",
      durationMs: 0,
    });
    try {
      for (const { field, value: fieldValue } of entries) {
        await usageStatsService.saveUsageQueryCredential({
          providerId,
          templateId,
          field,
          value: fieldValue,
        });
      }
      setCredentialDraft({});
      const configured = await usageStatsService
        .hasUsageQueryCredential({ providerId, templateId })
        .catch(() => true);
      setHasCredential(configured);
      showFeedback({
        key: SAVE_FEEDBACK_KEY,
        message: intl.formatMessage({ id: "settings.modelProvider.usageQuery.saved" }),
        state: "success",
      });
    } catch (error) {
      if (isUsageStatsUnavailableError(error)) {
        dismissFeedback(SAVE_FEEDBACK_KEY);
        setProbeState("hidden");
        return;
      }
      showFeedback({
        key: SAVE_FEEDBACK_KEY,
        message: intl.formatMessage(
          { id: "settings.modelProvider.usageQuery.saveFailed" },
          { error: error instanceof Error ? error.message : String(error) },
        ),
        state: "failure",
        dismissible: true,
      });
    }
  }, [
    credentialDraft,
    credentialFields,
    dismissFeedback,
    hasCredential,
    intl,
    meta,
    providerId,
    showFeedback,
    templateId,
    usageStatsService,
  ]);

  if (!meta || probeState !== "shown") {
    // 仅「明确列出为不支持」的模板给一行说明，别让用户以为入口丢了；
    // 未分类的新模板与无 templateId 的自定义 provider 一律完全不渲染。
    if (!meta && templateId && UNSUPPORTED_USAGE_TEMPLATE_IDS.has(templateId)) {
      return (
        <div
          className="space-y-0.5 border-t border-border pt-3"
          data-testid="provider-usage-query-unsupported"
        >
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.modelProvider.usageQuery.title" })}
          </div>
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.modelProvider.usageQuery.unsupported" })}
          </p>
        </div>
      );
    }
    return null;
  }

  // 与服务层 `shouldQueryUsageBalance` 对齐：未配置时复用 key / 账号登录态默认开启，
  // 专用凭据需要用户先填写，默认关闭。用户仍可显式关闭（写入 enabled: false）。
  const enabled = value?.enabled ?? meta.credential !== "dedicated";

  return (
    <div
      className="space-y-2 border-t border-border pt-3"
      data-testid="provider-usage-query-section"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.modelProvider.usageQuery.title" })}
          </div>
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.modelProvider.usageQuery.description" })}
          </p>
        </div>
        <Switch
          data-testid="provider-usage-query-enabled"
          aria-label={intl.formatMessage({ id: "settings.modelProvider.usageQuery.enabled" })}
          checked={enabled}
          onCheckedChange={handleEnabledChange}
        />
      </div>

      {meta.credential === "reuse-api-key" ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.modelProvider.usageQuery.reuseApiKey" })}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-testid="provider-usage-query-test"
            onClick={() => void handleTest()}
          >
            {intl.formatMessage({ id: "settings.modelProvider.usageQuery.test" })}
          </Button>
        </div>
      ) : null}

      {meta.credential === "account-oauth" ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.modelProvider.usageQuery.accountOauth" })}
        </p>
      ) : null}

      {meta.credential === "dedicated" ? (
        <ProviderUsageQueryCredentialForm
          fields={credentialFields}
          draft={credentialDraft}
          hasCredential={hasCredential}
          onFieldChange={handleCredentialChange}
          onSave={() => void handleSaveCredentials()}
        />
      ) : null}

      {meta.unverified ? (
        <p
          className="text-ui-sm text-foreground-subtlest"
          data-testid="provider-usage-query-unverified"
        >
          {intl.formatMessage({ id: "settings.modelProvider.usageQuery.unverified" })}
        </p>
      ) : null}
    </div>
  );
}
