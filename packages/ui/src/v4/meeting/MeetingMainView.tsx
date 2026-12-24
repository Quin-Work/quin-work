import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/ui/toast.js";
import type {
  MeetingCaptureStatus,
  MeetingDetail,
  MeetingGroup,
  MeetingListEntry,
  MeetingRecord,
  MeetingSegment,
  MeetingSpeaker,
} from "@quin/shared";
import { normalizeMeetingSettings } from "@quin/shared";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { useModelSelectionServiceView } from "@/hooks/useModelSelectionView.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { MeetingListView } from "./MeetingListView.js";
import type { MeetingListFilter } from "./meetingListModel.js";
import { useMeetingAssistant } from "./MeetingAssistantProvider.js";
import { MeetingSummaryPanel } from "./MeetingSummaryPanel.js";
import { MeetingCaptureBar } from "./MeetingCaptureBar.js";
import { MeetingDetailHeader, type MeetingPanelTab } from "./MeetingDetailHeader.js";
import { MeetingEmptyState } from "./MeetingEmptyState.js";
import { MeetingSubtitles } from "./MeetingSubtitles.js";
import { runSpeakerNameGuess } from "./meetingSpeakerGuess.js";
import { isLiveMeetingRecord, resolveShownMeeting } from "./meetingLiveMeetingState.js";
import { useMeetingSpeakerActions } from "./useMeetingSpeakerActions.js";

/** 是否存在可猜名的根说话人（未合并、无手动姓名、尚无猜名）。自动与手动猜名共用同一条件。 */
function hasUnnamedRootSpeaker(speakers: readonly MeetingSpeaker[]): boolean {
  return speakers.some(
    (speaker) => !speaker.mergedInto && !speaker.name?.trim() && !speaker.guess,
  );
}

/**
 * 会议助手主视图（右侧整区，对齐方案 §五 的信息架构）。
 *
 * 左列表：进行中 + 历史（标题/时间/时长/片段数），支持搜索；
 * 主区：录制工具条 + 实时字幕；录制状态来自应用级 Provider（切页面不中断采集）。
 *
 * P1 只做列表/字幕/录制控制；纪要、待办、章节时间线在 P3 补右侧面板。
 */
