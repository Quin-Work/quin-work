import { useEffect, useMemo, useState } from "react";
import type { Theme } from "@/useTheme.js";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { WorkflowArtifactTilePreview } from "@/app-shell/workflow-artifacts/WorkflowArtifactTilePreview.js";
import { useQuinStoreWithDefault } from "@/store/StoreProvider.js";
import { useConversationProjection } from "@/v4/useConversationProjection.js";
import { resolveCanvasArtifactSize } from "@/app-shell/canvas/canvasArtifactSize.js";
import { workflowArtifactCanvasItemId } from "@/app-shell/canvas/canvasPinArtifact.js";
import { CanvasFileCard } from "@/app-shell/canvas/CanvasFileCard.js";
import { useSyncExternalStore } from "react";
import {
  getCanvasPinnedStorage,
  pinnedArtifactsRevision,
  readPinnedArtifacts,
  subscribePinnedArtifacts,
  type CanvasPinnedArtifact,
} from "@/app-shell/canvas/canvasPinnedArtifacts.js";
import type { SessionLease } from "@/v4/sessionDataLayer.js";
import { useOptionalV4Conversation } from "@/v4/V4ConversationContext.js";

/**
 * 会话产物 → 画布条目（PRD-Quin-Work.md FR-15.10 的"把产物铺在同一张画布上"）。
 *
 * 数据来源是**活投影里的产物元数据**（`workflowRuns[].artifacts`）：它只带最新版的元数据，
 * 对"铺在画布上看一眼"够用；每张卡片的**字节**仍由预览组件按需自己去取（沿用产物面板那条
 * 分块读取链路），所以画布本身不搬运内容、也不缓存内容。
 *
 * 三条刻意的取舍：
 * 1. **尺寸按种类给固定档位**：画布上的"大"与"小"是相对的；按种类定档比按字节数缩放稳定
 *    （否则同一张表在两次运行里大小不同，用户每次都要重新整理）。
 * 2. **返回稳定引用**：产物清单按 run+artifact id 拼签名缓存，避免父组件每帧重渲染时
 *    触发画布的"读回位置"副作用。
 * 3. **没有会话就返回空**：画布 tab 的 scopeKey 可能是工作区身份（没有会话），
 *    此时不订阅任何投影，返回空数组而不是报错。
 *
 * ⚠ 这一路**不给 `source`（FR-20.27 的产物句柄）**：活投影里的产物摘要没有路径字段，
 * 而"跑一次只读查询去补路径"是另一件事（协议侧要先给 workflow 产物一个可引用句柄）。
 * 因此 workflow 产物目前只能看、不能"加入对话上下文"——按钮会因缺少句柄而禁用，
 * 而不是塞一个读不到的引用进去。
 */

