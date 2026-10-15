import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type { ExternalImportInspectResult, ExternalImportSourceStatus } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useAutomationProjectOptions } from "@/hooks/useAutomationProjectOptions.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  ExternalImportSourceRow,
  type ScanState,
} from "@/settings/ExternalImportSourceRow.js";
import {
  normalizeWorkspacePath,
  persistExternalSessions,
  resolveTargetWorkspacePath,
} from "@/settings/externalImportSessionTargets.js";
import { logger } from "@/logger.js";

/**
 * 数据导入「从应用导入」（外部编码工具：Claude Code / Codex / Kimi Code / Qoder /
 * MiniMax Code / Trae / DeepSeek Harness / PI 及上游同源产品与 WorkBuddy）。
 *
 * 只导入**会话记录**：检测与解析在 Desktop main（要读其它应用的家目录）；这里负责勾选、
 * 工作区归属决策、调用服务面落库与报告。导入是**加法**：不建立自动同步，也不改动来源产品的数据。
 *
 * 会话的归属按「先按原路径匹配 Quin 已有工作区，匹配不到让用户指定目标工作区」处理：
 * 匹配在 renderer 做（只有这里知道用户开了哪些项目），main 只按给定归属解析正文。
 *
 * 落库走 quinTaskService 的正常写入路径：main 只带回内容，这里找到目标 workspace 后逐条写入。
 */

function tryUseTaskServices() {
  try {
    return useBaseWorkspaceServices();
  } catch {
    return null;
  }
}

