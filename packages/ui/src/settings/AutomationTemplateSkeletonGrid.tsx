import { cn } from "@/components/lib/utils.js";

const FOUR_TEMPLATE_SKELETON_CARD_KEYS = [
  "template-skeleton-1",
  "template-skeleton-2",
  "template-skeleton-3",
  "template-skeleton-4",
] as const;

const SIX_TEMPLATE_SKELETON_CARD_KEYS = [
  "template-skeleton-1",
  "template-skeleton-2",
  "template-skeleton-3",
  "template-skeleton-4",
  "template-skeleton-5",
  "template-skeleton-6",
] as const;

export function AutomationTemplateSkeletonGrid({
  label,
  columns = 2,
  compact = false,
}: {
  label: string;
  /** 定时模板墙已改为三列；闲时模板仍使用默认双列。 */
  columns?: 2 | 3;
  /** 紧凑模式与定时模板卡一致：图标 + 标题 + 单行描述，供定时模板区加载时使用。 */
  compact?: boolean;
}) {
  const cardKeys =
    columns === 3 ? SIX_TEMPLATE_SKELETON_CARD_KEYS : FOUR_TEMPLATE_SKELETON_CARD_KEYS;
  return (
    <div
      role="status"
      className={cn(
        "grid grid-cols-1 gap-4",
        columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2",
      )}
    >
      <span className="sr-only">{label}</span>
      {cardKeys.map((key) => (
        <div
          key={key}
          data-automation-template-skeleton-card
          aria-hidden="true"
          className={cn(
            "motion-safe:animate-pulse flex flex-col gap-2 rounded-xl border border-card-border p-3",
            compact ? "min-h-[72px] bg-card" : "min-h-[114px] bg-background",
          )}
        >
          <div className="flex items-center gap-2">
            <span className="size-5 shrink-0 rounded-md bg-surface" />
            <span className="h-5 w-1/2 rounded-md bg-surface" />
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <span className="h-5 w-full rounded-md bg-surface" />
            {compact ? null : <span className="h-5 w-3/4 rounded-md bg-surface" />}
          </div>
          {compact ? null : <span className="h-5 w-1/2 rounded-md bg-surface" />}
        </div>
      ))}
    </div>
  );
}