export function useCanvasArtifactItems(
  scopeKey: string,
  /** 工具产物条目（来自清单服务）；缺省即这个宿主读不到工具产物。 */
  toolItems: readonly CanvasArtifactItem[] = [],
): readonly CanvasArtifactItem[] {
  // 侧边面板的画布 tab 可能在**没有会话上下文**的宿主里渲染（工作区身份、独立窗口），
  // 这时必须画空画布而不是抛错——抛出去会把整块侧边面板交给错误边界（真机出现过）。
  const layer = useOptionalV4Conversation()?.layer ?? null;
  const theme = useQuinStoreWithDefault((state) => state.theme, "system") as Theme;
  const [lease, setLease] = useState<SessionLease | null>(null);

  useEffect(() => {
    if (!layer) {
      setLease(null);
      return;
    }
    const nextLease = layer.acquire(scopeKey);
    setLease(nextLease);
    return () => nextLease.release();
  }, [layer, scopeKey]);

  const state = useConversationProjection(lease);
  const runs = state.snapshot?.workflowRuns?.runs;

  const signature = useMemo(
    () =>
      (runs ?? [])
        .flatMap((run) =>
          (run.artifacts ?? []).map(
            (artifact) => `${run.runId}:${artifact.id}:${artifact.version ?? 1}`,
          ),
        )
        .join("\n"),
    [runs],
  );

  const workflowItems = useMemo(() => {
    const items: CanvasArtifactItem[] = [];
    for (const run of runs ?? []) {
      for (const artifact of run.artifacts ?? []) {
        const size = resolveCanvasArtifactSize(artifact);
        items.push({
          height: size.height,
          // 与「钉住的产物」同一个 id 口径：产物侧钉下的那一件据此与这里的自动条目去重，
          // 不会在画布上出现两份（`canvasPinArtifact.workflowArtifactCanvasItemId`）。
          id: workflowArtifactCanvasItemId(run.runId, artifact.id),
          // 句柄（FR-20.27）：workflow 产物这一路暂时没有可引用的 uri/路径（投影里没有），
          // 但来源会话是知道的——画布 tab 的 scopeKey 就是它。
          source: { kindLabel: artifact.kind, sourceSessionId: scopeKey },
          title: artifact.title?.trim() || artifact.id,
          width: size.width,
          render: () => (
            <WorkflowArtifactTilePreview
              artifact={artifact}
              runId={run.runId}
              sessionId={scopeKey}
              theme={theme}
            />
          ),
        });
      }
    }
    return items;
    // signature 代表 runs 的内容；直接用 runs 会因为投影每帧新对象而反复重建。
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs 由 signature 代表
  }, [signature, scopeKey, theme]);

  // workflow 产物在前、工具产物接在后面：同类之间保持各自原有的顺序，
  // 不做全局重排（重排会让用户刚摆好的位置在下一次清单刷新时被打乱）。
  //
  // **用户钉住的产物补在最后**（FR-20.15）：它们可能不属于当前会话的产物清单
  // （切了会话、产物被清理），但用户亲手放到画布上的东西必须继续在画布上。
  // 同 id 的已经在上面出现过就不再补（避免同一件在画布上出现两次）。
  // 钉住清单在 localStorage 里，不是 React 状态：订阅修订号，钉完立刻能看到。
  const pinnedRevision = useSyncExternalStore(
    subscribePinnedArtifacts,
    pinnedArtifactsRevision,
    pinnedArtifactsRevision,
  );
  const pinnedItems = useMemo(() => {
    const present = new Set([...workflowItems, ...toolItems].map((item) => item.id));
    return readPinnedArtifacts(getCanvasPinnedStorage(), scopeKey)
      .filter((pinned) => !present.has(pinned.id))
      .map((pinned) => buildPinnedCanvasItem(pinned));
    // pinnedRevision 代表 localStorage 里的内容；直接用它会因为读不到而无法 diff。
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pinnedRevision 代表清单内容
  }, [pinnedRevision, scopeKey, toolItems, workflowItems]);

  return useMemo(
    () => [...workflowItems, ...toolItems, ...pinnedItems],
    [pinnedItems, toolItems, workflowItems],
  );
}

/**
 * 钉住的产物长什么样：用**文件卡片**渲染（`CanvasFileCard`）。
 *
 * 为什么不是缩略图：缩略图要读附件（需要产物句柄与工作区 scope），而钉住的条目可能来自
 * 已经切走的会话——这一层只有元信息 + 路径/uri。文件卡片正好只需要这些，
 * 并且**不假装成图片**（坏图比卡片更糟）。有路径时点一下走既有查看器打开。
 */
function buildPinnedCanvasItem(pinned: CanvasPinnedArtifact): CanvasArtifactItem {
  const size = resolveCanvasArtifactSize({
    contentType: pinned.mimeType,
    kind: pinned.docKind,
  });
  return {
    height: size.height,
    id: pinned.id,
    render: () => (
      <CanvasFileCard
        mimeType={pinned.mimeType}
        name={pinned.title}
        {...(pinned.path === undefined ? {} : { path: pinned.path })}
        {...(pinned.sizeBytes === undefined ? {} : { sizeBytes: pinned.sizeBytes })}
      />
    ),
    title: pinned.title,
    width: size.width,
    source: {
      docKind: pinned.docKind,
      kindLabel: pinned.kindLabel ?? pinned.docKind,
      ...(pinned.mimeType === undefined ? {} : { mimeType: pinned.mimeType }),
      ...(pinned.path === undefined ? {} : { path: pinned.path }),
      ...(pinned.sizeBytes === undefined ? {} : { sizeBytes: pinned.sizeBytes }),
      ...(pinned.sourceSessionId === undefined ? {} : { sourceSessionId: pinned.sourceSessionId }),
      ...(pinned.uri === undefined ? {} : { uri: pinned.uri }),
    },
  };
}
