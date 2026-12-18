import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import {
  buildMeetingSummaryPrompt,
  parseMeetingSummaryOutput,
  MEETING_SUMMARY_TEMPLATES,
  type MeetingRecord,
  type MeetingSegment,
  type MeetingSummary,
  type MeetingSummaryTemplate,
  type MeetingTodo,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { useModelSelectionServiceView } from "@/hooks/useModelSelectionView.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { cn } from "@/components/lib/utils.js";
import { MeetingAskPanel } from "./MeetingAskPanel.js";
import { MeetingTodoList } from "./MeetingTodoList.js";

/**
 * 会议详情右侧面板（P3）：纪要 + 待办。
 *
 * 生成在 renderer：用设置页同一份「当前所选主模型」（`workspace/generateText`），
 * 不引入任何云端服务；保存走 main（meetings.sqlite）。待办与纪要都带 [mm:ss]
 * 可跳回字幕原文。
 */
export function MeetingSummaryPanel({
  meeting,
  segments,
  summary,
  todos,
  workspacePath,
  workspaceIdentity,
  canGenerate,
  onSaved,
  onSeek,
  onCreateTask,
  tab,
  onTabChange,
  onClose,
}: {
  meeting: MeetingRecord;
  segments: readonly MeetingSegment[];
  summary?: MeetingSummary;
  todos: readonly MeetingTodo[];
  workspacePath?: string;
  workspaceIdentity?: string;
  /** 录制中不生成（转写还不完整）。 */
  canGenerate: boolean;
  onSaved: () => void;
  onSeek: (startMs: number) => void;
  /** 把一条待办发起成当前项目的任务（复用任务列表能力）。 */
  onCreateTask?: (text: string) => void;
  /** 当前标签页（受控：由主视图工具条打开/切换，默认收起）。 */
  tab: "summary" | "todos" | "ask";
  onTabChange: (tab: "summary" | "todos" | "ask") => void;
  onClose: () => void;
}) {
  const { intl } = useQuinIntl();
  // 可选服务：面板也出现在不含 ServiceProvider 的宿主/测试里，缺服务时按"未配置模型"降级。
  const services = useOptionalServices();
  const quinAgentService = services?.quinAgentService;
  const platform = useOptionalPlatform();
  const modelRead = useModelSelectionServiceView(
    services?.modelSelectionService,
    Boolean(workspacePath?.trim()),
    "missing-target",
  );
  const selection =
    modelRead.state.status === "ready"
      ? (modelRead.state.view.effectiveSelection ?? modelRead.state.view.preferredSelection)
      : null;

  const [template, setTemplate] = useState<MeetingSummaryTemplate>(
    summary?.template ?? "general",
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localTodos, setLocalTodos] = useState<MeetingTodo[]>([...todos]);
  const [savingTodos, setSavingTodos] = useState(false);

  useEffect(() => {
    setLocalTodos([...todos]);
  }, [todos]);

  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );

  const sortedSegments = useMemo(
    () => [...segments].sort((left, right) => left.startMs - right.startMs),
    [segments],
  );

  const nearestSegmentId = useCallback(
    (startMs: number): string | undefined => {
      let nearest: MeetingSegment | undefined;
      for (const segment of sortedSegments) {
        if (!nearest || Math.abs(segment.startMs - startMs) < Math.abs(nearest.startMs - startMs)) {
          nearest = segment;
        }
      }
      return nearest && Math.abs(nearest.startMs - startMs) <= 10_000 ? nearest.id : undefined;
    },
    [sortedSegments],
  );

  const saveTodos = useCallback(
    async (next: MeetingTodo[]) => {
      setLocalTodos(next);
      if (!platform?.meetingSaveTodos) return;
      setSavingTodos(true);
      try {
        await platform.meetingSaveTodos({ meetingId: meeting.id, todos: next });
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setSavingTodos(false);
      }
    },
    [meeting.id, platform],
  );

  const toggleTodo = useCallback(
    (todoId: string, done: boolean) => {
      void saveTodos(localTodos.map((todo) => (todo.id === todoId ? { ...todo, done } : todo)));
    },
    [localTodos, saveTodos],
  );

  const generate = useCallback(async () => {
    if (!selection || !workspacePath || !quinAgentService) {
      setError(label("meeting.summary.noModel"));
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const prompt = buildMeetingSummaryPrompt({ meeting, segments: sortedSegments, template });
      const result = await quinAgentService.generateWorkspaceText({
        workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
        selection,
        prompt,
        querySource: "meeting_summary",
        maxOutputTokens: 4_096,
      });
      const parsed = parseMeetingSummaryOutput(result.text);
      const modelLabel = `${selection.providerId}/${selection.modelId}`;
      const created = Date.now();
      await platform?.meetingSaveSummary?.({
        meetingId: meeting.id,
        template,
        content: parsed.content,
        modelLabel,
      });
      const nextTodos: MeetingTodo[] = parsed.todos.map((todo, index) => ({
        id: `${meeting.id}-todo-${created}-${index}`,
        meetingId: meeting.id,
        text: todo.text,
        ...(todo.owner ? { owner: todo.owner } : {}),
        ...(todo.due ? { due: todo.due } : {}),
        ...(todo.startMs === undefined
          ? {}
          : (() => {
              const segmentId = nearestSegmentId(todo.startMs);
              return segmentId ? { segmentId } : {};
            })()),
        done: false,
        createdAtMs: created,
      }));
      await platform?.meetingSaveTodos?.({ meetingId: meeting.id, todos: nextTodos });
      setLocalTodos(nextTodos);
      onTabChange("summary");
      onSaved();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      const notFoundHint = /not\s*found/iu.test(message)
        ? `\n${label("meeting.summary.notFoundHint")}`
        : "";
      setError(`${label("meeting.summary.failed", { error: message })}${notFoundHint}`);
    } finally {
      setGenerating(false);
    }
  }, [
    label,
    meeting,
    nearestSegmentId,
    onSaved,
    platform,
    selection,
    sortedSegments,
    template,
    workspaceIdentity,
    workspacePath,
    quinAgentService,
  ]);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-s border-border bg-surface">
      <div className="flex items-center gap-1 border-b border-border px-2 py-1.5">
        <button
          type="button"
          onClick={() => onTabChange("summary")}
          aria-pressed={tab === "summary"}
          className={cn(
            "rounded-md px-2 py-1 text-ui-sm text-foreground-subtle hover:bg-hover",
            tab === "summary" && "bg-selected text-foreground",
          )}
        >
          {label("meeting.summary.title")}
        </button>
        <button
          type="button"
          onClick={() => onTabChange("todos")}
          aria-pressed={tab === "todos"}
          className={cn(
            "rounded-md px-2 py-1 text-ui-sm text-foreground-subtle hover:bg-hover",
            tab === "todos" && "bg-selected text-foreground",
          )}
        >
          {label("meeting.summary.todos")}
        </button>
        <button
          type="button"
          onClick={() => onTabChange("ask")}
          aria-pressed={tab === "ask"}
          className={cn(
            "rounded-md px-2 py-1 text-ui-sm text-foreground-subtle hover:bg-hover",
            tab === "ask" && "bg-selected text-foreground",
          )}
        >
          {label("meeting.ask.title")}
        </button>
        <button
          type="button"
          className="ms-auto rounded-md p-1 text-foreground-subtle hover:bg-hover"
          aria-label={label("common.close")}
          onClick={onClose}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-border px-2 py-2">
        <span className="shrink-0 text-ui-sm text-foreground-subtle">
          {label("meeting.summary.templateLabel")}
        </span>
        <Select
          value={template}
          onValueChange={(value) => setTemplate(value as MeetingSummaryTemplate)}
        >
          <SelectTrigger
            aria-label={label("meeting.summary.templateLabel")}
            className="h-8 min-w-0 flex-1"
            size="lg"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" className="min-w-44">
            {MEETING_SUMMARY_TEMPLATES.map((option) => (
              <SelectItem key={option} value={option}>
                {label(`meeting.template.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={generating || !canGenerate}
          onClick={() => void generate()}
        >
          {generating ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-3.5" aria-hidden="true" />
          )}
          {summary ? label("meeting.summary.regenerate") : label("meeting.summary.generate")}
        </Button>
      </div>
      <p className="border-b border-border px-3 py-1.5 text-ui-xs text-foreground-subtle">
        {label(`meeting.template.${template}.description`)}
      </p>

      {error ? (
        <p className="whitespace-pre-line border-b border-border px-3 py-2 text-ui-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {!canGenerate ? (
        <p className="border-b border-border px-3 py-2 text-ui-xs text-foreground-subtle">
          {label("meeting.summary.recordingHint")}
        </p>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {tab === "ask" ? (
          <MeetingAskPanel
            meetingId={meeting.id}
            segments={sortedSegments}
            summary={summary}
            workspacePath={workspacePath}
            workspaceIdentity={workspaceIdentity}
            onError={setError}
          />
        ) : tab === "summary" ? (
          summary ? (
            <div className="flex flex-col gap-2">
              <p className="m-0 whitespace-pre-wrap text-ui-base/relaxed text-foreground">
                {summary.content}
              </p>
              {summary.modelLabel ? (
                <p className="m-0 text-ui-xs text-foreground-subtlest">
                  {label("meeting.summary.model", { model: summary.modelLabel })}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="m-0 text-ui-sm text-foreground-subtle">{label("meeting.summary.empty")}</p>
          )
        ) : (
          <MeetingTodoList
            todos={localTodos}
            saving={savingTodos}
            segments={sortedSegments}
            onToggle={toggleTodo}
            onSeek={onSeek}
            {...(onCreateTask ? { onCreateTask } : {})}
            label={label}
          />
        )}
      </div>
    </aside>
  );
}
