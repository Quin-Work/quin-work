import type { QuinModelTrajectoryRecord } from "@quin/services";
import type { IntlInstance } from "@/i18n/IntlProvider.js";

/**
 * 轨迹调用的来源标题（「主轮 / 会话标题 / 压缩 / 子智能体 …」）。
 *
 * 从 `ModelTrajectoryPaneParts.tsx` 拆出来是因为该文件触到 400 行上限：这里是一块
 * 高内聚的小单元（来源 → 文案 key 的映射 + 渲染），拆出去不影响任何调用方式。
 * 类型用 `IntlInstance` 而不是 pane 文件里导出的 `IntlShape`，避免拆出后形成循环依赖。
 */

function sourceLabelId(callSource: NonNullable<QuinModelTrajectoryRecord["callSource"]>): string {
  switch (callSource.querySource) {
    case "main_turn":
      return "modelTrajectory.source.main";
    case "session_title":
      return "modelTrajectory.source.sessionTitle";
    case "compact":
      return "modelTrajectory.source.compact";
    case "prompt_enhance":
      return "modelTrajectory.source.promptEnhance";
    case "target_completion_verification":
      return "modelTrajectory.source.targetCompletion";
    case "subagent":
      return "modelTrajectory.source.subagent";
    default:
      break;
  }

  switch (callSource.kind) {
    case "main":
      return "modelTrajectory.source.main";
    case "subagent":
      return "modelTrajectory.source.subagent";
    case "compact":
      return "modelTrajectory.source.compact";
    case "sidecar":
      return "modelTrajectory.source.sidecar";
    case "unknown":
      return "modelTrajectory.source.unknown";
  }
}

export function SourceTitle({
  record,
  intl,
}: {
  record: QuinModelTrajectoryRecord;
  intl: IntlInstance;
}) {
  const callSource: NonNullable<QuinModelTrajectoryRecord["callSource"]> = record.callSource ?? {
    kind: "main",
  };
  const labelId = sourceLabelId(callSource);

  return (
    <span
      data-trajectory-source-title=""
      // E2E 曾把英文展示文案当成功能合同，切换到中文后误报轨迹投影失败；稳定属性保留原始语义，文案继续独立国际化。
      data-trajectory-source-kind={callSource.kind}
      data-trajectory-query-source={callSource.querySource}
      className="min-w-0 shrink truncate text-ui-sm font-medium text-foreground"
      title={callSource.querySource ? `querySource: ${callSource.querySource}` : undefined}
    >
      {intl.formatMessage({ id: labelId })}
    </span>
  );
}
