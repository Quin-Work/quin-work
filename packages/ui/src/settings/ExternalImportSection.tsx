import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type {
  ExternalImportCategoryId,
  ExternalImportCategoryScanResult,
  ExternalImportInspectResult,
  ExternalImportSourceId,
  ExternalImportSourceStatus,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { ExternalImportSourceRow, type ScanState } from "@/settings/ExternalImportSourceRow.js";
import {
  normalizeWorkspacePath,
  persistExternalSessions,
  resolveSessionImportTargets,
} from "@/settings/externalImportSessionTargets.js";
import {
  defaultSelectedCategories,
  EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER,
  type CategoryCheckState,
  type CategoryScanView,
} from "@/settings/externalImportPresentation.js";
import {
  importExternalAutomations,
  importExternalCapabilities,
  importExternalMemory,
  importExternalProjects,
  type CategoryImportOutcome,
} from "@/settings/externalImportCategoryImport.js";
import { useExternalImportWorkspaceOptions } from "@/settings/useExternalImportWorkspaceOptions.js";
import { logger } from "@/logger.js";

/**
 * 数据导入「从应用导入」（外部编码工具：Claude Code / Codex / Kimi Code / Qoder /
 * MiniMax Code / Trae / DeepSeek Harness / PI / Reasonix 及上游同源产品与 WorkBuddy）。
 *
 * 检测与解析都在 Desktop main（要读其它应用的家目录数据），这里负责按来源折叠展开、
 * 类目勾选、会话归属决策、调用服务面落库与报告。导入是**加法**：不建立自动同步，
 * 也不改动来源产品的数据。
 *
 * 会话的归属按「先按原路径匹配 Quin 已有工作区，匹配不到让用户指定目标工作区」处理：
 * 匹配在 renderer 做（只有这里知道用户开了哪些项目），main 只按给定归属解析正文。
 * 非会话类目（项目/定时任务/记忆/能力）由 main 扫描出结构化条目，这里经
 * externalImportCategoryImport 落库后 commitCategory 记账。
 */

type CompletedByCategory = Partial<Record<ExternalImportCategoryId, number>>;
type SelectionBySource = Partial<Record<ExternalImportSourceId, CategoryCheckState>>;
type SessionScanBySource = Partial<Record<ExternalImportSourceId, ScanState>>;
type CategoryScanByKey = Partial<Record<string, CategoryScanView>>;
type CategoryResultByKey = Partial<Record<string, ExternalImportCategoryScanResult>>;
type CompletedBySource = Partial<Record<ExternalImportSourceId, CompletedByCategory>>;
type ExpandBySource = Partial<Record<ExternalImportSourceId, boolean>>;
type ImportingBySource = Partial<Record<ExternalImportSourceId, boolean>>;
type UnmatchedTargetBySource = Partial<Record<ExternalImportSourceId, string>>;

/** 全不勾的默认选择（来源尚未出现在检测结果时的兜底）。 */
const EMPTY_CATEGORY_SELECTION: CategoryCheckState = {
  sessions: false, projects: false, automations: false, memory: false, capabilities: false,
};

/** 扫描态/扫描结果/完成态的复合键：同一个类目键在不同来源间不会互相覆盖。 */
function categoryScanKey(sourceId: ExternalImportSourceId, category: ExternalImportCategoryId): string {
  return `${sourceId}:${category}`;
}

/** 某来源某类目的「新增总数」：会话沿用旧字段投影，其它类目读各自的 total。 */
function categoryTotal(source: ExternalImportSourceStatus, category: ExternalImportCategoryId): number {
  return category === "sessions" ? source.sessions.count : source.categories[category].total;
}

/** 服务面只在本地 Host 下存在；缺席（如 Web 端）不能把整页带崩，按无服务降级。 */
function tryUseBaseServices() {
  try {
    return useBaseWorkspaceServices();
  } catch {
    return null;
  }
}

/** 删除某个复合键并返回新 map（保持不可变更新）。 */
function withoutKey<K>(map: Partial<Record<string, K>>, key: string): Partial<Record<string, K>> {
  const next = { ...map };
  delete next[key];
  return next;
}

/** 会话计数在旧字段 sessions 上，单独扣减以保持与 categories.sessions.total 投影一致。 */
function decrementSessionCount(sessions: ExternalImportSourceStatus["sessions"], imported: number): ExternalImportSourceStatus["sessions"] {
  const count = Math.max(0, sessions.count - imported);
  return sessions.supported ? { supported: true, found: sessions.found, count } : { supported: false, found: sessions.found, count, reason: sessions.reason };
}

/** 本地扣减某来源某类目的新增数：完成态下再次点击导入不会重复提交同一批条目。 */
function decrementCategoryTotal(inspect: ExternalImportInspectResult | null, sourceId: ExternalImportSourceId, category: ExternalImportCategoryId, imported: number): ExternalImportInspectResult | null {
  if (!inspect) return inspect;
  const sources = inspect.sources.map((source) => {
    if (source.id !== sourceId) return source;
    const status = source.categories[category];
    const next = { ...status, total: Math.max(0, status.total - imported) };
    const sessions = category === "sessions" ? decrementSessionCount(source.sessions, imported) : source.sessions;
    return { ...source, sessions, categories: { ...source.categories, [category]: next } };
  });
  return { ...inspect, sources };
}

export function ExternalImportSection({
  workspacePath,
  workspaceIdentity,
}: {
  workspacePath: string | null;
  workspaceIdentity?: string;
}) {
  const { intl } = useQuinIntl();
  const capability = usePlatform().externalImport;
  const services = tryUseBaseServices();
  const workspaceOptions = useExternalImportWorkspaceOptions();

  const [inspect, setInspect] = useState<ExternalImportInspectResult | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [importingSources, setImportingSources] = useState<ImportingBySource>({});
  const [expanded, setExpanded] = useState<ExpandBySource>({});
  const [selected, setSelected] = useState<SelectionBySource>({});
  const [sessionScans, setSessionScans] = useState<SessionScanBySource>({});
  const [categoryScans, setCategoryScans] = useState<CategoryScanByKey>({});
  const [categoryResults, setCategoryResults] = useState<CategoryResultByKey>({});
  const [completed, setCompleted] = useState<CompletedBySource>({});
  /** 未匹配到原工作区的会话导入到哪里；缺省是当前 workspace。 */
  const [unmatchedTargets, setUnmatchedTargets] = useState<UnmatchedTargetBySource>({});
  const [lastReport, setLastReport] = useState<string | null>(null);

  const sources = useMemo(() => inspect?.sources ?? [], [inspect]);

  const workspaceIndex = useMemo(
    () => new Map(workspaceOptions.map((option) => [normalizeWorkspacePath(option.workspacePath), option.workspacePath] as const)),
    [workspaceOptions],
  );

  const defaultUnmatchedTarget = useMemo(
    () =>
      workspacePath && workspaceIndex.has(normalizeWorkspacePath(workspacePath))
        ? workspacePath
        : (workspaceOptions[0]?.workspacePath ?? ""),
    [workspaceIndex, workspaceOptions, workspacePath],
  );

  const detect = useCallback(
    async (clearState = true) => {
      if (!capability) return;
      setDetecting(true);
      if (clearState) {
        // 重新检测清空扫描结果与完成态并收起所有来源，由用户重新展开触发全新扫描。
        setExpanded({});
        setCategoryScans({});
        setCategoryResults({});
        setSessionScans({});
        setCompleted({});
        setLastReport(null);
      }
      try {
        const result = await capability.inspect(workspacePath ? { workspacePath } : {});
        setInspect(result);
        setSelected((previous) => {
          const next = { ...previous };
          for (const source of result.sources) next[source.id] = defaultSelectedCategories(source);
          return next;
        });
      } catch (error) {
        logger.warn("[ExternalImport] 检测失败", error);
      } finally {
        setDetecting(false);
      }
    },
    // workspacePath 参与依赖：切换工作区后重新检测，避免用旧路径的检测结果配新路径的类目扫描。
    [capability, workspacePath],
  );

  useEffect(() => {
    void detect(true);
  }, [detect]);

  const scanSessions = useCallback(
    async (sourceId: ExternalImportSourceId) => {
      if (!capability) return;
      setSessionScans((previous) => ({ ...previous, [sourceId]: { status: "loading" } }));
      try {
        const result = await capability.scanSessions({ sourceId });
        setSessionScans((previous) => ({ ...previous, [sourceId]: { status: "ready", candidates: result.candidates } }));
      } catch (error) {
        logger.warn("[ExternalImport] 扫描会话记录失败", error);
        setSessionScans((previous) => ({ ...previous, [sourceId]: { status: "error" } }));
      }
    },
    [capability],
  );

  const scanCategory = useCallback(
    async (sourceId: ExternalImportSourceId, category: ExternalImportCategoryId): Promise<ExternalImportCategoryScanResult | undefined> => {
      if (!capability) return undefined;
      const key = categoryScanKey(sourceId, category);
      setCategoryScans((previous) => ({ ...previous, [key]: { status: "loading" } }));
      try {
        const result = await capability.scanCategory({
          sourceId, category, ...(workspacePath ? { workspacePath } : {}),
        });
        setCategoryResults((previous) => ({ ...previous, [key]: result }));
        setCategoryScans((previous) => ({ ...previous, [key]: { status: "ready" } }));
        return result;
      } catch (error) {
        logger.warn("[ExternalImport] 扫描类目失败", error);
        setCategoryScans((previous) => ({ ...previous, [key]: { status: "error" } }));
        return undefined;
      }
    },
    [capability, workspacePath],
  );

  /** 按需触发某来源某类目的首次扫描（展开 / 勾选时调用），不替用户提前扫描。 */
  const ensureCategoryScanned = useCallback(
    (source: ExternalImportSourceStatus, category: ExternalImportCategoryId) => {
      if (!source.categories[category].supported || categoryTotal(source, category) <= 0) return;
      if (category === "sessions") {
        if (!sessionScans[source.id]) void scanSessions(source.id);
      } else if (!categoryScans[categoryScanKey(source.id, category)]) void scanCategory(source.id, category);
    },
    [categoryScans, scanCategory, scanSessions, sessionScans],
  );

  const handleToggleExpand = useCallback(
    (sourceId: ExternalImportSourceId) => {
      const nextOpen = expanded[sourceId] !== true;
      setExpanded((previous) => ({ ...previous, [sourceId]: nextOpen }));
      const source = sources.find((item) => item.id === sourceId);
      if (!nextOpen || !source) return;
      const selection = selected[sourceId] ?? defaultSelectedCategories(source);
      for (const category of EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER) {
        if (selection[category]) ensureCategoryScanned(source, category);
      }
    },
    [ensureCategoryScanned, expanded, selected, sources],
  );

  const handleToggleCategory = useCallback(
    (sourceId: ExternalImportSourceId, category: ExternalImportCategoryId, value: boolean) => {
      setSelected((previous) => ({
        ...previous,
        [sourceId]: { ...(previous[sourceId] ?? EMPTY_CATEGORY_SELECTION), [category]: value },
      }));
      const source = value ? sources.find((item) => item.id === sourceId) : undefined;
      if (source) ensureCategoryScanned(source, category);
    },
    [ensureCategoryScanned, sources],
  );

  const handleUnmatchedTargetChange = useCallback((sourceId: ExternalImportSourceId, value: string) => {
    setUnmatchedTargets((previous) => ({ ...previous, [sourceId]: value }));
  }, []);

  /** 会话类目导入：旧链路（main 解析正文，renderer 按归属经 quinTaskService 落库）。 */
  const importSessions = useCallback(
    async (
      source: ExternalImportSourceStatus,
    ): Promise<{ imported: number; skipped: number; failed: number }> => {
      const scan = sessionScans[source.id];
      const candidates =
        scan?.status === "ready" ? scan.candidates.filter((item) => item.messageCount > 0) : [];
      if (!capability || candidates.length === 0) return { imported: 0, skipped: 0, failed: 0 };
      const unmatchedTarget = unmatchedTargets[source.id] ?? defaultUnmatchedTarget;
      // 会话带了来源端工作目录时，先幂等登记为 Quin 项目，导入后才能按 root 自动归入对应项目。
      const sessionTargets = await resolveSessionImportTargets({
        candidates, workspaceIndex, unmatchedTarget, projectService: services?.projectService,
      });
      const result = await capability.run({
        sourceId: source.id, workspacePath: workspacePath ?? "",
        ...(workspaceIdentity ? { workspaceIdentity } : {}), sessionTargets,
      });
      const persist = await persistExternalSessions({
        sessions: result.sessionItems, quinTaskService: services?.quinTaskService,
        workspacePath: workspacePath ?? "", ...(workspaceIdentity ? { workspaceIdentity } : {}),
      });
      // 勾选条数里没落库成功也没明确失败的，都是「没导进去」（未匹配、来源已删等）。
      const skipped = candidates.length - persist.imported - persist.failed;
      return { imported: persist.imported, skipped: Math.max(0, skipped) + result.skipped.length, failed: persist.failed + result.errors.length };
    },
    [capability, defaultUnmatchedTarget, services, sessionScans, unmatchedTargets, workspaceIdentity, workspaceIndex, workspacePath],
  );

  const runImport = useCallback(
    async (source: ExternalImportSourceStatus) => {
      if (!capability || importingSources[source.id]) return;
      const selection = selected[source.id] ?? defaultSelectedCategories(source);
      const parts: string[] = [];
      let totalImported = 0;
      let totalSkipped = 0;
      let totalFailed = 0;
      setImportingSources((previous) => ({ ...previous, [source.id]: true }));
      setLastReport(null);
      try {
        for (const category of EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER) {
          if (!selection[category]) continue;
          const status = source.categories[category];
          if (!status.supported || categoryTotal(source, category) <= 0) continue;

          if (category === "sessions") {
            const outcome = await importSessions(source);
            totalImported += outcome.imported; totalSkipped += outcome.skipped; totalFailed += outcome.failed;
            if (outcome.imported > 0) {
              setCompleted((previous) => ({ ...previous, [source.id]: { ...previous[source.id], sessions: outcome.imported } }));
              setInspect((previous) => decrementCategoryTotal(previous, source.id, "sessions", outcome.imported));
            }
            // 会话导入后重扫一次刷新剩余条数；不重新 inspect，完成态保留到用户重新检测。
            void scanSessions(source.id);
            continue;
          }

          // 非会话类目：优先用已扫描结果，没有则即时扫描一次。
          const key = categoryScanKey(source.id, category);
          const scanResult = categoryResults[key] ?? (await scanCategory(source.id, category));
          // 即时扫描失败：类目行已显示「检测失败」，整批报告也要计入失败，不能静默跳过。
          if (!scanResult) { totalFailed += 1; continue; }
          const items = scanResult.items; if (items.length === 0) continue;

          let outcome: CategoryImportOutcome;
          if (category === "projects") {
            const projectOutcome = await importExternalProjects({
              items: items.filter((item) => item.kind === "project"),
              projectService: services?.projectService,
            });
            outcome = projectOutcome;
            if (projectOutcome.created + projectOutcome.reused > 0) {
              const values = { created: projectOutcome.created, reused: projectOutcome.reused };
              parts.push(intl.formatMessage({ id: "externalImport.report.projectsCreated" }, values));
            }
          } else if (category === "automations") {
            outcome = await importExternalAutomations({
              items: items.filter((item) => item.kind === "automation"),
              agentService: services?.quinAgentService, currentWorkspacePath: workspacePath,
              ...(workspaceIdentity ? { currentWorkspaceIdentity: workspaceIdentity } : {}),
              workspaceOptions,
            });
          } else if (category === "memory") {
            outcome = await importExternalMemory({
              items: items.filter((item) => item.kind === "memory"),
              memoryService: services?.memoryService, currentWorkspacePath: workspacePath,
            });
          } else {
            outcome = await importExternalCapabilities({
              items: items.filter((item) => item.kind === "capability"),
              settingsSyncService: services?.settingsSyncService, workspacePath,
              ...(workspaceIdentity ? { workspaceIdentity } : {}),
            });
          }

          if (outcome.importedKeys.length > 0) {
            // 台账提交失败只影响下次检测是否重复显示；已落库结果、完成态与计数仍须保留，也不中断后续类目。
            try {
              await capability.commitCategory({ sourceId: source.id, category, keys: outcome.importedKeys });
            } catch (error) {
              logger.warn("[ExternalImport] 提交导入台账失败，已落库条目不受影响", error);
            }
          }
          totalImported += outcome.imported;
          const accounted = outcome.imported + outcome.skipped + outcome.failed;
          totalSkipped += outcome.skipped + Math.max(0, items.length - accounted);
          totalFailed += outcome.failed;

          if (outcome.imported > 0) {
            setCompleted((previous) => ({
              ...previous,
              [source.id]: { ...previous[source.id], [category]: outcome.imported },
            }));
            setInspect((previous) => decrementCategoryTotal(previous, source.id, category, outcome.imported));
            // 重扫同步剩余未提交条目；无剩余则清掉扫描结果/态，避免「有 total 却无扫描结果」死状态（完成态保留）。
            const remaining = await scanCategory(source.id, category);
            if (!remaining || remaining.items.length === 0) {
              setCategoryResults((previous) => withoutKey(previous, key));
              setCategoryScans((previous) => withoutKey(previous, key));
            }
          }
        }

        if (totalImported > 0) parts.push(intl.formatMessage({ id: "externalImport.report.importedItems" }, { count: totalImported }));
        if (totalSkipped > 0) {
          parts.push(intl.formatMessage({ id: "externalImport.report.skippedItems" }, { count: totalSkipped }));
        }
        if (totalFailed > 0) parts.push(intl.formatMessage({ id: "externalImport.report.errors" }));
        setLastReport(parts.length > 0 ? parts.join(" ") : null);
      } catch (error) {
        logger.warn("[ExternalImport] 导入失败", error);
        setLastReport(intl.formatMessage({ id: "externalImport.report.failed" }));
      } finally {
        setImportingSources((previous) => ({ ...previous, [source.id]: false }));
      }
    },
    [
      capability, categoryResults, importSessions, importingSources, intl, scanCategory,
      scanSessions, selected, services, workspaceIdentity, workspaceOptions, workspacePath,
    ],
  );

  if (!capability) return null;
  const anyImporting = Object.values(importingSources).some(Boolean);

  return (
    <Card data-external-import-section="true">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "externalImport.title" })}</CardTitle>
        <CardDescription>{intl.formatMessage({ id: "externalImport.description" })}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "externalImport.detectedApps" })}
          </span>
          <Button type="button" variant="ghost" size="sm" disabled={detecting} onClick={() => void detect(true)}>
            {detecting ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            {intl.formatMessage({ id: "externalImport.redetect" })}
          </Button>
        </div>

        {sources.length === 0 && !detecting ? (
          <p className="py-4 text-center text-ui-base text-foreground-subtlest">
            {intl.formatMessage({ id: "externalImport.empty" })}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-border">
          {sources.map((source) => {
            const sourceScans: Partial<Record<ExternalImportCategoryId, CategoryScanView>> = {};
            for (const category of EXTERNAL_IMPORT_VISIBLE_CATEGORY_ORDER) {
              const view = categoryScans[categoryScanKey(source.id, category)];
              if (view) sourceScans[category] = view;
            }
            return (
              <ExternalImportSourceRow
                key={source.id}
                source={source}
                expanded={expanded[source.id] === true}
                selected={selected[source.id] ?? defaultSelectedCategories(source)}
                sessionScan={sessionScans[source.id] ?? { status: "idle" }}
                categoryScans={sourceScans}
                completed={completed[source.id] ?? {}}
                importing={importingSources[source.id] === true}
                anyImporting={anyImporting}
                unmatchedTarget={unmatchedTargets[source.id] ?? defaultUnmatchedTarget}
                workspaceOptions={workspaceOptions}
                onToggleExpand={handleToggleExpand}
                onToggleCategory={handleToggleCategory}
                onUnmatchedTargetChange={handleUnmatchedTargetChange}
                onImport={(target) => void runImport(target)}
              />
            );
          })}
        </div>

        {lastReport ? <p className="text-ui-sm text-foreground-subtle">{lastReport}</p> : null}
      </CardContent>
    </Card>
  );
}
