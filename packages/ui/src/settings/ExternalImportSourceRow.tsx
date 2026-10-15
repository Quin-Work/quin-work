/* @brand-check-exempt: 本文件注释解释各导入来源的品牌图标选择，其中 zcode 是上游同源产品，必须点名才能说明为什么借用 ZAI 图标。 */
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
  selected: boolean;
  scan: ScanState;
  /** 已归一化的「路径 → 工作区」索引，与落库时的归属判定同源。 */
  workspaceIndex: ReadonlyMap<string, string>;
  unmatchedTarget: string;
  workspaceOptions: readonly AutomationProjectOption[];
  running: boolean;
  anyRunning: boolean;
  onToggleSessions: (sourceId: ExternalImportSourceStatus["id"], value: boolean) => void;
  onUnmatchedTargetChange: (sourceId: ExternalImportSourceStatus["id"], value: string) => void;
  onImport: (source: ExternalImportSourceStatus) => void;
}

export function ExternalImportSourceRow({
  source,
  selected,
  scan,
  workspaceIndex,
  unmatchedTarget,
  workspaceOptions,
  running,
  anyRunning,
  onToggleSessions,
  onUnmatchedTargetChange,
  onImport,
}: ExternalImportSourceRowProps) {
  const { intl } = useQuinIntl();
  const sessions = source.sessions;

  const describeSessions = (): string => {
    if (sessions.supported) {
      if (!source.detected || !sessions.found || sessions.count === 0) {
        return intl.formatMessage({ id: "externalImport.category.empty" });
      }
      return intl.formatMessage({ id: "externalImport.category.found" }, { count: sessions.count });
    }
    // 不支持时必须说清"为什么"，而不是给一句泛泛的"暂不支持"——
    // 用户看到的是灰掉的入口，得知道它是设计如此还是坏了。
    if (sessions.reason === "memorySummaryOnly" && sessions.count > 0) {
      return intl.formatMessage(
        { id: "externalImport.category.memorySummaryOnly" },
        { count: sessions.count },
      );
    }
    return intl.formatMessage({ id: "externalImport.category.empty" });
  };

  const sessionSummary = scan.status === "ready" ? summarizeSessions(scan.candidates, workspaceIndex) : null;
  const unmatchedCount = sessionSummary ? sessionSummary.total - sessionSummary.matched : 0;
  const selectedCount = selected && sessionSummary ? sessionSummary.total : 0;
  const hasImportableSessions = selected && sessionSummary !== null && sessionSummary.total > 0;
  const runnable = source.detected && hasImportableSessions;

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
      <div className="flex flex-col gap-2 border-t border-border px-6 py-3">
        <label className="flex cursor-pointer items-start gap-3">
          {sessions.supported ? (
            <Checkbox
              checked={selected}
              disabled={!source.detected || !sessions.found || sessions.count === 0}
              onCheckedChange={(next) => onToggleSessions(source.id, Boolean(next))}
            />
          ) : (
            // 不可导入的来源不再渲染"长得像复选框的灰方块"——
            // 那会被读成"点了没反应"。这里只留文案，说清是什么、为什么不能导。
            <span aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          )}
          <span className="min-w-0">
            <span className="block text-ui-base font-medium text-foreground">
              {intl.formatMessage({ id: "externalImport.category.sessions" })}
            </span>
            <span className="block text-ui-sm text-foreground-subtle">
              {selected && scan.status === "loading"
                ? intl.formatMessage({ id: "externalImport.sessions.scanning" })
                : selected && scan.status === "error"
                  ? intl.formatMessage({ id: "externalImport.sessions.scanFailed" })
                  : describeSessions()}
            </span>
          </span>
        </label>

        {selected && scan.status === "ready" ? (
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
    </div>
  );
}
