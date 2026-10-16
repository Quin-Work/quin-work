// ✨ 智能优化提示词按钮（v4 composer 工具行，语音输入左侧）。
// 三态：idle(sparkle) / loading(Spinner + 取消浮层) / success(回转撤销)。
// forceShow：按钮 disabled 时 hover 仍强制显示 tooltip（用户必须能看到禁用原因）。
// 端点通路：组件不接桌面配对——hook 的 streamPromptPolish endpoint 留空，由 SSE 客户端
// 按环境自动解析（web 同源直连）；桌面 file:// 是计划已批准的显式降级（计划已知限制 1）。
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useState,
  type ReactNode,
} from "react";
import { RotateCcwIcon, SparklesIcon } from "lucide-react";
import type {
  PromptPolishDisabledReason,
  PromptPolishRoleId,
} from "@quin/shared";
import {
  TID_V4_PROMPT_POLISH_BUTTON,
  TID_V4_PROMPT_POLISH_CANCEL_BUTTON,
  TID_V4_PROMPT_POLISH_ICON,
  TID_V4_PROMPT_POLISH_RESET_ICON,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { usePromptPolish } from "@/v4/composer/usePromptPolish.js";

export interface PromptPolishControlProps {
  /** 现读输入框当前文本（不持有文本 prop，编辑不触发重渲染）。 */
  getText: () => string;
  /** 润色角色（决定服务端 roleHints 追加哪一套执行要点）。 */
  roleId: PromptPolishRoleId;
  /** 写回输入框（整替 + 聚焦）。 */
  applyInput: (text: string) => void;
  /** 线程标识；变化即取消并清空。 */
  resetKey: string;
  threadId?: string;
  agentId?: string;
  /** 外部强制禁用（如发送中等）；hover 仍显示原因（forceShow）。 */
  disabled?: boolean;
}

/** composer 经 ref 调用：输入框每次编辑都要通知（驱动作废/重置）。 */
export interface PromptPolishControlHandle {
  notifyDraftEdited: (value: string) => void;
}

const DISABLED_I18N: Record<PromptPolishDisabledReason, string> = {
  empty: "chat.promptPolish.disabled.empty",
  template: "chat.promptPolish.disabled.template",
  structured: "chat.promptPolish.disabled.structured",
};

export const PromptPolishControl = forwardRef<
  PromptPolishControlHandle,
  PromptPolishControlProps
>(function PromptPolishControl(props, ref) {
  const {
    getText,
    roleId,
    applyInput,
    resetKey,
    threadId,
    agentId,
    disabled = false,
  } = props;
  const { intl } = useQuinIntl();
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const { status, disabledReason, polish, cancel, undo, notifyDraftEdited } =
    usePromptPolish({
      getText,
      roleId,
      applyInput,
      resetKey,
      threadId,
      agentId,
      // toast 桥接：警告样式、5 秒自动消失（错误详情文案较长，给足阅读时间）。
      addToast: useCallback((message: string) => {
        toast(message, { variant: "warning", durationMs: 5000 });
      }, []),
    });

  useImperativeHandle(ref, () => ({ notifyDraftEdited }), [notifyDraftEdited]);

  const t = (id: string) => intl.formatMessage({ id });
  const tooltipLabel =
    status === "loading"
      ? t("chat.promptPolish.loading")
      : status === "success"
        ? t("chat.promptPolish.undo")
        : disabledReason === null
          ? t("chat.promptPolish.title")
          : t(DISABLED_I18N[disabledReason]);
  const isDisabled =
    disabled ||
    (status !== "loading" && status !== "success" && disabledReason !== null);

  // loading 浮层内容：文案 + 右侧「取消」文字按钮。取消用 onPointerDown（而非 onClick）
  // 触发：Radix Tooltip 的关闭时序可能吞掉点击序列的后半段（pointerup/click），
  // pointerdown 在浮层关闭前必然派发，可靠性最高；stopPropagation 防止取消操作冒泡
  // 触发 trigger 侧行为。极端环境下浮层内按钮不可点时，loading 态点击按钮本体同样走
  // cancel（下方 onClick 的三态分支），取消语义不受浮层时序影响。
  // 蓝色文字沿用项目既有惯例（text-blue-600 dark:text-blue-400，同 commit.tsx）；
  // 计划给定的 var(--text-accent) 变量在本包 CSS token 中不存在，故按现实替换。
  const title: ReactNode =
    status === "loading" ? (
      <span className="inline-flex items-center gap-2">
        <span>{tooltipLabel}</span>
        <button
          type="button"
          data-testid={TID_V4_PROMPT_POLISH_CANCEL_BUTTON}
          className="shrink-0 text-blue-600 underline-offset-2 transition-opacity hover:opacity-80 dark:text-blue-400"
          onPointerDown={(event) => {
            event.stopPropagation();
            cancel();
          }}
        >
          {t("common.cancel")}
        </button>
      </span>
    ) : (
      tooltipLabel
    );

  return (
    // hover 事件挂在外层包装而非 Button 本身：disabled 按钮不派发鼠标事件（浏览器与
    // React 委托层一致拦截），而 forceShow 恰恰要在禁用态感知 hover 展示原因。
    <span
      className="inline-flex shrink-0"
      onMouseEnter={() => setTooltipOpen(true)}
      onMouseLeave={() => setTooltipOpen(false)}
    >
      <ControlHintTooltip
        title={title}
        // forceShow：hover 强制打开（disabled 态可看原因）；loading 态天然常开。
        open={tooltipOpen || status === "loading"}
        onOpenChange={setTooltipOpen}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          disabled={isDisabled}
          data-testid={TID_V4_PROMPT_POLISH_BUTTON}
          aria-label={tooltipLabel}
          onClick={(event) => {
            event.preventDefault();
            // 防御式守卫：真实浏览器中 disabled 按钮不派发 click；jsdom 的 dispatchEvent
            // 不过滤 disabled，显式拦截保证两侧行为一致。
            if (isDisabled) return;
            if (status === "loading") {
              cancel();
              return;
            }
            if (status === "success") {
              undo();
              return;
            }
            polish();
          }}
        >
          {status === "loading" ? (
            <Spinner className="size-4" />
          ) : status === "success" ? (
            <RotateCcwIcon
              className="size-4"
              data-testid={TID_V4_PROMPT_POLISH_RESET_ICON}
            />
          ) : (
            <SparklesIcon
              className="size-4"
              data-testid={TID_V4_PROMPT_POLISH_ICON}
            />
          )}
          <span className="sr-only">{tooltipLabel}</span>
        </Button>
      </ControlHintTooltip>
    </span>
  );
});
