import { Loader2 } from "lucide-react";
import type {
  ExternalImportedSessionCandidate,
  ExternalImportSourceStatus,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import type { AutomationProjectOption } from "@/hooks/useAutomationProjectOptions.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  ClaudeCodeColorIcon,
  CodexMonoIcon,
  DeepSeekColorIcon,
  KimiMonoIcon,
  MinimaxColorIcon,
  PiMonoIcon,
  QoderColorIcon,
  TencentColorIcon,
  TraeColorIcon,
  ZAIMonoIcon,
  type LobeBrandIcon,
} from "@/lib/lobeBrandIcons.js";
import { summarizeSessions, workspaceLeafLabel } from "@/settings/externalImportSessionTargets.js";

/**
 * 「从应用导入」的单个来源行。
 *
 * 从 ExternalImportSection 拆出来只为让两个文件各自可读：容器负责检测/扫描/导入编排，
 * 这里负责一个来源的勾选状态、归属说明与不可导入原因。
 */

export type CategoryKey = "sessions" | "automations" | "memory" | "mcp";

export interface SourceSelection {
  mcp: boolean;
  memory: boolean;
  sessions: boolean;
}

export const EMPTY_SELECTION: SourceSelection = { mcp: false, memory: false, sessions: false };

export type ScanState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; candidates: ExternalImportedSessionCandidate[] };

export const SOURCE_LABEL_IDS: Record<ExternalImportSourceStatus["id"], string> = {
  "claude-code": "externalImport.source.claude-code",
  codex: "externalImport.source.codex",
  "kimi-code": "externalImport.source.kimi-code",
  zcode: "externalImport.source.zcode",
  workbuddy: "externalImport.source.workbuddy",
  qoder: "externalImport.source.qoder",
  "minimax-code": "externalImport.source.minimax-code",
  trae: "externalImport.source.trae",
  "deepseek-harness": "externalImport.source.deepseek-harness",
  pi: "externalImport.source.pi",
};

export const CATEGORY_LABEL_IDS: Record<CategoryKey, string> = {
  sessions: "externalImport.category.sessions",
  automations: "externalImport.category.automations",
  memory: "externalImport.category.memory",
  mcp: "externalImport.category.mcp",
};

/**
 * 来源徽章图标：统一用 LobeHub 品牌图标（https://lobehub.com/zh/icons）。
 *
 * 两个是「借代」而非同名品牌，属于刻意选择：
 * - `zcode` 是本产品的上游同源产品，LobeHub 没有它的条目，用 `ZAI`（同属智谱生态）；
 * - `workbuddy` 用 `Tencent`（腾讯），按其归属品牌取图标。
 * 变体口径与 ProviderLogo 一致，见 @/lib/lobeBrandIcons.js。
 */
const SOURCE_BADGE_ICONS: Partial<Record<ExternalImportSourceStatus["id"], LobeBrandIcon>> = {
  "claude-code": ClaudeCodeColorIcon,
  codex: CodexMonoIcon,
  "kimi-code": KimiMonoIcon,
  "minimax-code": MinimaxColorIcon,
  trae: TraeColorIcon,
  "deepseek-harness": DeepSeekColorIcon,
  qoder: QoderColorIcon,
  pi: PiMonoIcon,
  zcode: ZAIMonoIcon,
  workbuddy: TencentColorIcon,
};

function SourceBadge({ id }: { id: ExternalImportSourceStatus["id"] }) {
  const Icon = SOURCE_BADGE_ICONS[id];
  return Icon ? <Icon className="size-4" aria-hidden="true" /> : <>{id}</>;
}

export interface ExternalImportSourceRowProps {
  source: ExternalImportSourceStatus;
  selections: SourceSelection;
  scan: ScanState;
  unmatchedTarget: string;
  workspaceOptions: readonly AutomationProjectOption[];
  running: boolean;
  anyRunning: boolean;
  onToggleCategory: (sourceId: ExternalImportSourceStatus["id"], key: CategoryKey, value: boolean) => void;
  onUnmatchedTargetChange: (sourceId: ExternalImportSourceStatus["id"], value: string) => void;
  onImport: (source: ExternalImportSourceStatus) => void;
}

