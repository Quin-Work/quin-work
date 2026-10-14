import {
  collectVisibleLuanBackgroundTaskControlItems,
  getLuanBackgroundTaskControlItemElapsedMs,
  isActiveLuanBackgroundTaskControlItem,
  parseLuanBackgroundTaskControlItems,
  type LuanBackgroundTaskControlItem,
  type LuanBackgroundTaskControlStatus,
} from "./background-task-controls.js";

export type LuanBackgroundBashJobStatus = LuanBackgroundTaskControlStatus;
export type LuanBackgroundBashJob = LuanBackgroundTaskControlItem & {
  taskKind: "bash";
};

export function parseLuanBackgroundBashJobs(value: unknown): LuanBackgroundBashJob[] {
  return parseLuanBackgroundTaskControlItems(value).filter(isBackgroundBashJob);
}

export function isActiveLuanBackgroundBashJob(job: LuanBackgroundBashJob): boolean {
  return isActiveLuanBackgroundTaskControlItem(job);
}

export function getLuanBackgroundBashJobElapsedMs(
  job: LuanBackgroundBashJob,
  now = Date.now(),
): number {
  return getLuanBackgroundTaskControlItemElapsedMs(job, now);
}

export function collectVisibleLuanBackgroundBashJobs(
  jobs: readonly LuanBackgroundBashJob[],
  now = Date.now(),
  thresholdMs = 30_000,
): Array<LuanBackgroundBashJob & { elapsedMs: number }> {
  return collectVisibleLuanBackgroundTaskControlItems(jobs, now, thresholdMs) as Array<
    LuanBackgroundBashJob & { elapsedMs: number }
  >;
}

function isBackgroundBashJob(job: LuanBackgroundTaskControlItem): job is LuanBackgroundBashJob {
  return job.taskKind === "bash";
}
