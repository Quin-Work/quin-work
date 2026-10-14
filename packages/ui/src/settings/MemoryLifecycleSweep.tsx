import { AlertTriangle, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { TID_MEMORY_SWEEP, TID_MEMORY_SWEEP_APPLY, TID_MEMORY_SWEEP_DISMISS } from "@luan/shared";
import type { ProjectMemoryFileSummary } from "@luan/services";

/**
 * 记忆的**生命周期建议**（PRD-Luan-Work.md FR-18.M3 的界面呈现）。
 *
 * 判定逻辑与服务端/CLI 共用 `@luan/shared` 的同一套规则，但这里只呈现**元数据可判定的两类**：
 * `invalidated`（已被推翻）与已过 `expiresAt`（TTL 到期）。重复项检测要读正文，
 * 留给 CLI 的 `luan memory sweep`——界面上假装能判重复会是更糟的谎。
 *
 * 交互上有两条刻意的选择：
 * - **默认不删**：先把候选摆出来，点「清理这些条目」才动手（记忆删除不可恢复）；
 * - **逐条删除**：复用已有的单条删除通道，不新开"批量删除"后端路径——
 *   批量入口一旦存在，就容易绕过"每条都要能追责"的既有约束。
 */
export interface MemoryLifecycleSweepProps {
  files: readonly ProjectMemoryFileSummary[];
  onDeleteFile(fileName: string): Promise<void>;
  /** 全部处理完后刷新目录（由调用方负责）。 */
  onDone(): Promise<void> | void;
}

interface SweepCandidate {
  fileName: string;
  reason: "expired" | "invalidated";
  detail: string;
}

export function MemoryLifecycleSweep({ files, onDeleteFile, onDone }: MemoryLifecycleSweepProps) {
  const { intl } = useLuanIntl();
  // 日期跟随**应用语言**而不是系统区域（FR-9.7）：`toLocaleDateString()` 会跟随系统，
  // 中文界面 + 英文系统上就会漏出 `9/21/2026` 这种写法。
  const formatters = useLocaleFormatters();
  const [dismissed, setDismissed] = useState(false);
  const [applying, setApplying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const candidates = useMemo<SweepCandidate[]>(() => {
    const nowMs = Date.now();
    const result: SweepCandidate[] = [];
    for (const file of files) {
      if (file.kind === "index") continue;
      if (file.invalidated === true) {
        result.push({
          detail: intl.formatMessage({ id: "settings.memory.sweep.reason.invalidated" }),
          fileName: file.name,
          reason: "invalidated",
        });
        continue;
      }
      if (file.expiresAtMs !== undefined && file.expiresAtMs <= nowMs) {
        result.push({
          detail: intl.formatMessage(
            { id: "settings.memory.sweep.reason.expired" },
            { date: formatters.date(file.expiresAtMs) },
          ),
          fileName: file.name,
          reason: "expired",
        });
      }
    }
    return result;
  }, [files, formatters, intl]);

  const apply = useCallback(async (): Promise<void> => {
    setApplying(true);
    setErrorMessage(null);
    try {
      for (const candidate of candidates) {
        await onDeleteFile(candidate.fileName);
      }
      await onDone();
      setDismissed(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setApplying(false);
    }
  }, [candidates, onDeleteFile, onDone]);

  if (dismissed || candidates.length === 0) return null;

  return (
    <div
      className="space-y-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2"
      data-testid={TID_MEMORY_SWEEP}
      data-memory-sweep-count={candidates.length}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
        <div className="min-w-0">
          <div className="text-ui-base text-foreground">
            {intl.formatMessage(
              { id: "settings.memory.sweep.title" },
              { count: candidates.length },
            )}
          </div>
          <ul className="mt-1 space-y-0.5 text-ui-xs text-foreground-subtle">
            {candidates.map((candidate) => (
              <li key={candidate.fileName} className="break-all">
                {candidate.fileName} — {candidate.detail}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {errorMessage ? <p className="text-ui-xs text-destructive">{errorMessage}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 rounded-md bg-background"
          data-testid={TID_MEMORY_SWEEP_APPLY}
          disabled={applying}
          onClick={() => void apply()}
        >
          <Trash2 className="size-3" aria-hidden="true" />
          <span className="ms-1">{intl.formatMessage({ id: "settings.memory.sweep.apply" })}</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 rounded-md"
          data-testid={TID_MEMORY_SWEEP_DISMISS}
          disabled={applying}
          onClick={() => setDismissed(true)}
        >
          {intl.formatMessage({ id: "settings.memory.sweep.dismiss" })}
        </Button>
      </div>
    </div>
  );
}
