import { useCallback } from "react";
import { PinIcon, PinOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { toast } from "@/components/ui/toast.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import {
  canvasPinTargetFromWorkflowArtifact,
  workflowArtifactCanvasItemId,
} from "@/app-shell/canvas/canvasPinArtifact.js";
import { useCanvasPinArtifact } from "@/app-shell/canvas/useCanvasPinArtifact.js";
import { artifactKindMessageId } from "@/app-shell/workflow-artifacts/artifactPresentation.js";
import type { WorkflowRunArtifactView } from "@/hooks/useWorkflowRunArtifacts.js";

/**
 * 产物侧的「一键上画布」（PRD FR-20.15）。
 *
 * 一枚按钮、两个状态：未钉住 → 「添加到画布」，已钉住 → 「从画布移除」。
 * 状态来自**共用清单**（`useCanvasPinArtifact` 订阅同一个 localStorage 键），
 * 所以画布侧钉的、产物侧钉的是同一份事实：在画布上取消了钉住，这里也会跟着变回去。
 *
 * `scopeKey` 用产物 tab 的 `workspaceKey`（= `workspaceIdentity?.trim() || workspacePath`）：
 * 与画布 tab 开出来时用的 scopeKey 是同一个口径（`useAppPanels.handleOpenCanvas`），
 * 换一个口径就会出现「我钉了但画布上没有」。
 *
 * 上限那一档：清单到顶时丢的是**最旧的那一件**（见 `canvasPinnedArtifacts`），
 * 这里用一次 toast 把被挤掉的名字说出来——不静默当成成功。
 */
export function ArtifactCanvasPinButton({
  artifact,
  runId,
  scopeKey,
  sessionId,
}: {
  artifact: WorkflowRunArtifactView;
  /** 产物所属的 run：它与产物 id 一起拼成画布条目的 id（同 run 的同名产物是两件东西）。 */
  runId: string;
  /** 画布清单的分区键（产物 tab 的 `workspaceKey`）。 */
  scopeKey: string;
  /** 产出它的会话（FR-20.17 的「按来源会话」筛选用）。 */
  sessionId: string;
}) {
  const { intl } = useLuanIntl();
  const { pinnedIds, toggle } = useCanvasPinArtifact(scopeKey);
  const pinned = pinnedIds.has(workflowArtifactCanvasItemId(runId, artifact.id));
  const label = intl.formatMessage({
    id: pinned
      ? "chat.toolCall.workflow.run.artifacts.removeFromCanvas"
      : "chat.toolCall.workflow.run.artifacts.addToCanvas",
  });

  const onActivate = useCallback(() => {
    const result = toggle(
      canvasPinTargetFromWorkflowArtifact({
        artifact,
        kindLabel: intl.formatMessage({ id: artifactKindMessageId(artifact.kind) }),
        runId,
        sourceSessionId: sessionId,
      }),
    );
    if (result.evicted === undefined) return;
    toast(
      intl.formatMessage(
        { id: "chat.toolCall.workflow.run.artifacts.canvasPinEvicted" },
        { title: result.evicted.title },
      ),
      { dedupeKey: "workflow-artifact-canvas-pin-evicted", variant: "warning" },
    );
  }, [artifact, intl, runId, sessionId, toggle]);

  return (
    <Button
      aria-label={label}
      data-pinned={pinned ? "true" : "false"}
      data-testid="workflow-artifact-canvas-pin"
      onClick={onActivate}
      size="sm"
      title={label}
      type="button"
      variant="ghost"
    >
      {pinned ? (
        <PinOffIcon aria-hidden="true" className="size-3.5" />
      ) : (
        <PinIcon aria-hidden="true" className="size-3.5" />
      )}
      {label}
    </Button>
  );
}