export function ExternalImportSection({
  workspacePath,
  workspaceIdentity,
}: {
  workspacePath: string | null;
  workspaceIdentity?: string;
}) {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const capability = platform.externalImport;
  const taskServices = tryUseTaskServices();
  const workspaceOptions = useAutomationProjectOptions();
  const [inspect, setInspect] = useState<ExternalImportInspectResult | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [runningSource, setRunningSource] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [scans, setScans] = useState<Record<string, ScanState>>({});
  /** 未匹配到原工作区的会话导入到哪里；缺省是当前 workspace。 */
  const [unmatchedTargets, setUnmatchedTargets] = useState<Record<string, string>>({});
  const [lastReport, setLastReport] = useState<string | null>(null);

  const workspaceIndex = useMemo(() => {
    const index = new Map<string, string>();
    for (const option of workspaceOptions) {
      index.set(normalizeWorkspacePath(option.workspacePath), option.workspacePath);
    }
    return index;
  }, [workspaceOptions]);

  const defaultUnmatchedTarget = useMemo(() => {
    if (workspacePath && workspaceIndex.has(normalizeWorkspacePath(workspacePath))) {
      return workspacePath;
    }
    return workspaceOptions[0]?.workspacePath ?? "";
  }, [workspaceIndex, workspaceOptions, workspacePath]);

  const detect = useCallback(async () => {
    if (!capability) return;
    setDetecting(true);
    try {
      const result = await capability.inspect();
      setInspect(result);
      setSelected((previous) => {
        const next = { ...previous };
        for (const source of result.sources) {
          next[source.id] = next[source.id] ?? false;
        }
        return next;
      });
    } catch (error) {
      logger.warn("[ExternalImport] 检测失败", error);
    } finally {
      setDetecting(false);
    }
  }, [capability]);

  useEffect(() => {
    void detect();
  }, [detect]);

  const scanSessions = useCallback(
    async (sourceId: ExternalImportSourceStatus["id"]) => {
      if (!capability) return;
      setScans((previous) => ({ ...previous, [sourceId]: { status: "loading" } }));
      try {
        const result = await capability.scanSessions({ sourceId });
        setScans((previous) => ({
          ...previous,
          [sourceId]: { status: "ready", candidates: result.candidates },
        }));
      } catch (error) {
        logger.warn("[ExternalImport] 扫描会话记录失败", error);
        setScans((previous) => ({ ...previous, [sourceId]: { status: "error" } }));
      }
    },
    [capability],
  );

  const handleToggleSessions = useCallback(
    (sourceId: ExternalImportSourceStatus["id"], value: boolean) => {
      setSelected((previous) => ({ ...previous, [sourceId]: value }));
      // 勾选会话记录才去扫：扫描要真读一遍来源日志，不该在打开设置页时就替用户做掉。
      if (value && !scans[sourceId]) {
        void scanSessions(sourceId);
      }
    },
    [scanSessions, scans],
  );

  const handleUnmatchedTargetChange = useCallback(
    (sourceId: ExternalImportSourceStatus["id"], value: string) => {
      setUnmatchedTargets((previous) => ({ ...previous, [sourceId]: value }));
    },
    [],
  );

  const runImport = useCallback(
    async (source: ExternalImportSourceStatus) => {
      if (!capability || !workspacePath) return;
      const scan = scans[source.id];
      const importableCandidates =
        scan?.status === "ready"
          ? scan.candidates.filter((candidate) => candidate.messageCount > 0)
          : [];
      if (importableCandidates.length === 0) return;

      const unmatchedTarget = unmatchedTargets[source.id] ?? defaultUnmatchedTarget;
      const sessionTargets: Array<{ sessionId: string; workspacePath: string }> = [];
      for (const candidate of importableCandidates) {
        const target = resolveTargetWorkspacePath({ candidate, workspaceIndex, unmatchedTarget });
        if (target) {
          sessionTargets.push({ sessionId: candidate.sessionId, workspacePath: target });
        }
      }

      setRunningSource(source.id);
      setLastReport(null);
      try {
        const result = await capability.run({
          sourceId: source.id,
          workspacePath,
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
          sessionTargets,
        });

        const sessions = await persistExternalSessions({
          sessions: result.sessionItems,
          quinTaskService: taskServices?.quinTaskService,
          workspacePath,
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
        });

        const parts: string[] = [
          intl.formatMessage({ id: "externalImport.report.sessions" }, { count: sessions.imported }),
        ];
        // 勾选的条数减去真正落库成功与明确失败的，剩下的都是"没导进去"：
        // 没匹配到项目、来源侧已不存在、或落库被拒。报告必须把它们算上，
        // 否则用户会以为条数对不上。
        const sessionsSkipped = importableCandidates.length - sessions.imported - sessions.failed;
        if (sessionsSkipped > 0) {
          parts.push(
            intl.formatMessage(
              { id: "externalImport.report.sessionsSkipped" },
              { count: sessionsSkipped },
            ),
          );
        }
        if (sessions.failed > 0) {
          parts.push(
            intl.formatMessage(
              { id: "externalImport.report.sessionsFailed" },
              { count: sessions.failed },
            ),
          );
        }
        if (result.errors.length > 0) {
          parts.push(intl.formatMessage({ id: "externalImport.report.errors" }));
        }
        setLastReport(parts.join(" "));
        // 导入后重扫：来源侧的条数/归属可能变化，让用户看到最新事实。
        void scanSessions(source.id);
        await detect();
      } catch (error) {
        logger.warn("[ExternalImport] 导入失败", error);
        setLastReport(intl.formatMessage({ id: "externalImport.report.failed" }));
      } finally {
        setRunningSource(null);
      }
    },
    [
      capability,
      defaultUnmatchedTarget,
      detect,
      intl,
      scanSessions,
      scans,
      taskServices,
      unmatchedTargets,
      workspaceIdentity,
      workspaceIndex,
      workspacePath,
    ],
  );

  if (!capability) return null;

  const sources = inspect?.sources ?? [];

  return (
    <Card data-external-import-section="true">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "externalImport.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "externalImport.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "externalImport.detectedApps" })}
          </span>
          <Button type="button" variant="ghost" size="sm" disabled={detecting} onClick={() => void detect()}>
            {detecting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            {intl.formatMessage({ id: "externalImport.redetect" })}
          </Button>
        </div>

        {sources.length === 0 && !detecting ? (
          <p className="py-4 text-center text-ui-base text-foreground-subtlest">
            {intl.formatMessage({ id: "externalImport.empty" })}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-border">
          {sources.map((source) => (
            <ExternalImportSourceRow
              key={source.id}
              source={source}
              selected={selected[source.id] ?? false}
              scan={scans[source.id] ?? { status: "idle" }}
              workspaceIndex={workspaceIndex}
              unmatchedTarget={unmatchedTargets[source.id] ?? defaultUnmatchedTarget}
              workspaceOptions={workspaceOptions}
              running={runningSource === source.id}
              anyRunning={runningSource !== null}
              onToggleSessions={handleToggleSessions}
              onUnmatchedTargetChange={handleUnmatchedTargetChange}
              onImport={runImport}
            />
          ))}
        </div>

        {lastReport ? (
          <p className="text-ui-sm text-foreground-subtle">{lastReport}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
