import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  formatMeetingSpeakerName,
  type MeetingSpeaker,
  type MeetingVoiceProfile,
} from "@quin/shared";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { cn } from "@/components/lib/utils.js";
import { logger } from "@/logger.js";
import { speakerInitial, speakerToneOf } from "./meetingSpeakerPalette.js";

export type MaybePromise<T = void> = T | Promise<T>;

/** 吞掉异步回调的 rejection，只记日志，避免未处理拒绝冒泡到 UI；失败时可选回调 onError 做本地回滚。 */
export function runQuietly(
  task: MaybePromise | undefined,
  message: string,
  onError?: () => void,
): void {
  if (!task) return;
  void Promise.resolve(task).catch((error: unknown) => {
    logger.warn(message, { error });
    onError?.();
  });
}

/** 单行说话人卡片：头像/生效名/改名输入/状态徽标/合并/登记声纹。 */
export function SpeakerRow({
  speaker,
  speakers,
  anonymous,
  canEdit,
  label,
  suggestionDismissed,
  onDismissSuggestion,
  onRename,
  onMerge,
  onRequestRegister,
  onUseSuggestion,
  onRejectGuess,
}: {
  speaker: MeetingSpeaker;
  speakers: readonly MeetingSpeaker[];
  anonymous: boolean;
  canEdit: boolean;
  label: (id: string, values?: Record<string, string>) => string;
  suggestionDismissed: boolean;
  onDismissSuggestion: (speakerId: string) => void;
  onRename?: (speakerId: string, name: string) => MaybePromise;
  onMerge?: (fromSpeakerId: string, intoSpeakerId: string) => MaybePromise;
  /** 点击「记住这个声音」：由管理器打开确认 Dialog。 */
  onRequestRegister?: () => void;
  onUseSuggestion?: (speakerId: string) => MaybePromise;
  onRejectGuess?: (speakerId: string) => MaybePromise;
}) {
  const [nameDraft, setNameDraft] = useState(speaker.name ?? "");
  /** 合并是「动作」型选择：选完回到占位提示（空串 = 未选）。 */
  const [mergeTarget, setMergeTarget] = useState("");
  /** Enter 与随后的 blur 只提交一次。 */
  const committedRef = useRef(false);

  // 外部姓名更新（改名/撤销/猜名）后跟随刷新草稿。
  useEffect(() => {
    setNameDraft(speaker.name ?? "");
    committedRef.current = false;
  }, [speaker.name]);

  const numberLabel = formatMeetingSpeakerName(speakers, speaker.speakerId, "number");
  const effectiveName = formatMeetingSpeakerName(speakers, speaker.speakerId, "name", anonymous);
  const tone = speakerToneOf(speaker.number);
  const manualName = speaker.name?.trim() ?? "";
  const pendingGuess =
    speaker.guess && speaker.guess.rejectedAtMs === undefined && !manualName
      ? speaker.guess
      : null;
  const suggestion =
    speaker.voiceSuggestion && !suggestionDismissed ? speaker.voiceSuggestion : null;
  const otherRoots = useMemo(
    () =>
      speakers
        .filter((entry) => !entry.mergedInto && entry.speakerId !== speaker.speakerId)
        .sort((left, right) => left.number - right.number),
    [speaker.speakerId, speakers],
  );

  const commitName = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    const trimmed = nameDraft.trim();
    // 空串表示清除姓名；未变化不重复调用，并把草稿对齐为已生效的 trim 结果。
    if (trimmed === manualName) {
      setNameDraft(manualName);
      return;
    }
    runQuietly(
      onRename?.(speaker.speakerId, trimmed),
      "[meeting] 说话人改名失败",
      () => {
        // 失败后回滚草稿并允许重新提交。
        committedRef.current = false;
        setNameDraft(manualName);
      },
    );
  };

  const handleNameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    // 输入法组合中的回车用于上屏，不保存；keyCode 229 兜底部分 IME 在 compositionend 后仍派发 229。
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    commitName();
  };

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-2.5">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-ui-xs leading-none font-medium",
            tone.dot,
            tone.onDot,
          )}
        >
          {speakerInitial(effectiveName)}
        </span>
        <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
          {effectiveName}
        </span>
        {effectiveName !== numberLabel ? (
          <span className="shrink-0 text-ui-xs text-foreground-subtlest">{numberLabel}</span>
        ) : null}
      </div>

      <Input
        size="sm"
        aria-label={label("meeting.speaker.rename")}
        placeholder={label("meeting.speaker.namePlaceholder")}
        value={nameDraft}
        disabled={!canEdit || !onRename}
        onChange={(event) => {
          committedRef.current = false;
          setNameDraft(event.target.value);
        }}
        onKeyDown={handleNameKeyDown}
        onBlur={commitName}
      />

      {pendingGuess || speaker.voiceId || suggestion ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {pendingGuess ? (
            <span className="inline-flex items-center gap-1">
              <Badge variant="secondary" title={pendingGuess.evidence}>
                {label("meeting.speaker.guessBadge", { name: pendingGuess.name })}
              </Badge>
              {onRejectGuess ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    runQuietly(onRejectGuess(speaker.speakerId), "[meeting] 否决猜名失败")
                  }
                >
                  {label("meeting.speaker.guessReject")}
                </Button>
              ) : null}
            </span>
          ) : null}
          {speaker.voiceId ? (
            <Badge variant="outline">
              {label("meeting.speaker.libraryLinked", {
                name: manualName || speaker.voiceSuggestion?.name || numberLabel,
              })}
            </Badge>
          ) : null}
          {suggestion ? (
            <span className="inline-flex flex-wrap items-center gap-1">
              <Badge variant="outline">
                {label("meeting.speaker.librarySuggestion", { name: suggestion.name })}
              </Badge>
              {onUseSuggestion ? (
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={() =>
                    runQuietly(onUseSuggestion(speaker.speakerId), "[meeting] 采用声纹建议失败")
                  }
                >
                  {label("meeting.speaker.libraryUse")}
                </Button>
              ) : null}
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => onDismissSuggestion(speaker.speakerId)}
              >
                {label("meeting.speaker.libraryDismiss")}
              </Button>
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-1.5">
        {onMerge && otherRoots.length > 0 && canEdit ? (
          <Select
            value={mergeTarget}
            onValueChange={(value) => {
              setMergeTarget("");
              if (!value) return;
              runQuietly(onMerge(speaker.speakerId, value), "[meeting] 合并说话人失败");
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={label("meeting.speaker.mergeInto")}
              className="max-w-44"
            >
              <SelectValue placeholder={label("meeting.speaker.mergeInto")} />
            </SelectTrigger>
            <SelectContent>
              {otherRoots.map((target) => (
                <SelectItem key={target.speakerId} value={target.speakerId}>
                  {formatMeetingSpeakerName(speakers, target.speakerId, "name", anonymous)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {onRequestRegister && canEdit ? (
          <Button type="button" size="sm" variant="ghost" onClick={onRequestRegister}>
            {label("meeting.speaker.libraryRegister")}
          </Button>
        ) : null}
      </div>
    </li>
  );
}

/** 声纹库条目行：名字/样本数/重命名/删除。 */
export function VoiceLibraryRow({
  profile,
  label,
  onRename,
  onRemove,
}: {
  profile: MeetingVoiceProfile;
  label: (id: string, values?: Record<string, string>) => string;
  onRename?: (id: string, name: string) => MaybePromise;
  onRemove?: (id: string) => MaybePromise;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile.name);

  useEffect(() => {
    setDraft(profile.name);
  }, [profile.name]);

  const commit = () => {
    const trimmed = draft.trim();
    setEditing(false);
    if (!trimmed || trimmed === profile.name) return;
    runQuietly(onRename?.(profile.id, trimmed), "[meeting] 重命名声纹条目失败");
  };

  return (
    <li className="flex items-center gap-1.5 text-ui-sm">
      {editing ? (
        <Input
          size="xs"
          autoFocus
          aria-label={label("meeting.speaker.rename")}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setEditing(false);
              setDraft(profile.name);
              return;
            }
            if (event.key === "Enter") {
              if (event.nativeEvent.isComposing || event.keyCode === 229) return;
              event.preventDefault();
              commit();
            }
          }}
          onBlur={commit}
        />
      ) : (
        <span className="min-w-0 flex-1 truncate text-foreground">
          {profile.name}
          <span className="ms-1.5 text-ui-xs tabular-nums text-foreground-subtlest">
            {profile.samples}
          </span>
        </span>
      )}
      {onRename && !editing ? (
        <Button type="button" size="xs" variant="ghost" onClick={() => setEditing(true)}>
          {label("meeting.speaker.rename")}
        </Button>
      ) : null}
      {onRemove ? (
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={() => runQuietly(onRemove(profile.id), "[meeting] 删除声纹条目失败")}
        >
          {label("meeting.speaker.libraryRemove")}
        </Button>
      ) : null}
    </li>
  );
}
