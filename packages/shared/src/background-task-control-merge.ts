import type { LuanBackgroundTaskControlItem } from "./background-task-controls.js";

export function mergeLuanBackgroundTaskControlItems(
  current: readonly LuanBackgroundTaskControlItem[],
  updates: readonly LuanBackgroundTaskControlItem[],
): LuanBackgroundTaskControlItem[] {
  const jobsById = new Map(current.map((job) => [job.jobId, job] as const));
  for (const job of updates) {
    jobsById.set(job.jobId, job);
  }
  return Array.from(jobsById.values());
}
