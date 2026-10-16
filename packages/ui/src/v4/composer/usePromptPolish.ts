// ✨ 智能优化提示词的状态机：流式回显、可取消、可撤销、防脏写。
// 关键设计：不走 input prop（composer 控制簇 useMemo 性能约束），文本用 getText 现读；
// 用户编辑由 notifyDraftEdited（handleEditorChange 经 ref 调用）驱动作废/重置。
// 所有可变引用持 ref 不持 state——它们只影响回调行为，不驱动渲染；渲染只看 status。
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  PromptPolishDisabledReason,
  PromptPolishRoleId,
  PromptPolishRequest,
} from "@quin/shared";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  PromptPolishRequestError,
  streamPromptPolish,
} from "@/v4/composer/promptPolishSse.js";
import { analyzePromptPolishEligibility } from "@/v4/composer/promptPolishEligibility.js";

export type PromptPolishStatus = "idle" | "loading" | "success" | "error";

export interface UsePromptPolishOptions {
  /** 现读输入框当前文本（不持有文本 prop，编辑不触发重渲染）。 */
  getText: () => string;
  /** 润色角色（决定服务端 roleHints 追加哪一套执行要点）。 */
  roleId: PromptPolishRoleId;
  /** @提及候选词表（参与前缀剥离与 structured 判定）。 */
  mentionTokens?: string[];
  /** 写回输入框（整替 + 聚焦）。 */
  applyInput: (text: string) => void;
  /** 线程标识；变化即 abort 并清空状态（不回滚文本、不抢焦点）。 */
  resetKey: string;
  threadId?: string;
  agentId?: string;
  /** toast 桥接（组件层包一层 variant/durationMs 再传入）。 */
  addToast: (message: string) => void;
}

/** 结构化错误 → detail 文案（OA 错误码 + 服务端 error_msg，便于用户报障定位）；非结构化 → undefined。 */
function buildErrorDetail(error: unknown): string | undefined {
  if (!(error instanceof PromptPolishRequestError) || error.detail === undefined) {
    return undefined;
  }
  return error.detail.error_msg.length > 0
    ? `${error.detail.error_code} ${error.detail.error_msg}`
    : undefined;
}

