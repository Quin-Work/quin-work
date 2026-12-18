import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/ui/toast.js";
import type {
  MeetingCaptureStatus,
  MeetingDetail,
  MeetingGroup,
  MeetingListEntry,
  MeetingRecord,
  MeetingSegment,
} from "@quin/shared";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { MeetingListView } from "./MeetingListView.js";
import type { MeetingListFilter } from "./meetingListModel.js";
import { useMeetingAssistant } from "./MeetingAssistantProvider.js";
import { MeetingSummaryPanel } from "./MeetingSummaryPanel.js";
import { MeetingCaptureBar } from "./MeetingCaptureBar.js";
import { MeetingDetailHeader } from "./MeetingDetailHeader.js";
import { MeetingEmptyState } from "./MeetingEmptyState.js";
import { MeetingSubtitles } from "./MeetingSubtitles.js";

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
  const assistant = useMeetingAssistant();
  const [entries, setEntries] = useState<MeetingListEntry[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MeetingListFilter>("unarchived");
  const [groups, setGroups] = useState<MeetingGroup[]>([]);
  /** 右侧面板按需打开（null = 收起，主区占满）；纪要/待办/AI 追问共用一个面板。 */
  const [panelTab, setPanelTab] = useState<"summary" | "todos" | "ask" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MeetingDetail | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const subtitleScrollRef = useRef<HTMLDivElement | null>(null);

  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );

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
        setDetail(await platform.meetingDetail(meetingId));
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

  const isLiveMeeting = assistant.meeting !== null && assistant.meeting.id === selectedId;
  const shownMeeting: MeetingRecord | null = isLiveMeeting
    ? assistant.meeting
    : (detail?.meeting ?? null);
  const shownSegments: MeetingSegment[] = useMemo(() => {
    const source = isLiveMeeting ? assistant.segments : (detail?.segments ?? []);
    return [...source].sort((left, right) => left.startMs - right.startMs);
  }, [assistant.segments, detail?.segments, isLiveMeeting]);

  const capture: MeetingCaptureStatus | null = isLiveMeeting ? assistant.capture : null;
  const recordingActive = shownMeeting?.status === "recording" || shownMeeting?.status === "paused";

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

  const handleExport = async (format: "markdown" | "docx" | "pdf"): Promise<void> => {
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
          onTabChange={setPanelTab}
          onClose={() => setPanelTab(null)}
          meeting={shownMeeting}
          segments={shownSegments}
          summary={detail?.summary}
          todos={detail?.todos ?? []}
          workspacePath={workspacePath}
          workspaceIdentity={workspaceIdentity}
          canGenerate={!recordingActive}
          onSaved={() => void loadDetail(shownMeeting.id)}
          onSeek={seekTo}
          {...(onCreateTaskFromTodo ? { onCreateTask: onCreateTaskFromTodo } : {})}
        />
      ) : null}
    </div>
  );
}
