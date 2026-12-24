import { useEffect, useRef } from "react";
import type { MeetingPanelTab } from "./MeetingDetailHeader.js";

/**
 * 录制中增量纪要（Task 16）的纯逻辑与定时器：
 * 每 60 s tick 一次，按「录制中 + 增量开关开 + 当前在纪要标签 + 不在生成中 + 有新片段」判定是否触发生成。
 */

/** 增量纪要定时刷新间隔（毫秒）。 */
export const MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS = 60_000;

export interface IncrementalSummaryTickState {
  recordingActive?: boolean;
  incrementalSummaryEnabled?: boolean;
  tab: MeetingPanelTab;
  generating: boolean;
  segmentCount: number;
  lastGeneratedCount: number;
}

/** 是否应在本轮 tick 触发一次增量纪要生成。 */
export function shouldRunIncrementalSummary(state: IncrementalSummaryTickState): boolean {
  return (
    state.recordingActive === true &&
    state.incrementalSummaryEnabled === true &&
    state.tab === "summary" &&
    !state.generating &&
    state.segmentCount > state.lastGeneratedCount
  );
}

export interface IncrementalSummaryTimerInput {
  recordingActive?: boolean;
  incrementalSummaryEnabled?: boolean;
  tab: MeetingPanelTab;
  /** 模型选择/workspace/服务是否可用；不可用时静默跳过，不写错误。 */
  canGenerate: boolean;
  segmentCount: number;
  isGenerating: () => boolean;
  getLastGeneratedCount: () => number;
  /** 满足条件时执行一次增量生成（失败处理由调用方负责，这里不打断录制）。 */
  onTick: () => void;
}

/**
 * 录制中增量纪要定时器：仅在「录制中 + 增量开关开 + tab=summary」时启动，
 * 任一条件变化或卸载即 clearInterval（切 tab 停止）。
 * 最新数据经 ref 读取，避免片段/回调每次变化重建定时器导致永远等不到 tick。
 */
export function useIncrementalSummaryTimer(input: IncrementalSummaryTimerInput): void {
  const latestRef = useRef(input);
  latestRef.current = input;
  const { recordingActive, incrementalSummaryEnabled, tab } = input;
  useEffect(() => {
    if (recordingActive !== true || incrementalSummaryEnabled !== true || tab !== "summary") return;
    const timer = setInterval(() => {
      const current = latestRef.current;
      if (!current.canGenerate) return;
      const shouldRun = shouldRunIncrementalSummary({
        recordingActive: current.recordingActive,
        incrementalSummaryEnabled: current.incrementalSummaryEnabled,
        tab: current.tab,
        generating: current.isGenerating(),
        segmentCount: current.segmentCount,
        lastGeneratedCount: current.getLastGeneratedCount(),
      });
      if (shouldRun) current.onTick();
    }, MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [incrementalSummaryEnabled, recordingActive, tab]);
}
