import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Loader2, RotateCcw, Sparkles } from "lucide-react";
import {
  formatMeetingSpeakerName,
  type MeetingSegment,
  type MeetingSpeaker,
  type MeetingVoiceProfile,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { Switch } from "@/components/ui/switch.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { logger } from "@/logger.js";
import {
  SpeakerRow,
  VoiceLibraryRow,
  runQuietly,
  type MaybePromise,
} from "./MeetingSpeakerRow.js";

export interface MeetingSpeakerManagerProps {
  meetingId: string;
  speakers: readonly MeetingSpeaker[];
  /**
   * 逐字稿片段（可选）：改派/编辑/删除逐字稿只改 segments、不改 speakers，
   * 把它纳入「历史变化签名」后，这类操作也能重新启用撤销按钮。缺省时仅按 speakers 判断。
   */
  segments?: readonly MeetingSegment[];
  /** 本场匿名：忽略姓名，只显示「发言人 N」。 */
  anonymous: boolean;
  /** 是否可编辑（录制中也可改名/合并/登记声纹）。 */
  canEdit: boolean;
  label: (id: string, values?: Record<string, string>) => string;
  /** 声纹库条目（不传时尝试从 platform 拉取；测试可直接注入）。 */
  voiceLibrary?: readonly MeetingVoiceProfile[];
  /**
   * 保留给调用方：Manager 自身不会调用它，IPC 动作完成后的详情刷新由调用方自行 loadDetail。
   */
  onReload?: () => void;
  onRename?: (speakerId: string, name: string) => MaybePromise;
  onMerge?: (fromSpeakerId: string, intoSpeakerId: string) => MaybePromise;
  onUndo?: () => MaybePromise<boolean | void>;
  onRegisterVoice?: (speakerId: string, name: string) => MaybePromise;
  onUseSuggestion?: (speakerId: string) => MaybePromise;
  onRejectGuess?: (speakerId: string) => MaybePromise;
  onToggleAnonymous?: (anonymous: boolean) => MaybePromise;
  onGuess?: () => MaybePromise;
  onRenameVoiceLibraryEntry?: (id: string, name: string) => MaybePromise;
  onRemoveVoiceLibraryEntry?: (id: string) => MaybePromise;
}

/**
 * 会议说话人管理面板（Task 10）：
 * 顶部工具条（搜索/撤销/AI 猜名/本场匿名）+ 说话人列表 + 折叠的跨会议声纹库。
 * 所有 IPC 回调均可选；未传时对应控件禁用或隐藏，不崩溃。
 */
export function MeetingSpeakerManager({
  meetingId,
  speakers,
  segments,
  anonymous,
  canEdit,
  label,
  voiceLibrary,
  onRename,
  onMerge,
  onUndo,
  onRegisterVoice,
  onUseSuggestion,
  onRejectGuess,
  onToggleAnonymous,
  onGuess,
  onRenameVoiceLibraryEntry,
  onRemoveVoiceLibraryEntry,
}: MeetingSpeakerManagerProps) {
  const platform = useOptionalPlatform();
  const [query, setQuery] = useState("");
  const [undoing, setUndoing] = useState(false);
  /** 撤销返回 false（无历史）后禁用按钮，直到说话人列表更新（有新操作）。 */
  const [undoAvailable, setUndoAvailable] = useState(true);
  const [guessing, setGuessing] = useState(false);
  /** 本地忽略的声纹建议（服务端未提供专门的忽略 IPC，最小实现先本地隐藏）。 */
  const [dismissedSuggestions, setDismissedSuggestions] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [registerTarget, setRegisterTarget] = useState<MeetingSpeaker | null>(null);
  const [registerName, setRegisterName] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [fetchedLibrary, setFetchedLibrary] = useState<MeetingVoiceProfile[]>([]);
  /** 声纹库变更版本号：重命名/删除/登记成功后自增，驱动下方副作用重拉 voiceLibraryList。 */
  const [libraryVersion, setLibraryVersion] = useState(0);
  const refetchLibrary = useCallback(() => setLibraryVersion((version) => version + 1), []);

  // 说话人内容变化（新操作完成 / 撤销后 loadDetail）时重新允许撤销。
  // 用内容签名而非 `speakers` 数组引用做依赖，避免父级每次 render 新建数组时误启用已禁用的按钮。
  const speakersSignature = useMemo(
    () =>
      speakers
        .map((speaker) =>
          [
            speaker.speakerId,
            speaker.name ?? "",
            speaker.mergedInto ?? "",
            speaker.guess?.name ?? "",
            speaker.guess?.rejectedAtMs ?? "",
          ].join("|"),
        )
        .join("\n"),
    [speakers],
  );
  // 逐字稿内容变化（改派片段说话人 / 编辑、删除逐字稿后 loadDetail）时同样重新允许撤销：
  // 这些操作只改 segments、不触碰 speakers，单靠 speakersSignature 无法察觉。
  const segmentsSignature = useMemo(
    () =>
      (segments ?? [])
        .map((segment) => [segment.id, segment.speaker ?? "", segment.text].join("|"))
        .join("\n"),
    [segments],
  );
  const historySignature = `${speakersSignature}\n${segmentsSignature}`;
  useEffect(() => {
    setUndoAvailable(true);
  }, [historySignature]);

  // 未显式传入声纹库时，尝试从 platform 拉取（无 IPC 能力时保持空列表）。
  useEffect(() => {
    if (voiceLibrary !== undefined) return;
    const listFn = platform?.meetingVoiceLibraryList;
    if (!listFn) return;
    let cancelled = false;
    void Promise.resolve(listFn.call(platform)).then(
      (profiles) => {
        if (!cancelled) setFetchedLibrary(profiles);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [libraryVersion, platform, voiceLibrary]);

  const library = voiceLibrary ?? fetchedLibrary;

  const roots = useMemo(
    () =>
      speakers
        .filter((speaker) => !speaker.mergedInto)
        .sort((left, right) => left.number - right.number),
    [speakers],
  );

  // 仅当存在「无名且尚无猜名」的根说话人时才允许 AI 猜名（被否决过的猜名不再可猜）。
  const hasGuessable = useMemo(
    () => roots.some((speaker) => !speaker.name?.trim() && !speaker.guess),
    [roots],
  );

  // 声纹库重命名/删除成功后重拉一次本地列表，避免界面与落盘的声纹库不一致。
  // 调用方回调失败时以 rejection 表示（hook 会 rethrow），这里 await 会抛出、跳过重拉；
  // VoiceLibraryRow 的 runQuietly 会兜底捕获并记日志。
  const handleRenameVoiceLibraryEntry = useCallback(
    async (id: string, name: string) => {
      await onRenameVoiceLibraryEntry?.(id, name);
      refetchLibrary();
    },
    [onRenameVoiceLibraryEntry, refetchLibrary],
  );
  const handleRemoveVoiceLibraryEntry = useCallback(
    async (id: string) => {
      await onRemoveVoiceLibraryEntry?.(id);
      refetchLibrary();
    },
    [onRemoveVoiceLibraryEntry, refetchLibrary],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return roots;
    return roots.filter((speaker) => {
      const numberLabel = formatMeetingSpeakerName(speakers, speaker.speakerId, "number");
      const candidates = [
        speaker.name?.trim() ?? "",
        speaker.guess?.name ?? "",
        numberLabel,
        String(speaker.number),
      ];
      return candidates.some((text) => text.toLowerCase().includes(needle));
    });
  }, [query, roots, speakers]);

  const dismissSuggestion = useCallback((speakerId: string) => {
    setDismissedSuggestions((previous) => {
      const next = new Set(previous);
      next.add(speakerId);
      return next;
    });
  }, []);

  const handleUndo = useCallback(async () => {
    if (!onUndo || undoing) return;
    setUndoing(true);
    try {
      const result = await onUndo();
      if (result === false) setUndoAvailable(false);
    } catch (error) {
      logger.warn("[meeting] 撤销说话人操作失败", { error });
    } finally {
      setUndoing(false);
    }
  }, [onUndo, undoing]);

  const handleGuessClick = useCallback(async () => {
    if (!onGuess || guessing) return;
    setGuessing(true);
    try {
      await onGuess();
    } catch (error) {
      logger.warn("[meeting] AI 猜名失败", { error });
    } finally {
      setGuessing(false);
    }
  }, [guessing, onGuess]);

  const openRegisterDialog = useCallback((speaker: MeetingSpeaker) => {
    const pendingGuessName =
      speaker.guess && speaker.guess.rejectedAtMs === undefined ? speaker.guess.name : "";
    setRegisterName(speaker.name?.trim() || pendingGuessName);
    setRegisterTarget(speaker);
  }, []);

  const confirmRegister = useCallback(() => {
    const target = registerTarget;
    const name = registerName.trim();
    if (!target || !name) return;
    setRegisterTarget(null);
    const task = onRegisterVoice?.(target.speakerId, name);
    if (!task) return;
    // 登记成功后声纹库多了一条，重拉一次列表；失败时回调以 rejection 表示，.then 不会执行。
    runQuietly(
      Promise.resolve(task).then(() => refetchLibrary()),
      "[meeting] 登记声纹失败",
    );
  }, [onRegisterVoice, refetchLibrary, registerName, registerTarget]);

  return (
    <div className="flex flex-col gap-3" data-meeting-id={meetingId}>
      <div className="flex flex-col gap-2">
        <Input
          size="sm"
          aria-label={label("meeting.speaker.searchPlaceholder")}
          placeholder={label("meeting.speaker.searchPlaceholder")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!onUndo || undoing || !undoAvailable}
            onClick={() => void handleUndo()}
          >
            {undoing ? (
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="size-3" aria-hidden="true" />
            )}
            {label("meeting.speaker.undo")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!onGuess || guessing || !hasGuessable}
            onClick={() => void handleGuessClick()}
          >
            {guessing ? (
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-3" aria-hidden="true" />
            )}
            {guessing ? label("meeting.speaker.guessRunning") : label("meeting.speaker.guessTitle")}
          </Button>
          <div
            className="ms-auto flex items-center gap-1.5 text-ui-sm text-foreground-subtle"
            title={label("meeting.speaker.anonymousHint")}
          >
            <Switch
              size="sm"
              aria-label={label("meeting.speaker.anonymous")}
              checked={anonymous}
              disabled={!onToggleAnonymous}
              onCheckedChange={(checked) =>
                runQuietly(onToggleAnonymous?.(checked), "[meeting] 切换匿名失败")
              }
            />
            <span>{label("meeting.speaker.anonymous")}</span>
          </div>
        </div>
        <p className="m-0 text-ui-xs text-foreground-subtlest">
          {label("meeting.speaker.anonymousHint")}
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="m-0 text-ui-sm text-foreground-subtle">{label("meeting.speaker.empty")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {filtered.map((speaker) => (
            <SpeakerRow
              key={speaker.speakerId}
              speaker={speaker}
              speakers={speakers}
              anonymous={anonymous}
              canEdit={canEdit}
              label={label}
              suggestionDismissed={dismissedSuggestions.has(speaker.speakerId)}
              onDismissSuggestion={dismissSuggestion}
              onRename={onRename}
              onMerge={onMerge}
              onRequestRegister={
                onRegisterVoice ? () => openRegisterDialog(speaker) : undefined
              }
              onUseSuggestion={onUseSuggestion}
              onRejectGuess={onRejectGuess}
            />
          ))}
        </ul>
      )}

      <section className="border-t border-border pt-2">
        <button
          type="button"
          aria-expanded={libraryOpen}
          className="flex w-full items-center gap-1 text-start text-ui-sm text-foreground-subtle hover:text-foreground"
          onClick={() => setLibraryOpen((previous) => !previous)}
        >
          {libraryOpen ? (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="size-3.5" aria-hidden="true" />
          )}
          {label("meeting.speaker.librarySection")}
        </button>
        {libraryOpen ? (
          library.length === 0 ? (
            <p className="m-0 px-1 py-2 text-ui-sm text-foreground-subtle">
              {label("meeting.speaker.libraryEmpty")}
            </p>
          ) : (
            <ul className="m-0 mt-1 flex list-none flex-col gap-1 p-0">
              {library.map((profile) => (
                <VoiceLibraryRow
                  key={profile.id}
                  profile={profile}
                  label={label}
                  {...(onRenameVoiceLibraryEntry ? { onRename: handleRenameVoiceLibraryEntry } : {})}
                  {...(onRemoveVoiceLibraryEntry ? { onRemove: handleRemoveVoiceLibraryEntry } : {})}
                />
              ))}
            </ul>
          )
        ) : null}
      </section>

      <Dialog
        open={registerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRegisterTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{label("meeting.speaker.libraryRegisterTitle")}</DialogTitle>
            <DialogDescription>{label("meeting.speaker.libraryRegisterConfirm")}</DialogDescription>
          </DialogHeader>
          <Input
            aria-label={label("meeting.speaker.libraryRegisterName")}
            placeholder={label("meeting.speaker.libraryRegisterName")}
            value={registerName}
            onChange={(event) => setRegisterName(event.target.value)}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRegisterTarget(null)}>
              {label("common.cancel")}
            </Button>
            <Button
              type="button"
              disabled={registerName.trim().length === 0 || !onRegisterVoice}
              onClick={confirmRegister}
            >
              {label("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
