import type { LuanTaskChangeSummary } from "@luan/shared";

export function formatGroupedTaskHoverChangeParts(summary: LuanTaskChangeSummary | null): string[] {
  if (!summary) {
    return [];
  }

  const parts: string[] = [];
  if (summary.added > 0) {
    parts.push(`+${summary.added}`);
  }
  if (summary.removed > 0) {
    parts.push(`-${summary.removed}`);
  }
  return parts;
}
