// 会话级批注总览（PRD-Luan-Work.md FR-5.11）。
//
// 消息行上只能就地看到"这一条有哪些批注"；"这段会话一共有哪些待办批注"要有一个总览，
// 否则协作时得逐条消息翻。这一层刻意做得很薄：
//
//   · **没有协作传输就整块不渲染**（`status === "unavailable"`）——单机用户看不到任何新增 UI；
//   · **没有批注也整块不渲染**，默认折叠；有未处理批注时展开条上直接给数字，
//     不展开也知道还剩多少；
//   · 只做"看 + 标已处理 + 删"，**不做编辑内容**：批注是别人写的话，改别人的话不是这里的职责
//     （要补充就自己再写一条）。
//
// 与消息行入口共用同一个会话房间（`useTimelineAnnotations` 按 sessionId + workspace 复用实例），
// 所以这里有网/离线状态、参与者列表都与行内入口完全一致，不会多开一条连接。

import { useCallback, useMemo, useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, MessageSquareIcon, Trash2Icon } from "lucide-react";
import {
  collectTimelineAnnotations,
  countAllOpenAnnotations,
  type TimelineAnnotation,
} from "@luan/shared";
import { TID_V4_ANNOTATION_OVERVIEW } from "@luan/shared";
import { Button } from "@/components/ui/button.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useTimelineAnnotations } from "@/collab/useTimelineAnnotations.js";
import { formatMessageTimeLabel } from "@/v4/messageTimeLabel.js";

export interface AnnotationOverviewPanelProps {
  sessionId?: string | null;
  workspaceIdentity?: string;
  workspacePath?: string;
}

export function AnnotationOverviewPanel({
  sessionId,
  workspaceIdentity,
  workspacePath,
}: AnnotationOverviewPanelProps) {
  const { intl, locale } = useLuanIntl();
  // 批注需要设备 id 署名；本面板也会在没有平台上下文的宿主（测试/内嵌视图）里渲染。
  // hook 必须无条件调用，所以缺设备 id 时先用占位 id 建 hook，再在渲染前整体返回 null。
  const platform = useOptionalPlatform();
  const selfDeviceId =
    platform && typeof platform.getDeviceId === "function" ? platform.getDeviceId() : null;
  const self = useMemo(() => ({ id: selfDeviceId ?? "unavailable" }), [selfDeviceId]);
  const annotations = useTimelineAnnotations({
    self,
    sessionId,
    ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
    ...(workspacePath === undefined ? {} : { workspacePath }),
  });

  // 没有设备 id（无平台上下文）时批注无法署名与协作，直接不渲染；位置在所有 hooks 之后。
  if (!selfDeviceId) return null;
  const [expanded, setExpanded] = useState(false);

  const items = useMemo(
    () => collectTimelineAnnotations(annotations.annotations),
    [annotations.annotations],
  );
  const openCount = countAllOpenAnnotations(annotations.annotations);
  const total = items.length;

  const toggle = useCallback(() => setExpanded((previous) => !previous), []);

  // 没有协作传输、或这条会话还没有任何批注：不占地方。
  if (annotations.status === "unavailable" || total === 0) {
    return null;
  }

  return (
    <section
      data-testid={TID_V4_ANNOTATION_OVERVIEW}
      data-open-count={openCount}
      className="mx-4 mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 px-3 py-2 text-start text-ui-base text-[var(--color-foreground)]"
      >
        {expanded ? (
          <ChevronDownIcon className="size-3.5 shrink-0" />
        ) : (
          <ChevronRightIcon className="size-3.5 shrink-0" />
        )}
        <MessageSquareIcon className="size-3.5 shrink-0" />
        <span className="font-medium">
          {intl.formatMessage({ id: "chat.annotation.overview.title" })}
        </span>
        <span className="text-[var(--color-foreground-subtle)]">
          {intl.formatMessage(
            { id: "chat.annotation.overview.summary" },
            { open: openCount, total },
          )}
        </span>
      </button>

      {expanded ? (
        <ul className="flex flex-col gap-1 border-t border-[var(--color-border)] px-3 py-2">
          {items.map((item) => (
            <AnnotationOverviewItem
              key={item.id}
              annotation={item}
              isSelf={item.authorId === annotations.selfId}
              locale={locale}
              onRemove={() => annotations.remove(item.id)}
              onToggleResolved={() => annotations.setResolved(item.id, item.resolved !== true)}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function AnnotationOverviewItem({
  annotation,
  isSelf,
  locale,
  onRemove,
  onToggleResolved,
}: {
  annotation: TimelineAnnotation;
  isSelf: boolean;
  locale: string;
  onRemove: () => void;
  onToggleResolved: () => void;
}) {
  const { intl } = useLuanIntl();
  const timeLabel = formatMessageTimeLabel(annotation.createdAtMs, locale, intl);
  const author = isSelf
    ? intl.formatMessage({ id: "chat.annotation.overview.self" })
    : annotation.authorName;
  const kindLabel =
    annotation.kind === "comment"
      ? null
      : intl.formatMessage({
          id:
            annotation.kind === "assign"
              ? "chat.annotation.overview.kind.assign"
              : "chat.annotation.overview.kind.mark",
        });

  return (
    <li
      data-annotation-id={annotation.id}
      data-resolved={annotation.resolved === true ? "true" : "false"}
      className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-[var(--color-surface-hover)]"
    >
      <span className="mt-0.5 shrink-0 rounded border border-[var(--color-border)] px-1 font-mono text-ui-xs text-[var(--color-foreground-subtle)]">
        #{annotation.targetId}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={
            annotation.resolved === true
              ? "text-ui-base text-[var(--color-foreground-subtle)] line-through"
              : "text-ui-base text-[var(--color-foreground)]"
          }
        >
          {annotation.text}
        </span>
        <span className="flex flex-wrap items-center gap-2 text-ui-xs text-[var(--color-foreground-subtle)]">
          <span>{author}</span>
          {timeLabel ? <span>{timeLabel}</span> : null}
          {kindLabel ? <span>{kindLabel}</span> : null}
          {annotation.resolved === true ? (
            <span>{intl.formatMessage({ id: "chat.annotation.overview.resolved" })}</span>
          ) : null}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-ui-xs"
          onClick={onToggleResolved}
        >
          {intl.formatMessage({
            id:
              annotation.resolved === true
                ? "chat.annotation.overview.unresolve"
                : "chat.annotation.overview.resolve",
          })}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "chat.annotation.overview.remove" })}
          onClick={onRemove}
        >
          <Trash2Icon className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}
