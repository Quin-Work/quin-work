/* @brand-check-exempt: 本文件注释解释各导入来源的品牌图标选择，其中 zcode 是上游同源产品，必须点名才能说明为什么借用 ZAI 图标。 */
import { ChevronRight, Loader2 } from "lucide-react";
import type {
  ExternalImportCategoryId,
  ExternalImportedSessionCandidate,
  ExternalImportSourceId,
  ExternalImportSourceStatus,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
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
  CursorMonoIcon,
  DeepSeekColorIcon,
  KimiMonoIcon,
  MinimaxColorIcon,
  PiMonoIcon,
  QoderColorIcon,
  TraeColorIcon,
  ZAIMonoIcon,
  type LobeBrandIcon,
} from "@/lib/lobeBrandIcons.js";
import { cn } from "@/components/lib/utils.js";
import reasonixColorIconUrl from "@/assets/import-source-icons/reasonix-color.svg";
import workbuddyColorIconUrl from "@/assets/import-source-icons/workbuddy-color.svg";
import { summarizeSessions, workspaceLeafLabel } from "@/settings/externalImportSessionTargets.js";
import { ExternalImportCategoryRow } from "@/settings/ExternalImportCategoryRow.js";
import {
  canImportCategory,
  countSelectedItems,
  EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER,
  type CategoryCheckState,
  type CategoryScanView,
} from "@/settings/externalImportPresentation.js";

/**
 * 「从应用导入」的单个来源行。
 *
 * 拆出来只为让两个文件各自可读：容器（ExternalImportSection）负责检测/扫描/导入编排，
 * 这里负责一个来源的折叠展开、各类目勾选状态、会话归属说明与不可导入原因。
 */

export type ScanState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; candidates: ExternalImportedSessionCandidate[] };

export const SOURCE_LABEL_IDS: Record<ExternalImportSourceId, string> = {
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
  reasonix: "externalImport.source.reasonix",
  cursor: "externalImport.source.cursor",
};

/**
 * WorkBuddy 彩色图标：来自 LobeHub 图标库同源静态包 @lobehub/icons-static-svg@1.107.0 的
 * workbuddy-color.svg（已打包为本地素材）。当前依赖 @lobehub/icons@5.23.1 尚未收录 WorkBuddy，
 * 6.x 改了子路径导出结构并声明 @lobehub/ui peer，不为此单独升级整个图标包。
 */
function WorkBuddyColorIcon({
  className,
  "aria-hidden": ariaHidden,
}: {
  className?: string;
  "aria-hidden"?: "true";
}) {
  return (
    <img
      src={workbuddyColorIconUrl}
      alt=""
      aria-hidden={ariaHidden}
      className={className}
      draggable={false}
    />
  );
}

/**
 * Reasonix 彩色图标：与 WorkBuddy 同理，@lobehub/icons@5.23.1 未收录 Reasonix，
 * 使用本地打包的静态 SVG（同源 @lobehub/icons-static-svg 特征）。
 */
function ReasonixColorIcon({
  className,
  "aria-hidden": ariaHidden,
}: {
  className?: string;
  "aria-hidden"?: "true";
}) {
  return (
    <img
      src={reasonixColorIconUrl}
      alt=""
      aria-hidden={ariaHidden}
      className={className}
      draggable={false}
    />
  );
}

/**
 * 来源徽章图标：统一用 LobeHub 品牌图标（https://lobehub.com/zh/icons）。
 *
 * 一个是「借代」而非同名品牌，属于刻意选择：`zcode` 是本产品的上游同源产品，
 * LobeHub 没有它的条目，用 `ZAI`（同属智谱生态）。`workbuddy` / `reasonix` 使用本地打包的
 * 静态 SVG（图标包尚未收录，见上方组件）。
 * 变体口径与 ProviderLogo 一致，见 @/lib/lobeBrandIcons.js。
 */
const SOURCE_BADGE_ICONS: Partial<Record<ExternalImportSourceId, LobeBrandIcon>> = {
  "claude-code": ClaudeCodeColorIcon,
  codex: CodexMonoIcon,
  "kimi-code": KimiMonoIcon,
  "minimax-code": MinimaxColorIcon,
  trae: TraeColorIcon,
  "deepseek-harness": DeepSeekColorIcon,
  qoder: QoderColorIcon,
  pi: PiMonoIcon,
  zcode: ZAIMonoIcon,
  workbuddy: WorkBuddyColorIcon,
  reasonix: ReasonixColorIcon,
  cursor: CursorMonoIcon,
};

function SourceBadge({ id }: { id: ExternalImportSourceId }) {
  const Icon = SOURCE_BADGE_ICONS[id];
  return Icon ? <Icon className="size-4" aria-hidden="true" /> : <>{id}</>;
}