export function MeetingMainView({
  workspacePath,
  workspaceIdentity,
  onCreateTaskFromTodo,
}: {
  /** 纪要生成走当前 Host 的模型链，需要 workspace 目标。 */
  workspacePath?: string;
  workspaceIdentity?: string;
  /** 把一条待办发起成当前项目的任务（复用任务列表）。 */
  onCreateTaskFromTodo?: (text: string) => void;
} = {}) {
  const { intl } = useQuinIntl();
  const platform = useOptionalPlatform();
  // 猜名走当前主模型（与纪要/追问同一份 ModelSelection 读取逻辑；无服务时安全降级）。
  const services = useOptionalServices();
  const quinAgentService = services?.quinAgentService;
  const modelRead = useModelSelectionServiceView(
    services?.modelSelectionService,
    Boolean(workspacePath?.trim()),
    "missing-target",
  );
  const selection =
    modelRead.state.status === "ready"
      ? (modelRead.state.view.effectiveSelection ?? modelRead.state.view.preferredSelection)
      : null;
  const assistant = useMeetingAssistant();
  const { settings } = useSettings();
  // 会议设置归一化（显示模式、猜名开关等，与设置页同口径）。
  const meetingSettings = useMemo(() => normalizeMeetingSettings(settings?.meeting), [settings?.meeting]);
  const speakerDisplayMode = meetingSettings.speakerDisplayMode;
  const [entries, setEntries] = useState<MeetingListEntry[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MeetingListFilter>("unarchived");
  const [groups, setGroups] = useState<MeetingGroup[]>([]);
  /** 右侧面板按需打开（null = 收起，主区占满）；纪要/待办/AI 追问/说话人共用一个面板。 */
  const [panelTab, setPanelTab] = useState<MeetingPanelTab | null>(null);
  /** 已自动触发过猜名的会议 id（成功或失败都记录，避免无限重试）。 */
  const autoGuessRef = useRef<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** 当前选中会议的最新值：供异步回调判断是否已切换会议，避免过期闭包/覆盖 detail。 */
  const selectedIdRef = useRef<string | null>(null);
  const [detail, setDetail] = useState<MeetingDetail | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const subtitleScrollRef = useRef<HTMLDivElement | null>(null);

  const label = useCallback((id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values), [intl]);

  // 同步当前选中会议 id（声明在所有依赖 selectedId 的 effect 之前，保证先于 loadDetail 执行）。
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const reload = useCallback(async () => {
    if (!platform?.meetingList) {
      setEntries([]);
      return;
    }
    try {
      setEntries(await platform.meetingList(query.trim() ? { query: query.trim() } : {}));
      setListError(null);
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error));
    }
  }, [platform, query]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const loadGroups = useCallback(async () => {
    if (!platform?.meetingListGroups) {
      setGroups([]);
      return;
    }
    try {
      setGroups(await platform.meetingListGroups());
    } catch {
      setGroups([]);
    }
  }, [platform]);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  const loadDetail = useCallback(
    async (meetingId: string) => {
      if (!platform?.meetingDetail) return;
      try {
        const next = await platform.meetingDetail(meetingId);
        // 异步拉取期间用户可能已切到别的会议：丢弃过期结果，避免 detail 被旧会议覆盖。
        if (selectedIdRef.current !== meetingId) return;
        setDetail(next);
      } catch (error) {
        setListError(error instanceof Error ? error.message : String(error));
      }
    },
    [platform],
  );

  // 录制结束时列表要出现这一场（以及最新时长/片段数）。
  useEffect(() => {
    if (assistant.meeting?.status === "ended") void reload();
  }, [assistant.meeting?.status, reload]);

  // 录制结束后重新拉取详情：拿到包含说话人注册表的最新数据（结束后的自动猜名依赖它）。
  useEffect(() => {
    if (assistant.meeting?.status === "ended" && assistant.meeting.id === selectedId) {
      void loadDetail(assistant.meeting.id);
    }
  }, [assistant.meeting?.id, assistant.meeting?.status, loadDetail, selectedId]);

  // 新会议开始后自动选中它。
  useEffect(() => {
    if (assistant.meeting) setSelectedId(assistant.meeting.id);
  }, [assistant.meeting?.id]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  // 仅录制中/暂停视为直播态；结束（ended）后走 detail，编辑/删除/改派/撤销与 flush 尾段才能刷新。
  const isLiveMeeting = isLiveMeetingRecord(assistant.meeting, selectedId);
  // 直播态以 assistant.meeting 为实时源；改名与「本场匿名」只落库，同 id 且 detail 不旧时合并到展示记录。
  const shownMeeting: MeetingRecord | null = resolveShownMeeting(assistant.meeting, isLiveMeeting, detail);
  const shownSegments: MeetingSegment[] = useMemo(() => {
    const source = isLiveMeeting ? assistant.segments : (detail?.segments ?? []);
    return [...source].sort((left, right) => left.startMs - right.startMs);
  }, [assistant.segments, detail?.segments, isLiveMeeting]);

  const capture: MeetingCaptureStatus | null = isLiveMeeting ? assistant.capture : null;
  const recordingActive = shownMeeting?.status === "recording" || shownMeeting?.status === "paused";

  /** AI 猜名（手动按钮与结束后自动触发共用）：只发文本给当前主模型，结果逐条保存后刷新详情。 */
  const handleGuess = useCallback(async (): Promise<void> => {
    const target = shownMeeting;
    const targetWorkspace = workspacePath?.trim();
    const saveGuess = platform?.meetingSpeakerSaveGuess;
    if (!target || !targetWorkspace || !selection || !quinAgentService || !platform || !saveGuess)
      return;
    const speakers = detail?.speakers ?? [];
    // 没有可猜名的根说话人时不发模型请求（与自动猜名的触发条件保持一致）。
    if (!hasUnnamedRootSpeaker(speakers)) return;
    const guesses = await runSpeakerNameGuess({
      meeting: target,
      segments: shownSegments,
      speakers,
      workspacePath: targetWorkspace,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      selection,
      generateText: (request) => quinAgentService.generateWorkspaceText(request),
    });
    for (const guess of guesses) {
      await saveGuess.call(platform, {
        meetingId: target.id,
        speakerId: guess.speakerId,
        name: guess.name,
        evidence: guess.evidence,
        ...(guess.segmentId ? { segmentId: guess.segmentId } : {}),
      });
    }
    // 模型调用与逐条保存期间用户可能已切到别的会议：仅当仍选中目标会议时才刷新详情。
    if (guesses.length > 0 && selectedIdRef.current === target.id) {
      await loadDetail(target.id);
    }
  }, [
    detail?.speakers,
    loadDetail,
    platform,
    quinAgentService,
    selection,
    shownMeeting,
    shownSegments,
    workspaceIdentity,
    workspacePath,
  ]);

  // 会议结束后自动猜名：设置允许、存在无猜名的无名根说话人、且本场未自动试过时才触发。
  useEffect(() => {
    const target = shownMeeting;
    if (!target || target.status !== "ended") return;
    if (!meetingSettings.speakerGuessEnabled) return;
    if (autoGuessRef.current.has(target.id)) return;
    const speakers = detail?.speakers ?? [];
    if (!hasUnnamedRootSpeaker(speakers)) return;
    if (
      !workspacePath?.trim() ||
      !selection ||
      !quinAgentService ||
      !platform?.meetingSpeakerSaveGuess
    )
      return;
    // 先记录再调用：成功或失败都不再自动重试；失败静默记日志，不弹错。
    autoGuessRef.current.add(target.id);
    void handleGuess().catch((error: unknown) => {
      logger.warn("[meeting] 自动猜名失败", { error });
    });
  }, [
    detail?.speakers,
    handleGuess,
    meetingSettings.speakerGuessEnabled,
    platform,
    quinAgentService,
    selection,
    shownMeeting,
    workspacePath,
  ]);

  const speakerActions = useMeetingSpeakerActions({ platform, meetingId: shownMeeting?.id ?? null,
    loadDetail, reload, setListError, pollWhileLive: isLiveMeeting && panelTab === "speakers" && recordingActive });

  /** 待办/纪要里的 [mm:ss] 跳回字幕：滚到时间最近的那一行。 */
  const seekTo = useCallback((startMs: number) => {
    const container = subtitleScrollRef.current;
    if (!container) return;
    let nearest: HTMLElement | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const node of container.querySelectorAll<HTMLElement>("[data-start-ms]")) {
      const distance = Math.abs(Number(node.dataset.startMs) - startMs);
      if (distance < bestDistance) {
        bestDistance = distance;
        nearest = node;
      }
    }
    nearest?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const handleStart = async (): Promise<void> => {
    await assistant.start({});
    await reload();
  };

  const handleEnd = async (): Promise<void> => {
    const meetingId = assistant.meeting?.id ?? null;
    await assistant.end();
    await reload();
    if (meetingId) setSelectedId(meetingId);
  };

  const handleExport = async (format: "markdown" | "docx" | "pdf" | "srt" | "vtt"): Promise<void> => {
    const target = shownMeeting;
    if (!platform?.meetingExport || !target) return;
    try {
      const result = await platform.meetingExport({ meetingId: target.id, format });
      if (result.saved) {
        toast(label("meeting.export.saved"), { variant: "success", durationMs: 4_000 });
      }
    } catch (error) {
      toast(
        label("meeting.export.failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
        { variant: "warning" },
      );
    }
  };

  const handleDelete = async (meetingId: string): Promise<void> => {
    if (!platform?.meetingDelete) return;
    await platform.meetingDelete(meetingId).catch((error: unknown) => {
      setListError(error instanceof Error ? error.message : String(error));
    });
    if (selectedId === meetingId) setSelectedId(null);
    await reload();
  };

  const handleRename = async (meetingId: string, title: string): Promise<void> => {
    try {
      await platform?.meetingUpdate?.({ meetingId, title });
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error));
    }
    await reload();
    if (selectedId === meetingId) await loadDetail(meetingId);
  };

  const handleCreateGroup = async (name: string): Promise<void> => {
    try {
      await platform?.meetingCreateGroup?.({ name });
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error));
    }
    await loadGroups();
  };

  const handleMoveToGroup = async (meetingId: string, groupId: string | null): Promise<void> => {
    try {
      await platform?.meetingUpdate?.({ meetingId, groupId });
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error));
    }
    await reload();
    if (selectedId === meetingId) await loadDetail(meetingId);
  };

  const handleArchive = async (meetingId: string, archived: boolean): Promise<void> => {
    try {
      await platform?.meetingUpdate?.({ meetingId, archived });
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error));
    }
    await reload();
  };

  const errorText = assistant.error
    ? assistant.error.startsWith("meeting.")
      ? label(assistant.error)
      : assistant.error
    : null;

  return (
    <div className="flex h-full min-h-0 w-full">
      <MeetingListView
        label={label}
        entries={entries}
        selectedId={selectedId}
        query={query}
        onQueryChange={setQuery}
        onSelect={setSelectedId}
        onDelete={(meetingId) => void handleDelete(meetingId)}
        liveMeetingId={assistant.meeting?.id ?? null}
        listError={listError}
        startDisabled={assistant.busy || recordingActive}
        onStart={() => void handleStart()}
        listening={recordingActive}
        onStop={() => void handleEnd()}
        filter={filter}
        onFilterChange={setFilter}
        engineReady={assistant.capture?.engineReady ?? assistant.engineReady}
        groups={groups}
        onRename={(meetingId, title) => void handleRename(meetingId, title)}
        onCreateGroup={(name) => void handleCreateGroup(name)}
        onMoveToGroup={(meetingId, groupId) => void handleMoveToGroup(meetingId, groupId)}
        onArchive={(meetingId, archived) => void handleArchive(meetingId, archived)}
      />

      <section className="flex min-w-0 flex-1 flex-col">
        {shownMeeting ? (
          <>
            <MeetingDetailHeader
              meeting={shownMeeting}
              displayDurationMs={capture?.durationMs ?? Math.max(shownMeeting.durationMs, 0)}
              isLive={isLiveMeeting}
              panelTab={panelTab}
              onPanelTabChange={setPanelTab}
              onPause={() => void assistant.pause()}
              onResume={() => void assistant.resume()}
              onEnd={() => void handleEnd()}
              onExport={(format) => void handleExport(format)}
              exportAvailable={platform?.meetingExport !== undefined}
              label={label}
              onRenameTitle={(title) => void handleRename(shownMeeting.id, title)}
            />

            {isLiveMeeting ? (
              <MeetingCaptureBar
                capture={capture}
                systemAudioDegraded={assistant.systemAudioDegraded}
                label={label}
              />
            ) : null}

            {errorText ? (
              <p className="border-b border-border px-4 py-2 text-ui-sm text-destructive" role="alert">
                {errorText}
              </p>
            ) : null}

            <MeetingSubtitles
              segments={shownSegments}
              recordingActive={recordingActive}
              label={label}
              scrollRef={subtitleScrollRef}
              speakers={detail?.speakers}
              anonymous={shownMeeting?.speakerAnonymous === true}
              displayMode={speakerDisplayMode}
              {...speakerActions}
            />
          </>
        ) : (
          <MeetingEmptyState
            disabled={assistant.busy || recordingActive}
            onStart={() => void handleStart()}
            label={label}
          />
        )}
      </section>

      {shownMeeting && panelTab !== null ? (
        <MeetingSummaryPanel
          tab={panelTab}
          onTabChange={setPanelTab} onClose={() => setPanelTab(null)}
          meeting={shownMeeting}
          segments={shownSegments}
          summary={detail?.summary}
          todos={detail?.todos ?? []}
          speakers={detail?.speakers}
          anonymous={shownMeeting?.speakerAnonymous === true}
          workspacePath={workspacePath}
          workspaceIdentity={workspaceIdentity}
          canGenerate={!recordingActive} recordingActive={recordingActive}
          incrementalSummaryEnabled={meetingSettings.incrementalSummaryEnabled}
          onGuess={handleGuess}
          onMergeSpeakers={speakerActions.onMergeSpeaker}
          {...speakerActions}
          onSaved={() => void loadDetail(shownMeeting.id)}
          onSeek={seekTo}
          {...(onCreateTaskFromTodo ? { onCreateTask: onCreateTaskFromTodo } : {})}
        />
      ) : null}
    </div>
  );
}
