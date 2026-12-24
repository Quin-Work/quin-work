/**
 * 「从应用导入」的单个类目行（会话 / 项目 / 定时任务 / 记忆 / 能力）。
 *
 * 只负责渲染一个类目的勾选框、标题与状态说明；是否可勾、为何不可导入都按共享的
 * 展示纯逻辑（externalImportPresentation）折算，避免和导入编排各说各话。
 */
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryStatus,
  ExternalImportSourceStatus,
} from "@quin/shared";
import { Checkbox } from "@/components/ui/checkbox.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  formatCategoryStatusMessage,
  type CategoryScanView,
} from "@/settings/externalImportPresentation.js";

/** 当前界面已提供文案的「不支持原因」到 i18n 键的映射；未知原因回退通用说明。 */
const UNSUPPORTED_REASON_MESSAGE_IDS: Readonly<Record<string, string>> = {
  notSupported: "externalImport.reason.notSupported",
  workspacePathUnavailable: "externalImport.reason.workspacePathUnavailable",
};

export interface ExternalImportCategoryRowProps {
  category: ExternalImportCategoryId;
  source: ExternalImportSourceStatus;
  selected: boolean;
  scan?: CategoryScanView;
  completedCount?: number;
  importing: boolean;
  /** 外层来源级禁用（未检测到、正在导入其它来源等）。 */
  disabled: boolean;
  onToggle: (value: boolean) => void;
  /** 类目下方的补充区（目前用于会话类目的归属摘要与目标工作区选择）。 */
  children?: ReactNode;
}

/**
 * 折叠「不支持」的原因文案。
 *
 * 用户看到的灰掉入口必须能说清为什么：是这一类数据设计上不支持（如会话只有记忆摘要），
 * 还是来源端没有可用路径。未知原因不暴露机器码，回退通用说明。
 */
function describeUnsupportedReason(params: {
  intl: { formatMessage: (descriptor: { id: string }, values?: Record<string, string | number>) => string };
  source: ExternalImportSourceStatus;
  category: ExternalImportCategoryId;
  status: ExternalImportCategoryStatus;
}): string {
  const { intl, source, category, status } = params;
  const reason = status.reason ?? (source.sessions.supported ? undefined : source.sessions.reason);
  if (reason === "memorySummaryOnly") {
    const count = category === "sessions" ? source.sessions.count : status.total;
    return intl.formatMessage({ id: "externalImport.category.memorySummaryOnly" }, { count });
  }
  const messageId =
    (reason ? UNSUPPORTED_REASON_MESSAGE_IDS[reason] : undefined) ??
    "externalImport.reason.notSupported";
  return intl.formatMessage({ id: messageId });
}

export function ExternalImportCategoryRow({
  category,
  source,
  selected,
  scan,
  completedCount,
  importing,
  disabled,
  onToggle,
  children,
}: ExternalImportCategoryRowProps) {
  const { intl } = useQuinIntl();
  const status = source.categories[category];
  const checkboxDisabled = disabled || !status.supported || (status.total <= 0 && !selected);
  const message = formatCategoryStatusMessage({
    source,
    category,
    selected,
    scan,
    completedCount,
  });
  const description = intl.formatMessage({ id: message.id }, message.values);
  const reasonText = status.supported
    ? null
    : describeUnsupportedReason({ intl, source, category, status });
  const busy = importing || scan?.status === "loading";

  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-start gap-3">
        <Checkbox
          className="mt-0.5"
          checked={selected}
          disabled={checkboxDisabled}
          onCheckedChange={(next) => onToggle(Boolean(next))}
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: `externalImport.category.${category}` })}
            {busy ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin text-foreground-subtle" aria-hidden="true" />
            ) : null}
          </span>
          <span className="block text-ui-sm text-foreground-subtle">
            {description}
            {reasonText ? ` ${reasonText}` : null}
          </span>
        </span>
      </label>
      {children}
    </div>
  );
}
