import { useCallback, useMemo, useState } from "react";
import { FlagIcon, MessageSquarePlusIcon } from "lucide-react";

import {
  annotationsForTarget,
  countOpenAnnotations,
  timelineAssignmentId,
  timelineMarkId,
  type TimelineAnnotation,
} from "@luan/shared";

import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Textarea } from "@/components/ui/textarea.js";
import {
  testId,
  TID_V4_ANNOTATION_ASSIGN,
  TID_V4_ANNOTATION_BUTTON,
  TID_V4_ANNOTATION_INPUT,
  TID_V4_ANNOTATION_MARK,
} from "@luan/shared";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { useTimelineAnnotations } from "@/collab/useTimelineAnnotations.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { MessageAction } from "@/components/ai-elements/message.js";

/**
 * 消息行上的**批注入口**（PRD-Luan-Work.md FR-5.11）。
 *
 * 三条刻意的边界：
 * 1. **没有协作传输就不显示**（`status === "unavailable"`）：宁可少一个按钮，也不要给一个点了没反应的入口；
 * 2. **消息本体不可改**：FR-5.11 明确"消息由 agent 单写者产出"，所以这里只有批注的增/已处理/删除，
 *    没有任何编辑消息的能力；
 * 3. 角标只数**未处理**的批注——已处理的不该继续催人。
 */
