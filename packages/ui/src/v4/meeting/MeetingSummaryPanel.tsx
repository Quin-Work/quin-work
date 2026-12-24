import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import {
  buildMeetingIncrementalSummaryPrompt,
  buildMeetingSummaryPrompt,
  parseMeetingSummaryOutput,
  MEETING_SUMMARY_TEMPLATES,
  type MeetingRecord,
  type MeetingSegment,
  type MeetingSpeaker,
  type MeetingSummary,
  type MeetingSummaryTemplate,
  type MeetingTodo,
  type MeetingVoiceProfile,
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
import { MeetingAskPanel } from "./MeetingAskPanel.js";
import { MeetingSpeakerManager } from "./MeetingSpeakerManager.js";
import { MeetingSummaryTabs } from "./MeetingSummaryTabs.js";
import { MeetingTodoList } from "./MeetingTodoList.js";
import { useIncrementalSummaryTimer } from "./meetingIncrementalSummary.js";
import type { MeetingPanelTab } from "./MeetingDetailHeader.js";

export { MEETING_INCREMENTAL_SUMMARY_INTERVAL_MS } from "./meetingIncrementalSummary.js";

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
  speakers,
  anonymous = false,
  workspacePath,
  workspaceIdentity,
  canGenerate,
  onSaved,
  onSeek,
  onCreateTask,
  onGuess,
  onRenameSpeaker,
  onMergeSpeakers,
  onUndoSpeakerOp,
  onRegisterVoice,
  onUseSuggestion,
  onRejectGuess,
  onToggleAnonymous,
  onRenameVoiceLibraryEntry,
  onRemoveVoiceLibraryEntry,
  voiceLibrary,
  tab,
  onTabChange,
  onClose,
  recordingActive = false,
  incrementalSummaryEnabled = false,
}: {
  meeting: MeetingRecord;
  segments: readonly MeetingSegment[];
  summary?: MeetingSummary;
  todos: readonly MeetingTodo[];
  /** 说话人注册表（旧数据可为空）。 */
  speakers?: readonly MeetingSpeaker[];
  /** 本场匿名：忽略姓名，只显示「发言人 N」。 */
  anonymous?: boolean;
  workspacePath?: string;
  workspaceIdentity?: string;
  /** 非录制态是否允许生成（录制中经 recordingActive 仍可手动生成与增量刷新）。 */
  canGenerate: boolean;
  onSaved: () => void;
  onSeek: (startMs: number) => void;
  /** 把一条待办发起成当前项目的任务（复用任务列表能力）。 */
  onCreateTask?: (text: string) => void;
  /** 说话人管理面板回调（Task 11 接线；全部可选）。 */
  onGuess?: () => Promise<void> | void;
  onRenameSpeaker?: (speakerId: string, name: string) => void | Promise<void>;
  onMergeSpeakers?: (fromSpeakerId: string, intoSpeakerId: string) => void | Promise<void>;
  /** 返回 false = 没有可撤销历史；返回 undefined（IPC 异常/不可用）不触发禁用。 */
  onUndoSpeakerOp?: () => Promise<boolean | void> | boolean | void;
  onRegisterVoice?: (speakerId: string, name: string) => void | Promise<void>;
  onUseSuggestion?: (speakerId: string) => void | Promise<void>;
  onRejectGuess?: (speakerId: string) => void | Promise<void>;
  onToggleAnonymous?: (anonymous: boolean) => void | Promise<void>;
  onRenameVoiceLibraryEntry?: (id: string, name: string) => void | Promise<void>;
  onRemoveVoiceLibraryEntry?: (id: string) => void | Promise<void>;
  voiceLibrary?: readonly MeetingVoiceProfile[];
  /** 当前标签页（受控：由主视图工具条打开/切换，默认收起）。 */
  tab: MeetingPanelTab;
  onTabChange: (tab: MeetingPanelTab) => void;
  onClose: () => void;
  /** 录制中也可手动生成；且允许增量定时刷新。 */
  recordingActive?: boolean;
  /** 设置页「录制中定时刷新纪要」开关。 */
  incrementalSummaryEnabled?: boolean;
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
  // ref 供增量定时器读取最新状态（不触发重渲染，也不会因片段变化重建 interval）。
  const generatingRef = useRef(false);
  /** 上次成功生成时的片段数：增量只发送此后新增的片段。 */
  const lastGeneratedCountRef = useRef(0);
  // 当前面板实际展示的会议 id（供在途生成落地前判断是否已切换会议）。
  const activeMeetingIdRef = useRef(meeting.id);
  activeMeetingIdRef.current = meeting.id;
  const [error, setError] = useState<string | null>(null);
  const [localTodos, setLocalTodos] = useState<MeetingTodo[]>([...todos]);
  const [savingTodos, setSavingTodos] = useState(false);

  useEffect(() => {
    setLocalTodos([...todos]);
  }, [todos]);

  // 切换会议时重置增量计数与上一场错误提示，避免跨会议复用实例导致增量漏发或静默失效。
  useEffect(() => {
    lastGeneratedCountRef.current = 0;
    setError(null);
  }, [meeting.id]);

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

  const generate = useCallback(async (options?: { incremental?: boolean }) => {
    if (!selection || !workspacePath || !quinAgentService) {
      setError(label("meeting.summary.noModel"));
      return;
    }
    const incremental = options?.incremental === true;
    generatingRef.current = true;
    setGenerating(true);
    setError(null);
    // 以开始生成时的片段数为准：生成期间新到的片段留给下一轮增量。
    const generatedCount = sortedSegments.length;
    try {
      const speakerOptions = {
        ...(speakers ? { speakers } : {}),
        ...(anonymous ? { anonymous: true } : {}),
      };
      const prompt = incremental
        ? buildMeetingIncrementalSummaryPrompt({
            meeting,
            summary: { content: summary?.content ?? "" },
            newSegments: sortedSegments.slice(lastGeneratedCountRef.current),
            template,
            speakerOptions,
          })
        : buildMeetingSummaryPrompt({ meeting, segments: sortedSegments, template, speakerOptions });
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
      // 保留既有待办的完成勾选：按文本匹配 done，新出现的待办默认未完成（避免增量每分钟重置勾选）。
      const doneTexts = new Set(
        localTodos.filter((todo) => todo.done).map((todo) => todo.text.trim()),
      );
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
        done: doneTexts.has(todo.text.trim()),
        createdAtMs: created,
      }));
      await platform?.meetingSaveTodos?.({ meetingId: meeting.id, todos: nextTodos });
      // 生成在途期间已切换到其它会议：结果已落盘到原会议，丢弃本地状态更新以免污染新会议。
      if (activeMeetingIdRef.current !== meeting.id) return;
      setLocalTodos(nextTodos);
      // 手动/增量成功都同步已生成片段数，增量路径只送新增部分。
      lastGeneratedCountRef.current = generatedCount;
      // 仅手动生成时切回纪要页；自动增量不应把用户从其它标签/关闭态拉回。
      if (!incremental) onTabChange("summary");
      onSaved();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      const notFoundHint = /not\s*found/iu.test(message)
        ? `\n${label("meeting.summary.notFoundHint")}`
        : "";
      setError(`${label("meeting.summary.failed", { error: message })}${notFoundHint}`);
    } finally {
      generatingRef.current = false;
      setGenerating(false);
    }
  }, [
    anonymous,
    label,
    localTodos,
    meeting,
    nearestSegmentId,
    onSaved,
    onTabChange,
    platform,
    selection,
    sortedSegments,
    speakers,
    summary,
    template,
    workspaceIdentity,
    workspacePath,
    quinAgentService,
  ]);

  const generateRef = useRef(generate);
  generateRef.current = generate;
  // 录制中定时刷新：仅当录制中 + 开关开 + tab=summary，且有新增片段且不在生成中时触发增量生成。
  useIncrementalSummaryTimer({
    recordingActive,
    incrementalSummaryEnabled,
    tab,
    canGenerate: Boolean(selection && workspacePath && quinAgentService),
    segmentCount: sortedSegments.length,
    isGenerating: () => generatingRef.current,
    getLastGeneratedCount: () => lastGeneratedCountRef.current,
    onTick: () => void generateRef.current({ incremental: true }),
  });

  return (
    <aside className="flex w-80 shrink-0 flex-col border-s border-border bg-surface">
      <MeetingSummaryTabs tab={tab} onTabChange={onTabChange} onClose={onClose} label={label} />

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
          disabled={generating || !(canGenerate || recordingActive)}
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
      {!(canGenerate || recordingActive) ? (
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
            speakers={speakers}
            anonymous={anonymous}
            workspacePath={workspacePath}
            workspaceIdentity={workspaceIdentity}
            onError={setError}
          />
        ) : tab === "speakers" ? (
          // key={meeting.id}：切换会议时强制重挂载 Manager，重置搜索词、本地忽略的建议、
          // 行内草稿与 Dialog 目标等本地状态，避免跨会议污染。
          <MeetingSpeakerManager
            key={meeting.id}
            meetingId={meeting.id}
            speakers={speakers ?? []}
            segments={sortedSegments}
            anonymous={anonymous}
            // 录制中也可改名/合并/登记声纹（不按状态锁定编辑能力）。
            canEdit
            label={label}
            {...(voiceLibrary ? { voiceLibrary } : {})}
            {...(onGuess ? { onGuess } : {})}
            {...(onRenameSpeaker ? { onRename: onRenameSpeaker } : {})}
            {...(onMergeSpeakers ? { onMerge: onMergeSpeakers } : {})}
            {...(onUndoSpeakerOp ? { onUndo: onUndoSpeakerOp } : {})}
            {...(onRegisterVoice ? { onRegisterVoice } : {})}
            {...(onUseSuggestion ? { onUseSuggestion } : {})}
            {...(onRejectGuess ? { onRejectGuess } : {})}
            {...(onToggleAnonymous ? { onToggleAnonymous } : {})}
            {...(onRenameVoiceLibraryEntry ? { onRenameVoiceLibraryEntry } : {})}
            {...(onRemoveVoiceLibraryEntry ? { onRemoveVoiceLibraryEntry } : {})}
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