export function usePromptPolish(options: UsePromptPolishOptions): {
  status: PromptPolishStatus;
  disabledReason: PromptPolishDisabledReason | null;
  polish: () => void;
  cancel: () => void;
  undo: () => void;
  reset: () => void;
  notifyDraftEdited: (value: string) => void;
} {
  const { intl } = useQuinIntl();
  const [status, setStatus] = useState<PromptPolishStatus>("idle");

  const controllerRef = useRef<AbortController | null>(null);
  /** 请求代际：每次发起/作废自增，落败的异步回调靠比对代际自我丢弃。 */
  const generationRef = useRef(0);
  /** 本次润色作用域快照（发起时的完整输入框文本）。 */
  const targetInputRef = useRef<string | null>(null);
  /** 发起时的原文备份（失败回滚 / undo 恢复用）。 */
  const backupInputRef = useRef<string | null>(null);
  const resultTextRef = useRef<string | null>(null);
  /** hook 最近一次写回输入框的完整文本（防脏写判定基准，替代 latestInput 状态同步）。 */
  const lastWrittenRef = useRef<string | null>(null);
  /** 前导结构化前缀（技能/快捷动作/@提及），润色只改正文，回显时拼回。 */
  const prefixRef = useRef("");
  /** 是否已完成首次挂载（resetKey effect 首跑只翻标记，避免挂载即作废重置）。 */
  const mountedRef = useRef(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const reset = useCallback(() => {
    controllerRef.current = null;
    targetInputRef.current = null;
    backupInputRef.current = null;
    resultTextRef.current = null;
    lastWrittenRef.current = null;
    prefixRef.current = "";
    setStatus("idle");
  }, []);

  const cancel = useCallback(() => {
    generationRef.current += 1;
    controllerRef.current?.abort();
    // 已流式写入部分结果则回滚原文；尚未写回过则直接清状态即可。
    if (lastWrittenRef.current !== null && backupInputRef.current !== null) {
      optionsRef.current.applyInput(backupInputRef.current);
    }
    reset();
  }, [reset]);

  const polish = useCallback(() => {
    const current = optionsRef.current;
    const eligibility = analyzePromptPolishEligibility(current.getText(), current.mentionTokens ?? []);
    if (eligibility.disabledReason !== null) return;
    generationRef.current += 1;
    const generation = generationRef.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    const target = current.getText();
    targetInputRef.current = target;
    backupInputRef.current = target;
    resultTextRef.current = null;
    lastWrittenRef.current = null;
    prefixRef.current = eligibility.prefix;
    setStatus("loading");

    // 有效性：generation 未变，且输入框内容仍是发起时快照或 hook 自己写回的内容。
    const isValid = () => {
      if (generationRef.current !== generation) return false;
      const latestText = current.getText();
      return latestText === targetInputRef.current || latestText === lastWrittenRef.current;
    };

    const request: PromptPolishRequest = {
      prompt: eligibility.prompt,
      roleId: current.roleId,
      ...(current.threadId !== undefined ? { threadId: current.threadId } : {}),
      ...(current.agentId !== undefined ? { agentId: current.agentId } : {}),
    };
    let streamBuf = "";
    void streamPromptPolish({
      request,
      signal: controller.signal,
      // 端点不指定：由 SSE 客户端按环境（web 同源 / 桌面配对 server）自动解析。
      endpoint: undefined,
      onDelta: (text) => {
        streamBuf += text;
        resultTextRef.current = streamBuf;
        if (!isValid()) return;
        const written = `${prefixRef.current}${streamBuf}`;
        lastWrittenRef.current = written;
        current.applyInput(written);
      },
    })
      .then((result) => {
        if (generationRef.current !== generation) return; // 已被取消/作废：丢弃迟到结果。
        resultTextRef.current = result.polishedPrompt;
        const finalText = `${prefixRef.current}${result.polishedPrompt.trim()}`;
        lastWrittenRef.current = finalText;
        current.applyInput(finalText);
        setStatus("success");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted && error instanceof Error && error.name === "AbortError") {
          return; // 用户主动取消：cancel() 已完成回滚，这里不再动状态。
        }
        if (generationRef.current !== generation) return; // 已作废：迟到失败静默丢弃。
        // 失败：已流式写入部分结果则回滚原文。
        if (lastWrittenRef.current !== null && backupInputRef.current !== null) {
          current.applyInput(backupInputRef.current);
        }
        resultTextRef.current = null;
        lastWrittenRef.current = null;
        setStatus("error");
        const detail = buildErrorDetail(error);
        current.addToast(
          detail !== undefined
            ? intl.formatMessage({ id: "chat.promptPolish.failed.detail" }, { detail })
            : intl.formatMessage({ id: "chat.promptPolish.failed.generic" }),
        );
      });
  }, [intl]);

  const undo = useCallback(() => {
    if (status !== "success" || backupInputRef.current === null) return;
    optionsRef.current.applyInput(backupInputRef.current);
    reset();
  }, [reset, status]);

  /** 用户编辑输入框（handleEditorChange 每次变化调用）：loading 作废、success/error 重置。 */
  const notifyDraftEdited = useCallback(
    (value: string) => {
      if (status === "idle") return;
      if (status === "loading") {
        // 与发起快照或 hook 自己写回的内容一致 → 是 hook 的回显，不是用户编辑。
        if (value === targetInputRef.current || value === lastWrittenRef.current) return;
        generationRef.current += 1;
        controllerRef.current?.abort();
        reset();
        return;
      }
      // success / error：用户已改草稿，撤销/重试语义过期（回显内容本身不算编辑）。
      if (value === lastWrittenRef.current || value === targetInputRef.current) return;
      reset();
    },
    [reset, status],
  );

  // resetKey 变化（切线程）：只 abort + 清状态，不回滚文本、不抢焦点——
  // 输入框内容由宿主的草稿恢复机制接管（线程 A 的备份回写进线程 B 是脏写）。
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    generationRef.current += 1;
    controllerRef.current?.abort();
    reset();
  }, [options.resetKey, reset]);

  // 卸载 → 作废在途回调并 abort，防止卸载后的写回与 setState。
  useEffect(() => {
    return () => {
      generationRef.current += 1;
      controllerRef.current?.abort();
    };
  }, []);

  // 渲染期现算：按钮随父级重渲染时刷新；getText 变化本身不触发渲染（由 notifyDraftEdited → reset/setStatus 驱动）。
  const disabledReason =
    status === "success"
      ? null
      : analyzePromptPolishEligibility(
          optionsRef.current.getText(),
          optionsRef.current.mentionTokens ?? [],
        ).disabledReason;

  return { status, disabledReason, polish, cancel, undo, reset, notifyDraftEdited };
}
