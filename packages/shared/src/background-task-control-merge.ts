import type { QuinBackgroundTaskControlItem } from "./background-task-controls.js";

export function mergeQuinBackgroundTaskControlItems(
  current: readonly QuinBackgroundTaskControlItem[],
  updates: readonly QuinBackgroundTaskControlItem[],
): QuinBackgroundTaskControlItem[] {
  const jobsById = new Map(current.map((job) => [job.jobId, job] as const));
  for (const job of updates) {
    jobsById.set(job.jobId, job);
  }
  return Array.from(jobsById.values());
}
