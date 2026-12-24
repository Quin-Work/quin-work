import { useCallback, useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import {
  buildMeetingTranscript,
  type MeetingSegment,
  type MeetingSpeaker,
  type MeetingSummary,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { useModelSelectionServiceView } from "@/hooks/useModelSelectionView.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * 会议详情「AI 追问」（对齐 huiyi）：基于本场会议的转写（末尾 12k 字）与已有纪要回答用户问题。
 *
 * 沿用 `workspace/generateText`（当前主模型），不新增任何云端服务；追问历史只保留在本次
 * 详情会话内（会议库 schema 没有该字段），切换会议即清空。
 */
const TRANSCRIPT_LIMIT = 12_000;

export function MeetingAskPanel({
  meetingId,
  segments,
  summary,
  speakers,
  anonymous = false,
  workspacePath,
  workspaceIdentity,
  onError,
}: {
  meetingId: string;
  segments: readonly MeetingSegment[];
  summary?: MeetingSummary;
  /** 说话人注册表：用于转写里的说话人标签。 */
  speakers?: readonly MeetingSpeaker[];
  /** 本场匿名：转写标签只显示「发言人 N」。 */
  anonymous?: boolean;
  workspacePath?: string;
  workspaceIdentity?: string;
  onError: (message: string | null) => void;
}) {
  const { intl } = useQuinIntl();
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

  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<Array<{ question: string; answer: string }>>([]);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setQuestion("");
    setHistory([]);
  }, [meetingId]);

  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );

  const ask = useCallback(async () => {
    const trimmed = question.trim();
    if (trimmed.length === 0 || asking) return;
    if (!selection || !workspacePath || !quinAgentService) {
      onError(label("meeting.summary.noModel"));
      return;
    }
    setAsking(true);
    onError(null);
    try {
      const transcript = buildMeetingTranscript(segments, {
        ...(speakers ? { speakers } : {}),
        ...(anonymous ? { anonymous: true } : {}),
      }).slice(-TRANSCRIPT_LIMIT);
      const prompt = [
        "你是会议助手。请根据下面的会议转写回答用户的问题。",
        "只使用转写中出现的信息；若无法从转写得出答案，请直接说明会议内容中没有提到。",
        ...(summary ? ["", "【已有纪要】", summary.content] : []),
        "",
        "【会议转写】",
        transcript,
        "",
        "【用户问题】",
        trimmed,
      ].join("\n");
      const result = await quinAgentService.generateWorkspaceText({
        workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
        selection,
        prompt,
        querySource: "meeting_followup",
        maxOutputTokens: 2_048,
      });
      setHistory((previous) => [...previous, { answer: result.text.trim(), question: trimmed }]);
      setQuestion("");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      const notFoundHint = /not\s*found/iu.test(message)
        ? `\n${label("meeting.summary.notFoundHint")}`
        : "";
      onError(`${label("meeting.ask.failed", { error: message })}${notFoundHint}`);
    } finally {
      setAsking(false);
    }
  }, [
    anonymous,
    asking,
    label,
    onError,
    question,
    quinAgentService,
    segments,
    selection,
    speakers,
    summary,
    workspaceIdentity,
    workspacePath,
  ]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input
          aria-label={label("meeting.ask.placeholder")}
          placeholder={label("meeting.ask.placeholder")}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void ask();
            }
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="shrink-0"
          disabled={asking || question.trim().length === 0}
          onClick={() => void ask()}
        >
          {asking ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-3.5" aria-hidden="true" />
          )}
          {label("meeting.ask.send")}
        </Button>
      </div>
      {history.length === 0 ? (
        <p className="m-0 text-ui-sm text-foreground-subtle">{label("meeting.ask.empty")}</p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {history.map((item, index) => (
            <li key={`${meetingId}-ask-${index}`} className="flex flex-col gap-1">
              <p className="m-0 text-ui-base font-medium text-foreground">{item.question}</p>
              <p className="m-0 whitespace-pre-wrap text-ui-base/relaxed text-foreground-subtle">
                {item.answer}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
