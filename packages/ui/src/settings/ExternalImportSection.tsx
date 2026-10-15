import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type { ExternalImportInspectResult, ExternalImportSourceStatus } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { usePlatform } from "@/hooks/usePlatform.js";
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
import { logger } from "@/logger.js";

/**
 * 数据导入「从应用导入」（外部编码工具：Claude Code / Codex / Kimi Code / Qoder /
 * MiniMax Code / Trae / DeepSeek Harness / PI 及上游同源产品与 WorkBuddy）。
 *
 * 检测与解析在 Desktop main（要读其它应用的家目录）；这里只做勾选与报告。
 * 导入是**加法**：不建立自动同步，也不改动来源产品的数据。
 * 任务记录 / 定时任务目前仅检测计数——解析器未落地前不可勾选导入，
 * 宁可明确说"暂不支持"，也不给一个导入了但打不开的假成功。
 *
 * 记忆落库走 memoryService 正常写入路径：main 只带回内容，这里找到当前
 * workspace 的记忆域后逐条写入。
 */

type CategoryKey = "sessions" | "automations" | "memory" | "mcp";

const SOURCE_LABEL_IDS: Record<ExternalImportSourceStatus["id"], string> = {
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

/** 兜底：万一将来新增的来源没有配图标，退回两字母缩写，而不是渲染空白。 */
const SOURCE_BADGE_TEXT: Partial<Record<ExternalImportSourceStatus["id"], string>> = {};

function SourceBadge({ id }: { id: ExternalImportSourceStatus["id"] }) {
  const Icon = SOURCE_BADGE_ICONS[id];
  if (Icon) {
    return <Icon className="size-4" aria-hidden="true" />;
  }
  return <>{SOURCE_BADGE_TEXT[id]}</>;
}

const CATEGORY_LABEL_IDS: Record<CategoryKey, string> = {
  sessions: "externalImport.category.sessions",
  automations: "externalImport.category.automations",
  memory: "externalImport.category.memory",
  mcp: "externalImport.category.mcp",
};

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
  const [inspect, setInspect] = useState<ExternalImportInspectResult | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [runningSource, setRunningSource] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, { mcp: boolean; memory: boolean }>>({});
  const [lastReport, setLastReport] = useState<string | null>(null);

  const detect = useCallback(async () => {
    if (!capability) return;
    setDetecting(true);
    try {
      const result = await capability.inspect();
      setInspect(result);
      setSelected((previous) => {
        const next = { ...previous };
        for (const source of result.sources) {
          next[source.id] = next[source.id] ?? { mcp: false, memory: false };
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

  const runImport = useCallback(
    async (source: ExternalImportSourceStatus) => {
      if (!capability || !workspacePath) return;
      const selections = selected[source.id] ?? { mcp: false, memory: false };
      if (!selections.mcp && !selections.memory) return;
      setRunningSource(source.id);
      setLastReport(null);
      try {
        const result = await capability.run({
          sourceId: source.id,
          workspacePath,
          importMcp: selections.mcp,
          importMemory: selections.memory,
        });

        let memoryImported = 0;
        const memoryService = taskServices?.memoryService;
        if (result.memoryItems.length > 0 && memoryService) {
          try {
            const workspaces = await memoryService.listProjectMemories();
            const target =
              workspaces?.find((workspace) => workspace.id === workspacePath) ??
              workspaces?.[0];
            for (const item of result.memoryItems) {
              if (!target) break;
              await memoryService.writeProjectMemoryFile({
                workspaceId: target.id,
                fileName: item.fileName,
                content: item.content,
              });
              memoryImported += 1;
            }
          } catch (error) {
            logger.warn("[ExternalImport] 记忆写入失败", error);
          }
        }

        const parts: string[] = [
          intl.formatMessage(
            { id: "externalImport.report.mcp" },
            { count: result.importedMcp },
          ),
          intl.formatMessage(
            { id: "externalImport.report.memory" },
            { count: memoryImported },
          ),
        ];
        if (result.errors.length > 0) {
          parts.push(intl.formatMessage({ id: "externalImport.report.errors" }));
        }
        setLastReport(parts.join(" "));
        await detect();
      } catch (error) {
        logger.warn("[ExternalImport] 导入失败", error);
        setLastReport(intl.formatMessage({ id: "externalImport.report.failed" }));
      } finally {
        setRunningSource(null);
      }
    },
    [capability, detect, intl, selected, taskServices, workspacePath],
  );

  if (!capability) return null;

  const sources = inspect?.sources ?? [];

  const describeCategory = (source: ExternalImportSourceStatus, key: CategoryKey): string => {
    const status = source.categories[key];
    if (!source.detected || !status.found || status.count === 0) {
      return intl.formatMessage({ id: "externalImport.category.empty" });
    }
    return intl.formatMessage(
      {
        id: status.supported
          ? "externalImport.category.found"
          : "externalImport.category.unsupported",
      },
      { count: status.count },
    );
  };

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
          {sources.map((source) => {
            const selections = selected[source.id] ?? { mcp: false, memory: false };
            const selectedCount =
              (selections.mcp && source.categories.mcp.found ? 1 : 0) +
              (selections.memory && source.categories.memory.found ? 1 : 0);
            const runnable =
              source.detected &&
              ((selections.mcp && source.categories.mcp.found) ||
                (selections.memory && source.categories.memory.found));
            return (
              <div key={source.id} className="border-b border-border last:border-b-0">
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
                      {intl.formatMessage(
                        { id: "externalImport.selected" },
                        { count: selectedCount },
                      )}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!runnable || runningSource !== null}
                      onClick={() => void runImport(source)}
                    >
                      {runningSource === source.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : null}
                      {intl.formatMessage({ id: "externalImport.import" })}
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col border-t border-border">
                  {(Object.keys(CATEGORY_LABEL_IDS) as CategoryKey[]).map((key) => {
                    const status = source.categories[key];
                    const checkable = key === "mcp" || key === "memory";
                    const checked =
                      key === "mcp" ? selections.mcp : key === "memory" ? selections.memory : false;
                    return (
                      <label
                        key={key}
                        className="flex cursor-pointer items-start gap-3 border-b border-border px-6 py-3 last:border-b-0"
                      >
                        {checkable ? (
                          <Checkbox
                            checked={checked}
                            disabled={!source.detected || !status.found}
                            onCheckedChange={(next) => {
                              setSelected((previous) => ({
                                ...previous,
                                [source.id]: {
                                  mcp: key === "mcp" ? Boolean(next) : previous[source.id]?.mcp ?? false,
                                  memory:
                                    key === "memory" ? Boolean(next) : previous[source.id]?.memory ?? false,
                                },
                              }));
                            }}
                          />
                        ) : (
                          // 「任务记录 / 定时任务」这两类还没有解析器（supported=false），本就不可勾选。
                          // 这里此前渲染的是一个与复选框同形的实线灰方块，用户会当成"点了没反应的复选框"。
                          // 改成虚线边框 + 降低存在感，读起来才像"占位说明"而不是"坏掉的控件"。
                          <span
                            aria-hidden="true"
                            className="size-4 shrink-0 rounded-sm border border-dashed border-border opacity-30"
                          />
                        )}
                        <span className="min-w-0">
                          <span className="block text-ui-base font-medium text-foreground">
                            {intl.formatMessage({ id: CATEGORY_LABEL_IDS[key] })}
                          </span>
                          <span className="block text-ui-sm text-foreground-subtle">
                            {describeCategory(source, key)}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {lastReport ? (
          <p className="text-ui-sm text-foreground-subtle">{lastReport}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
