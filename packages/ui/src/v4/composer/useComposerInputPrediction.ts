import { useCallback, useEffect, useRef, useState } from "react";
import type {
  V4ConversationInputPredictionParams,
  V4ConversationInputPredictionResult,
} from "@quin/shared/quin-protocol-v4";
import {
  buildComposerInputPredictionParams,
  COMPOSER_INPUT_PREDICTION_DEBOUNCE_MS,
  COMPOSER_INPUT_PREDICTION_TIMEOUT_MS,
  COMPOSER_INPUT_PREDICTION_UNAVAILABLE_COOLDOWN_MS,
  resolveComposerGhostText,
  resolveComposerInputPredictionDraft,
  resolveComposerInputPredictionRequestKey,
  shouldAdoptInputPredictionResult,
} from "@/v4/composer/composerInputPrediction.js";

/** 预测请求的实际发送方；承载方按 hello 能力位门禁（见 ConversationTransport.inputPrediction）。 */
export type ComposerInputPredictionFetcher = (
  params: V4ConversationInputPredictionParams,
) => Promise<V4ConversationInputPredictionResult>;

export interface UseComposerInputPredictionOptions {
  /** 只在手机远控输入框启用；桌面端不发起。 */
  enabled: boolean;
  /** 会话 id；草稿态（null）没有预测意义。 */
  sessionId: string | null;
  /** 当前会话快照 revision；回包按它丢弃过期结果。 */
  revision: number | null;
  /** 输入框当前正文。 */
  draft: string;
  /** 会话空闲（没有运行中的轮次）。 */
  sessionIdle: boolean;
  /** 编辑器是否聚焦。 */
  editorFocused: boolean;
  fetcher: ComposerInputPredictionFetcher | null;
}

export interface ComposerInputPredictionState {
  /** 接在草稿后面的续写文本；null = 没有 hint。 */
  ghostText: string | null;
  /** 采纳当前 hint：返回拼接后的完整文本，由调用方写回编辑器。 */
  adoptGhostText(): string | null;
  /** 丢弃当前 hint，并把这份草稿记为已预测，避免立刻重新拉起同一条建议。 */
  dismissGhostText(): void;
}

/** 已请求草稿的记账上限：防止长时间会话把它撑大。 */
const REQUESTED_KEY_LIMIT = 64;

function rememberRequestedKey(keys: Set<string>, key: string): void {
  if (keys.size >= REQUESTED_KEY_LIMIT) keys.clear();
  keys.add(key);
}

/**
 * 手机远控输入框的 ghost hint 请求编排。
 *
 * 时机（照上游手机端建议，不自创节流策略）：
 * - 草稿非空：草稿停止变化 `debounce` 后预测续写；
 * - 草稿为空：只在会话空闲且编辑器失焦时预测「下一条完整输入」。
 *
 * 取消：任何依赖变化都立刻作废在途请求（晚到回包按 requestId 丢弃），新请求发出时
 * 服务端按同会话替代把旧请求回 `cancelled`。异常一律视为「无 hint」，不提示也不重试。
 */
