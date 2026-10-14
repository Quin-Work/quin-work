import { useState } from "react";
import { Button } from "@/components/ui/button.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useServices } from "@/hooks/useServices.js";
import { logger } from "@/logger.js";

/**
 * 「导出成本明细」（PRD-Quin-Work.md FR-10.11）的界面入口。
 *
 * 三条判断：
 *
 * 1. **内容有界**：协议单帧 1 MiB，所以界面路径只取有界的一段（服务端裁定上限），
 *    取满时如实告诉用户"可能还有更早的记录"并指向 CLI 的完整导出——
 *    假装导出成功、实际少了半年明细，是最糟的结果；
 * 2. **落盘走宿主原生另存为**（`platform.saveFile`）：Web/远端没有这个能力时
 *    如实说"当前宿主不支持保存文件"，不假装导出成功；
 * 3. **摘要要能对上**：导出完给出"行数 + 文件名"，用户才知道该去核对什么。
 */

export function UsageCostExportButton() {
  const { intl } = useQuinIntl();
  const { usageStatsService } = useServices();
  const platform = usePlatform();
  // 两份明细分开导（单位不同，不并表）：用户按要核对的账本来选。
  const [kind, setKind] = useState<"text" | "media">("text");
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "running" }
    | { kind: "done"; rowCount: number; truncated: boolean }
    | { kind: "failed"; message: string }
  >({ kind: "idle" });

  const run = async () => {
    const saveFile = platform?.saveFile;
    if (!saveFile) {
      // 宿主没有保存能力（Web / 远端）：如实说，不假装导出成功。
      logger.warn("[usage-export] 当前宿主不支持保存文件，导出未完成");
      setState({
        kind: "failed",
        message: intl.formatMessage({ id: "settings.usage.textCost.export.unsupported" }),
      });
      return;
    }

    setState({ kind: "running" });
    try {
      const result = await usageStatsService.exportAppUsageCost({ format: "csv", kind });
      const saved = await saveFile({
        data: new TextEncoder().encode(result.content).buffer as ArrayBuffer,
        suggestedName: `quin-usage-${kind === "media" ? "media-" : ""}${new Date().toISOString().slice(0, 10)}.csv`,
      });
      if (saved.canceled === true) {
        // 用户取消不是失败：回到初始态，不弹错误。
        setState({ kind: "idle" });
        return;
      }
      setState({ kind: "done", rowCount: result.rowCount, truncated: result.truncated });
      logger.info("[usage-export] 导出成本明细", {
        rowCount: result.rowCount,
        truncated: result.truncated,
      });
    } catch (error) {
      logger.warn("[usage-export] 导出失败", error);
      setState({
        kind: "failed",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  return (
    <div className="flex flex-col gap-2 border-t border-border/60 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select onValueChange={(value) => setKind(value as "text" | "media")} value={kind}>
          <SelectTrigger className="h-8 w-28 rounded-md text-ui-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="text">
              {intl.formatMessage({ id: "settings.usage.textCost.export.kind.text" })}
            </SelectItem>
            <SelectItem value="media">
              {intl.formatMessage({ id: "settings.usage.textCost.export.kind.media" })}
            </SelectItem>
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-md bg-background"
          disabled={state.kind === "running"}
          onClick={() => {
            void run();
          }}
        >
          {intl.formatMessage({ id: "settings.usage.textCost.export.button" })}
        </Button>
      </div>

      {state.kind === "done" ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage(
            { id: "settings.usage.textCost.export.done" },
            { count: state.rowCount },
          )}
          {state.truncated
            ? ` ${intl.formatMessage({ id: "settings.usage.textCost.export.truncated" })}`
            : ""}
        </p>
      ) : null}
      {state.kind === "failed" ? (
        <p className="text-ui-sm text-danger">
          {intl.formatMessage(
            { id: "settings.usage.textCost.export.failed" },
            { message: state.message },
          )}
        </p>
      ) : null}
    </div>
  );
}