export function ExternalImportSourceRow({
  source,
  selections,
  scan,
  unmatchedTarget,
  workspaceOptions,
  running,
  anyRunning,
  onToggleCategory,
  onUnmatchedTargetChange,
  onImport,
}: ExternalImportSourceRowProps) {
  const { intl } = useQuinIntl();

  const describeCategory = (key: CategoryKey): string => {
    const status = source.categories[key];
    if (status.supported) {
      if (!source.detected || !status.found || status.count === 0) {
        return intl.formatMessage({ id: "externalImport.category.empty" });
      }
      return intl.formatMessage({ id: "externalImport.category.found" }, { count: status.count });
    }
    // 不支持时必须说清"为什么"，而不是给一句泛泛的"暂不支持"——
    // 用户看到的是灰掉的入口，得知道它是设计如此还是坏了。
    if (status.reason === "noAutomations") {
      return intl.formatMessage({ id: "externalImport.category.noAutomations" });
    }
    if (status.reason === "memorySummaryOnly" && status.count > 0) {
      return intl.formatMessage(
        { id: "externalImport.category.memorySummaryOnly" },
        { count: status.count },
      );
    }
    if (status.reason === "memorySummaryOnly") {
      return intl.formatMessage({ id: "externalImport.category.empty" });
    }
    if (status.reason === "notImplemented" && status.count > 0) {
      return intl.formatMessage(
        { id: "externalImport.category.automationsNotImplemented" },
        { count: status.count },
      );
    }
    if (status.reason === "notImplemented") {
      return intl.formatMessage({ id: "externalImport.category.automationsNotImplementedEmpty" });
    }
    return intl.formatMessage(
      { id: "externalImport.category.unsupported" },
      { count: status.count },
    );
  };

  const sessionSummary = scan.status === "ready" ? summarizeSessions(scan.candidates) : null;
  const unmatchedCount = sessionSummary ? sessionSummary.total - sessionSummary.matched : 0;
  const selectedCount =
    (selections.mcp && source.categories.mcp.found ? 1 : 0) +
    (selections.memory && source.categories.memory.found ? 1 : 0) +
    (selections.sessions && sessionSummary ? sessionSummary.total : 0);
  const hasImportableSessions =
    selections.sessions && sessionSummary !== null && sessionSummary.total > 0;
  const runnable =
    source.detected &&
    ((selections.mcp && source.categories.mcp.found) ||
      (selections.memory && source.categories.memory.found) ||
      hasImportableSessions);

  const checkedFor = (key: CategoryKey): boolean =>
    key === "sessions" ? selections.sessions : key === "memory" ? selections.memory : selections.mcp;

  return (
    <div className="border-b border-border last:border-b-0">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border text-ui-xs font-semibold">
            <SourceBadge id={source.id} />
          </span>
          <span className="truncate text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: SOURCE_LABEL_IDS[source.id] })}
          </span>
          {!source.detected ? (
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "externalImport.notDetected" })}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "externalImport.selected" }, { count: selectedCount })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!runnable || anyRunning}
            onClick={() => onImport(source)}
          >
            {running ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {intl.formatMessage({ id: "externalImport.import" })}
          </Button>
        </div>
      </div>
      <div className="flex flex-col border-t border-border">
        {(Object.keys(CATEGORY_LABEL_IDS) as CategoryKey[]).map((key) => {
          const status = source.categories[key];
          return (
            <div
              key={key}
              className="flex flex-col gap-2 border-b border-border px-6 py-3 last:border-b-0"
            >
              <label className="flex cursor-pointer items-start gap-3">
                {status.supported ? (
                  <Checkbox
                    checked={checkedFor(key)}
                    disabled={!source.detected || !status.found || status.count === 0}
                    onCheckedChange={(next) => onToggleCategory(source.id, key, Boolean(next))}
                  />
                ) : (
                  // 不可导入的类别不再渲染"长得像复选框的灰方块"——
                  // 那会被读成"点了没反应"。这里只留文案，说清是什么、为什么不能导。
                  <span aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                )}
                <span className="min-w-0">
                  <span className="block text-ui-base font-medium text-foreground">
                    {intl.formatMessage({ id: CATEGORY_LABEL_IDS[key] })}
                  </span>
                  <span className="block text-ui-sm text-foreground-subtle">
                    {key === "sessions" && selections.sessions && scan.status === "loading"
                      ? intl.formatMessage({ id: "externalImport.sessions.scanning" })
                      : key === "sessions" && selections.sessions && scan.status === "error"
                        ? intl.formatMessage({ id: "externalImport.sessions.scanFailed" })
                        : describeCategory(key)}
                  </span>
                </span>
              </label>

              {key === "sessions" && selections.sessions && scan.status === "ready" ? (
                <div className="flex flex-col gap-2 pl-7">
                  <span className="text-ui-sm text-foreground-subtle">
                    {sessionSummary && sessionSummary.total > 0
                      ? unmatchedCount > 0
                        ? intl.formatMessage(
                            { id: "externalImport.sessions.summary" },
                            {
                              total: sessionSummary.total,
                              matched: sessionSummary.matched,
                              unmatched: unmatchedCount,
                            },
                          )
                        : intl.formatMessage(
                            { id: "externalImport.sessions.allMatched" },
                            { total: sessionSummary.total },
                          )
                      : intl.formatMessage({ id: "externalImport.sessions.empty" })}
                  </span>
                  {unmatchedCount > 0 ? (
                    workspaceOptions.length > 0 ? (
                      <div className="flex items-center gap-2">
                        <span className="text-ui-sm text-foreground-subtle">
                          {intl.formatMessage({ id: "externalImport.sessions.targetLabel" })}
                        </span>
                        <Select
                          value={unmatchedTarget}
                          onValueChange={(value) => onUnmatchedTargetChange(source.id, value)}
                        >
                          <SelectTrigger size="sm" className="w-56">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {workspaceOptions.map((option) => (
                              <SelectItem key={option.workspacePath} value={option.workspacePath}>
                                {option.label || workspaceLeafLabel(option.workspacePath)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <span className="text-ui-sm text-foreground-subtle">
                        {intl.formatMessage({ id: "externalImport.sessions.noTarget" })}
                      </span>
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