export function useComposerInputPrediction(
  options: UseComposerInputPredictionOptions,
): ComposerInputPredictionState {
  const { enabled, sessionId, revision, draft, sessionIdle, editorFocused, fetcher } = options;
  const [ghostText, setGhostText] = useState<string | null>(null);
  const sequenceRef = useRef(0);
  const latestRequestRef = useRef<{ requestId: string; sessionId: string; revision: number } | null>(
    null,
  );
  const inFlightRef = useRef<AbortController | null>(null);
  const cooldownRef = useRef<{ sessionId: string; until: number } | null>(null);
  const requestedKeysRef = useRef(new Set<string>());
  const targetRef = useRef<{ sessionId: string | null; revision: number | null; draft: string }>({
    sessionId: null,
    revision: null,
    draft: "",
  });
  targetRef.current = { sessionId, revision, draft };

  useEffect(() => {
    // 触发源只认草稿与时机（会话/空闲/焦点），**不把 revision 放进依赖**：
    // 助理输出时 revision 每帧都在动，若以它为触发源，每次都会重发一次预测请求。
    // revision 只承担「回包校验」职责——回包时若它已前进，就丢弃。
    inFlightRef.current?.abort();
    inFlightRef.current = null;
    latestRequestRef.current = null;
    setGhostText(null);
    const triggeredRevision = targetRef.current.revision;
    if (!enabled || !fetcher || !sessionId || triggeredRevision === null) {
      return;
    }
    const revision = triggeredRevision;

    const draftForRequest = resolveComposerInputPredictionDraft(draft);
    // 空草稿预测的是「下一条输入」，用户一聚焦就是在输入，不该被建议抢占。
    if (draftForRequest === undefined && (!sessionIdle || editorFocused)) {
      return;
    }

    const cooldown = cooldownRef.current;
    if (cooldown?.sessionId === sessionId && cooldown.until > Date.now()) {
      return;
    }

    const requestKey = resolveComposerInputPredictionRequestKey(
      sessionId,
      revision,
      draftForRequest,
    );
    if (requestedKeysRef.current.has(requestKey)) {
      return;
    }

    const controller = new AbortController();
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const debounceHandle = setTimeout(() => {
      const requestId = `prediction-${(sequenceRef.current += 1)}`;
      latestRequestRef.current = { requestId, sessionId, revision };
      inFlightRef.current = controller;
      rememberRequestedKey(requestedKeysRef.current, requestKey);
      timeoutHandle = setTimeout(() => controller.abort(), COMPOSER_INPUT_PREDICTION_TIMEOUT_MS);
      void fetcher(buildComposerInputPredictionParams({ sessionId, revision, requestId }, draftForRequest))
        .then((result) => {
          // 被替代/超时/卸载：直接丢弃，不写任何状态。
          if (controller.signal.aborted) return;
          const latest = latestRequestRef.current;
          if (!latest || latest.requestId !== requestId) return;
          // 会话或快照 revision 在等待期间前进过：这份预测已经跑在旧上下文上。
          const current = targetRef.current;
          if (current.sessionId !== sessionId || current.revision !== revision) return;
          if (
            !shouldAdoptInputPredictionResult(result, {
              requestId,
              sessionId,
              revision,
              currentRevision: current.revision ?? revision,
            })
          ) {
            if (result.decision === "unavailable") {
              cooldownRef.current = {
                sessionId,
                until: Date.now() + COMPOSER_INPUT_PREDICTION_UNAVAILABLE_COOLDOWN_MS,
              };
            }
            return;
          }
          const text = resolveComposerGhostText(result);
          if (text !== null) setGhostText(text);
        })
        .catch(() => {
          // 规格：任何异常（通道断开、超时、旧 CLI）都视为「无 hint」，不提示、不重试。
        })
        .finally(() => {
          if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
          if (inFlightRef.current === controller) inFlightRef.current = null;
        });
    }, COMPOSER_INPUT_PREDICTION_DEBOUNCE_MS);

    return () => {
      clearTimeout(debounceHandle);
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
      controller.abort();
    };
    // 刻意不含 revision（见上方注释）与 sessionId 之外的引用：sessionId 切换必须重算触发条件。
  }, [draft, editorFocused, enabled, fetcher, sessionId, sessionIdle]);

  const adoptGhostText = useCallback((): string | null => {
    if (ghostText === null) return null;
    const target = targetRef.current;
    const adopted = target.draft + ghostText;
    // 采纳后草稿会变成 adopted：把它的 key 记成已请求，避免「刚采纳又立刻建议下一段」。
    if (target.sessionId !== null && target.revision !== null) {
      rememberRequestedKey(
        requestedKeysRef.current,
        resolveComposerInputPredictionRequestKey(
          target.sessionId,
          target.revision,
          resolveComposerInputPredictionDraft(adopted),
        ),
      );
    }
    setGhostText(null);
    return adopted;
  }, [ghostText]);

  const dismissGhostText = useCallback(() => {
    const target = targetRef.current;
    if (target.sessionId !== null && target.revision !== null) {
      rememberRequestedKey(
        requestedKeysRef.current,
        resolveComposerInputPredictionRequestKey(
          target.sessionId,
          target.revision,
          resolveComposerInputPredictionDraft(target.draft),
        ),
      );
    }
    setGhostText(null);
  }, []);

  return { ghostText, adoptGhostText, dismissGhostText };
}
