import { useCallback } from "react";
import { boardNodeListFileName } from "./exportFileNames.js";
import { toast } from "@/components/ui/toast.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { buildBoardNodeListMarkdown, type BoardListNode } from "./boardNodeList.js";

/**
 * 「导出节点清单」（画板版，FR-20.26）。
 *
 * 与旧画布的实现同一套纪律：**宿主没有保存能力就如实说**（Web / 远端）、**用户取消不是失败**、
 * **成功要说清导了什么**（条目数 + 文件名）。文件名沿用同一条命名规则
 * （`canvasNodeListFileName`：画布名 + 日期 + `.md`），两套引擎导出的文件放在一起时名字规则不该变。
 */

export interface BoardNodeListExport {
  /** 导出：**有选中就导出选中，没选中就导出整张画布**（这个判定放在这里，调用点就不必各写一遍）。 */
  readonly exportNodeList: () => void;
}

export function useBoardNodeListExport(input: {
  readonly canvasName?: string | undefined;
  readonly nodes: readonly BoardListNode[];
  readonly selection: readonly string[];
}): BoardNodeListExport {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const { canvasName, nodes, selection } = input;

  const exportNodeList = useCallback(() => {
    const saveFile = platform?.saveFile;
    if (!saveFile) {
      logger.warn("[board-export] 当前宿主不支持保存文件，导出未完成");
      toast(intl.formatMessage({ id: "canvas.export.unsupported" }), { variant: "warning" });
      return;
    }
    const now = new Date();
    const onlyIds = selection.length > 0 ? selection : undefined;
    const content = buildBoardNodeListMarkdown({
      ...(canvasName === undefined ? {} : { canvasName }),
      exportedAt: now.toISOString(),
      nodes,
      ...(onlyIds === undefined ? {} : { onlyIds }),
    });
    const suggestedName = boardNodeListFileName(canvasName?.trim() || "canvas", now);
    const count = content.split("\n").filter((line) => line.startsWith("- ")).length;
    void (async () => {
      try {
        const saved = await saveFile({
          data: new TextEncoder().encode(content).buffer as ArrayBuffer,
          suggestedName,
        });
        if (saved.canceled === true) return;
        toast(intl.formatMessage({ id: "canvas.export.saved" }, { count, name: suggestedName }));
        logger.info("[board-export] 导出节点清单", { count });
      } catch (error) {
        logger.warn("[board-export] 导出失败", error);
        toast(
          intl.formatMessage(
            { id: "canvas.export.failed" },
            { message: error instanceof Error ? error.message : String(error) },
          ),
          { variant: "warning" },
        );
      }
    })();
  }, [canvasName, intl, nodes, platform, selection]);

  return { exportNodeList };
}
