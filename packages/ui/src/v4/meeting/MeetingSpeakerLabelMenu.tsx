import { useEffect, useState, type KeyboardEvent } from "react";
import type { MeetingSpeaker, MeetingSpeakerDisplayMode } from "@quin/shared";
import { formatMeetingSpeakerName } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";

/** 「改派这句」里代表「未识别 / 远端」的哨兵值（Radix Select 的 item value 不能是空串）。 */
const ASSIGN_NONE_VALUE = "__meeting_speaker_assign_none__";

export interface MeetingSpeakerLabelMenuProps {
  /** 当前标签所在的字幕片段 id。 */
  segmentId: string;
  /** 该标签对应的根说话人 id（改名/合并/否决猜名都作用在根上）。 */
  speakerId: string;
  speakers: readonly MeetingSpeaker[];
  label: (id: string, values?: Record<string, string>) => string;
  displayMode?: MeetingSpeakerDisplayMode;
  anonymous?: boolean;
  onRenameSpeaker?: (speakerId: string, name: string) => void;
  onMergeSpeaker?: (fromSpeakerId: string, intoSpeakerId: string) => void;
  onAssignSegment?: (segmentId: string, speakerId: string | null) => void;
  onRejectGuess?: (speakerId: string) => void;
  /** 请求把该行正文切换成行内 textarea（由 MeetingSubtitles 接管编辑态）。 */
  onRequestEdit?: () => void;
  onRemoveSegment?: (segmentId: string) => void;
}

/**
 * 说话人标签菜单（Popover 内容）：改名、合并到、改派这句、AI 猜名证据与「不是 TA」、
 * 逐字稿编辑/删除入口。所有回调可选，未接线时控件仍在但调用为 no-op。
 */
export function MeetingSpeakerLabelMenu({
  segmentId,
  speakerId,
  speakers,
  label,
  displayMode = "name",
  anonymous = false,
  onRenameSpeaker,
  onMergeSpeaker,
  onAssignSegment,
  onRejectGuess,
  onRequestEdit,
  onRemoveSegment,
}: MeetingSpeakerLabelMenuProps) {
  const current = speakers.find((speaker) => speaker.speakerId === speakerId);
  const currentName = current?.name?.trim() ?? "";
  const [nameDraft, setNameDraft] = useState(currentName);
  /** 合并是「动作」型选择：选完回到占位提示（空串 = 未选）。 */
  const [mergeTarget, setMergeTarget] = useState("");
  const [assignValue, setAssignValue] = useState(speakerId);

  // 切换说话人或姓名被外部更新时，菜单内草稿与选项跟随。
  useEffect(() => {
    setNameDraft(currentName);
    setAssignValue(speakerId);
    setMergeTarget("");
  }, [currentName, speakerId]);

  const roots = speakers.filter((speaker) => !speaker.mergedInto);
  const otherRoots = roots.filter((speaker) => speaker.speakerId !== speakerId);
  const guess = current?.guess;
  const pendingGuess = guess !== undefined && guess.rejectedAtMs === undefined ? guess : null;

  const handleRenameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    // 输入法组合中的回车用于上屏，不提交改名；keyCode 229 兜底部分 IME 在 compositionend 后仍派发 229。
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    // 空串表示清除姓名（由调用方归一）。
    onRenameSpeaker?.(speakerId, nameDraft.trim());
  };

  const handleMergeChange = (value: string) => {
    setMergeTarget("");
    if (!value) return;
    onMergeSpeaker?.(speakerId, value);
  };

  const handleAssignChange = (value: string) => {
    setAssignValue(value);
    onAssignSegment?.(segmentId, value === ASSIGN_NONE_VALUE ? null : value);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <Input
        size="sm"
        aria-label={label("meeting.speaker.rename")}
        placeholder={label("meeting.speaker.namePlaceholder")}
        value={nameDraft}
        onChange={(event) => setNameDraft(event.target.value)}
        onKeyDown={handleRenameKeyDown}
      />

      {otherRoots.length > 0 ? (
        <Select value={mergeTarget} onValueChange={handleMergeChange}>
          <SelectTrigger
            size="sm"
            className="w-full"
            aria-label={label("meeting.speaker.mergeInto")}
          >
            <SelectValue placeholder={label("meeting.speaker.mergeInto")} />
          </SelectTrigger>
          <SelectContent>
            {otherRoots.map((speaker) => (
              <SelectItem key={speaker.speakerId} value={speaker.speakerId}>
                {formatMeetingSpeakerName(speakers, speaker.speakerId, displayMode, anonymous)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      <Select value={assignValue} onValueChange={handleAssignChange}>
        <SelectTrigger
          size="sm"
          className="w-full"
          aria-label={label("meeting.speaker.assignSegment")}
        >
          <SelectValue placeholder={label("meeting.speaker.assignSegment")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ASSIGN_NONE_VALUE}>{label("meeting.speaker.assignNone")}</SelectItem>
          {roots.map((speaker) => (
            <SelectItem key={speaker.speakerId} value={speaker.speakerId}>
              {formatMeetingSpeakerName(speakers, speaker.speakerId, displayMode, anonymous)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {pendingGuess ? (
        <div className="flex flex-col gap-1 rounded-md border border-border bg-surface p-2">
          <span className="text-ui-xs font-medium text-foreground-subtle">
            {label("meeting.speaker.guessBadge", { name: pendingGuess.name })}
          </span>
          <p className="m-0 line-clamp-3 break-words text-ui-sm leading-5 text-foreground-subtlest">
            {pendingGuess.evidence}
          </p>
          <div className="flex">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => onRejectGuess?.(speakerId)}
            >
              {label("meeting.speaker.guessReject")}
            </Button>
          </div>
        </div>
      ) : null}

      {onRequestEdit || onRemoveSegment ? (
        <div className="flex flex-wrap items-center gap-1">
          {onRequestEdit ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onRequestEdit()}>
              {label("meeting.segment.edit")}
            </Button>
          ) : null}
          {onRemoveSegment ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => onRemoveSegment(segmentId)}
            >
              {label("meeting.segment.remove")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