export function MessageAnnotationButton({
  rowId,
  sessionId,
  workspaceIdentity,
  workspacePath,
}: {
  rowId: number | string;
  sessionId?: string | null;
  workspaceIdentity?: string;
  workspacePath?: string;
}) {
  const { intl } = useLuanIntl();
  // 批注需要设备 id（协作 awareness 与署名），但本组件也会在没有平台上下文的宿主里渲染
  // （例如只渲染对话行的测试/内嵌视图）：用可选平台，缺失时整体不渲染，而不是抛错。
  const platform = useOptionalPlatform();
  // 身份用设备 id：协作房间的 awareness 与批注署名都用它，避免泄露账号信息。
  const selfDeviceId =
    platform && typeof platform.getDeviceId === "function" ? platform.getDeviceId() : null;
  const self = useMemo(() => ({ id: selfDeviceId ?? "unavailable" }), [selfDeviceId]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const annotations = useTimelineAnnotations({
    self,
    sessionId,
    ...(workspaceIdentity === undefined ? {} : { workspaceIdentity }),
    ...(workspacePath === undefined ? {} : { workspacePath }),
  });

  const targetId = String(rowId);
  const mine = useMemo(
    () => annotationsForTarget(annotations.annotations, targetId),
    [annotations.annotations, targetId],
  );
  const openCount = countOpenAnnotations(annotations.annotations, targetId);
  const assignment = useMemo(
    () =>
      annotations.annotations.find(
        (annotation) => annotation.id === timelineAssignmentId(targetId),
      ) ?? null,
    [annotations.annotations, targetId],
  );
  const marked = useMemo(
    () => annotations.annotations.some((annotation) => annotation.id === timelineMarkId(targetId)),
    [annotations.annotations, targetId],
  );
  const assignable = annotations.participants.filter((participant) => !participant.isSelf);

  const submit = useCallback(() => {
    const text = draft.trim();
    if (text.length === 0) return;
    annotations.add(targetId, text);
    setDraft("");
  }, [annotations, draft, targetId]);

  // 没有平台上下文（无设备 id）时批注无法署名与协作，直接不渲染；
  // 放在这里是为了在所有 hooks 之后返回，保持 hooks 顺序稳定。
  if (!selfDeviceId || annotations.status === "unavailable") return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <MessageAction
          data-testid={testId(TID_V4_ANNOTATION_BUTTON, targetId)}
          label={intl.formatMessage({ id: "chat.annotation.action" })}
          tooltip={intl.formatMessage({ id: "chat.annotation.action" })}
        >
          <span className="flex items-center gap-1">
            {marked ? (
              <FlagIcon className="size-3.5 text-foreground-subtle" />
            ) : (
              <MessageSquarePlusIcon className="size-3.5" />
            )}
            {openCount > 0 ? (
              <Badge className="px-1 text-ui-xs" variant="secondary">
                {openCount}
              </Badge>
            ) : null}
            {assignment ? (
              <Badge className="px-1 text-ui-xs" variant="outline">
                {assignment.assigneeId === annotations.selfId
                  ? intl.formatMessage({ id: "chat.annotation.assignedToYou" })
                  : intl.formatMessage({ id: "chat.annotation.assigned" })}
              </Badge>
            ) : null}
          </span>
        </MessageAction>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-sm font-medium">
            {intl.formatMessage({ id: "chat.annotation.title" })}
          </span>
          <span className="flex shrink-0 gap-1">
            <Button
              data-testid={testId(TID_V4_ANNOTATION_MARK, targetId)}
              size="sm"
              type="button"
              variant="ghost"
              onClick={() =>
                marked
                  ? annotations.unmark(targetId)
                  : annotations.mark(
                      targetId,
                      intl.formatMessage({ id: "chat.annotation.markLabel" }),
                    )
              }
            >
              {marked
                ? intl.formatMessage({ id: "chat.annotation.unmark" })
                : intl.formatMessage({ id: "chat.annotation.mark" })}
            </Button>
          </span>
        </div>
        {assignable.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "chat.annotation.assignTo" })}
            </span>
            <Select
              value={assignment?.assigneeId ?? ""}
              onValueChange={(next) => {
                const picked = assignable.find((participant) => participant.name === next);
                if (next === "__none__") {
                  annotations.unassign(targetId);
                  return;
                }
                if (picked) annotations.assign(targetId, { id: picked.name, name: picked.name });
              }}
            >
              <SelectTrigger
                className="h-6 w-full justify-between text-ui-sm"
                data-testid={testId(TID_V4_ANNOTATION_ASSIGN, targetId)}
                size="sm"
              >
                <SelectValue
                  placeholder={intl.formatMessage({ id: "chat.annotation.assignNone" })}
                />
              </SelectTrigger>
              <SelectContent align="start">
                <SelectItem value="__none__">
                  {intl.formatMessage({ id: "chat.annotation.assignNone" })}
                </SelectItem>
                {assignable.map((participant) => (
                  <SelectItem key={participant.clientId} value={participant.name}>
                    {participant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        {mine.length === 0 ? (
          <div className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "chat.annotation.empty" })}
          </div>
        ) : (
          <ul className="max-h-56 space-y-1 overflow-auto">
            {mine.map((annotation) => (
              <AnnotationRow
                key={annotation.id}
                annotation={annotation}
                onRemove={() => annotations.remove(annotation.id)}
                onToggleResolved={() =>
                  annotations.setResolved(annotation.id, annotation.resolved !== true)
                }
              />
            ))}
          </ul>
        )}
        <Textarea
          aria-label={intl.formatMessage({ id: "chat.annotation.placeholder" })}
          className="min-h-16 text-ui-sm"
          data-testid={testId(TID_V4_ANNOTATION_INPUT, targetId)}
          placeholder={intl.formatMessage({ id: "chat.annotation.placeholder" })}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="flex justify-end">
          <Button disabled={draft.trim().length === 0} size="sm" type="button" onClick={submit}>
            {intl.formatMessage({ id: "chat.annotation.submit" })}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AnnotationRow({
  annotation,
  onRemove,
  onToggleResolved,
}: {
  annotation: TimelineAnnotation;
  onRemove: () => void;
  onToggleResolved: () => void;
}) {
  const { intl } = useLuanIntl();
  // 时间戳跟随**应用语言**（FR-9.7）：`toLocaleString()` 跟随系统区域，界面语言与系统不一致时会串味。
  const formatters = useLocaleFormatters();
  const resolved = annotation.resolved === true;
  return (
    <li className="rounded-md bg-surface px-2 py-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-ui-xs text-foreground-subtle">
          {annotation.authorName} · {formatters.preciseDateTime(annotation.createdAtMs)}
        </span>
        <span className="flex shrink-0 gap-1">
          <Button size="sm" type="button" variant="ghost" onClick={onToggleResolved}>
            {resolved
              ? intl.formatMessage({ id: "chat.annotation.unresolve" })
              : intl.formatMessage({ id: "chat.annotation.resolve" })}
          </Button>
          <Button size="sm" type="button" variant="ghost" onClick={onRemove}>
            {intl.formatMessage({ id: "common.delete" })}
          </Button>
        </span>
      </div>
      <div
        className={
          resolved ? "text-ui-sm text-foreground-subtle line-through" : "text-ui-sm text-foreground"
        }
      >
        {annotation.text}
      </div>
    </li>
  );
}
