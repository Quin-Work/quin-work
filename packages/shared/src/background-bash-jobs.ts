import {
  collectVisibleQuinBackgroundTaskControlItems,
  getQuinBackgroundTaskControlItemElapsedMs,
  isActiveQuinBackgroundTaskControlItem,
  parseQuinBackgroundTaskControlItems,
  type QuinBackgroundTaskControlItem,
  type QuinBackgroundTaskControlStatus,
} from "./background-task-controls.js";

export type QuinBackgroundBashJobStatus = QuinBackgroundTaskControlStatus;
export type QuinBackgroundBashJob = QuinBackgroundTaskControlItem & {
  taskKind: "bash";
};

export function parseQuinBackgroundBashJobs(value: unknown): QuinBackgroundBashJob[] {
  return parseQuinBackgroundTaskControlItems(value).filter(isBackgroundBashJob);
}

export function isActiveQuinBackgroundBashJob(job: QuinBackgroundBashJob): boolean {
  return isActiveQuinBackgroundTaskControlItem(job);
}

export function getQuinBackgroundBashJobElapsedMs(
  job: QuinBackgroundBashJob,
  now = Date.now(),
): number {
  return getQuinBackgroundTaskControlItemElapsedMs(job, now);
}

export function collectVisibleQuinBackgroundBashJobs(
  jobs: readonly QuinBackgroundBashJob[],
  now = Date.now(),
  thresholdMs = 30_000,
): Array<QuinBackgroundBashJob & { elapsedMs: number }> {
  return collectVisibleQuinBackgroundTaskControlItems(jobs, now, thresholdMs) as Array<
    QuinBackgroundBashJob & { elapsedMs: number }
  >;
}

function isBackgroundBashJob(job: QuinBackgroundTaskControlItem): job is QuinBackgroundBashJob {
  return job.taskKind === "bash";
}