/** 把会话扫描态折算成类目行使用的通用扫描视图。 */
function sessionScanToCategoryView(scan: ScanState): CategoryScanView {
  switch (scan.status) {
    case "idle":
      return { status: "idle" };
    case "loading":
      return { status: "loading" };
    case "error":
      return { status: "error" };
    case "ready":
      return { status: "ready" };
  }
}

/** 来源是否存在「当前就可导入」的类目：已勾选、受支持、有新增且扫描已就绪。 */
function isSourceRunnable(params: {
  source: ExternalImportSourceStatus;
  selected: CategoryCheckState;
  sessionScan: ScanState;
  categoryScans: Partial<Record<ExternalImportCategoryId, CategoryScanView>>;
}): boolean {
  const { source, selected, sessionScan, categoryScans } = params;
  if (!source.detected) return false;
  const sessionsImportable =
    canImportCategory(source, "sessions", selected) &&
    sessionScan.status === "ready" &&
    summarizeSessions(sessionScan.candidates).total > 0;
  if (sessionsImportable) return true;
  return EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER.some(
    (category) =>
      category !== "sessions" &&
      canImportCategory(source, category, selected) &&
      categoryScans[category]?.status === "ready",
  );
}

export interface ExternalImportSourceRowProps {
  source: ExternalImportSourceStatus;
  expanded: boolean;
  selected: CategoryCheckState;
  sessionScan: ScanState;
  categoryScans: Partial<Record<ExternalImportCategoryId, CategoryScanView>>;
  completed: Partial<Record<ExternalImportCategoryId, number>>;
  importing: boolean;
  anyImporting: boolean;
  unmatchedTarget: string;
  workspaceOptions: readonly AutomationProjectOption[];
  onToggleExpand: (sourceId: ExternalImportSourceId) => void;
  onToggleCategory: (
    sourceId: ExternalImportSourceId,
    category: ExternalImportCategoryId,
    value: boolean,
  ) => void;
  onUnmatchedTargetChange: (sourceId: ExternalImportSourceId, value: string) => void;
  onImport: (source: ExternalImportSourceStatus) => void;
  onOpenCategoryChange?: (
    sourceId: ExternalImportSourceId,
    category: ExternalImportCategoryId,
    open: boolean,
  ) => void;
}

export function ExternalImportSourceRow({
  source,
  expanded,
  selected,
  sessionScan,
  categoryScans,
  completed,
  importing,
  anyImporting,
  unmatchedTarget,
  workspaceOptions,
  onToggleExpand,
  onToggleCategory,
  onUnmatchedTargetChange,
  onImport,
}: ExternalImportSourceRowProps) {
  const { intl } = useQuinIntl();
  const selectedCount = countSelectedItems(source, selected);
  const runnable = isSourceRunnable({
    source,
    selected,
    sessionScan,
    categoryScans,
  });

  // 会话类目：只有勾选且扫描就绪时才展示归属摘要与未匹配目标工作区选择。
  const sessionSummary =
    sessionScan.status === "ready" ? summarizeSessions(sessionScan.candidates) : null;
  const unmatchedCount = sessionSummary ? sessionSummary.total - sessionSummary.matched : 0;
  const categoryDisabled = !source.detected || anyImporting;

  return (
    <div className="border-b border-border last:border-b-0">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          onClick={() => onToggleExpand(source.id)}
          aria-expanded={expanded}
        >
          <ChevronRight
            className={cn(
              "size-4 shrink-0 text-foreground-subtle transition-transform",
              expanded && "rotate-90",
            )}
            aria-hidden="true"
          />
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border text-ui-xs font-semibold">
            <SourceBadge id={source.id} />
          </span>
          <span className="truncate text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: SOURCE_LABEL_IDS[source.id] })}
          </span>
          {!source.detected ? (
            <span className="shrink-0 text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "externalImport.notDetected" })}
            </span>
          ) : null}
          <span className="ml-auto shrink-0 pl-2 text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "externalImport.selected" }, { count: selectedCount })}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!runnable || anyImporting}
            onClick={() => onImport(source)}
          >
            {importing ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {intl.formatMessage({ id: "externalImport.import" })}
          </Button>
        </div>
      </div>

      {expanded ? (
        <div className="flex flex-col gap-3 border-t border-border px-6 py-3">
          {EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER.map((category) => {
            const isSessions = category === "sessions";
            const scanView = isSessions
              ? sessionScanToCategoryView(sessionScan)
              : categoryScans[category];
            return (
              <ExternalImportCategoryRow
                key={category}
                category={category}
                source={source}
                selected={selected[category] === true}
                scan={scanView}
                completedCount={completed[category]}
                importing={importing}
                disabled={categoryDisabled}
                onToggle={(value) => onToggleCategory(source.id, category, value)}
              >
                {isSessions && selected.sessions && sessionScan.status === "ready" ? (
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
                    {sessionSummary && sessionSummary.total > 0 && unmatchedCount > 0 ? (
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
              </ExternalImportCategoryRow>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
