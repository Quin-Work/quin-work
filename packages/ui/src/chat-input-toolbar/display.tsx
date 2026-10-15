/* eslint-disable max-lines -- 工具展示 */
import {
  useCallback,
  useMemo,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import {
  TID_CHAT_MODE_SELECT_ITEM,
  TID_CHAT_MODE_SELECT_TRIGGER,
  TID_CHAT_THOUGHT_LEVEL_SELECT_ITEM,
  TID_CHAT_THOUGHT_LEVEL_SELECT_TRIGGER,
  testId,
  type QuinApiRetryStatus,
  type QuinConfigOption,
  type QuinConfigSelectValue,
  type QuinProvider,
} from "@quin/shared";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import {
  isCoarseTouchDevice,
  shouldRestoreChatInputFocusAfterPickerClose,
} from "@/lib/pickerFocus.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import {
  ChevronDownIcon,
  HandIcon,
  NotepadText,
  ShieldAlertIcon,
  ShieldCheckIcon,
  type LucideIcon,
} from "lucide-react";
import {
  QUIN_MODE_OPTION_DESCRIPTION_IDS,
  QUIN_MODE_OPTION_LABEL_IDS,
} from "./display-help.js";
import { RollingToolbarLabel } from "@/chat-input-toolbar/RollingToolbarLabel.js";

export {
  ChatContextUsage,
  getContextCompressionCommand,
  getRenderableTaskUsage,
} from "@/chat-input-toolbar/contextUsage.js";

type ConfigSelectTriggerSize = ComponentProps<typeof SelectTrigger>["size"];
type ConfigSelectTriggerVariant = ComponentProps<
  typeof SelectTrigger
>["variant"];

/** Radix Select 在受控值与子项注册竞争时可能发出空值等未渲染值；直接上抛会把
 * 系统事件误当成用户选择（如 Automations 编辑页仅打开详情就被标记未保存修改）。
 * 用户只能点到已渲染的 option，值域外的选择回调一律丢弃。 */
export function isConfigSelectValueInOptions(
  option: QuinConfigOption,
  value: string,
): boolean {
  return option.options?.some((entry) => String(entry.value) === value) ?? false;
}

const HIGH_PERMISSION_MODE_VALUES = new Set([
  "bypassPermissions",
  "full-access",
  // Bugfix: Agent 0.0.44 将旧 full-access mode id 改为 agent-full-access。
  // 高权限视觉提示必须跟随协议 id，否则用户选中全权限后工具栏不再显示 warning 状态。
  "agent-full-access",
  "yolo",
]);

function getConfigSelectTriggerTestId(
  option: QuinConfigOption,
): string | undefined {
  if (option.category === "thought_level") {
    return TID_CHAT_THOUGHT_LEVEL_SELECT_TRIGGER;
  }
  // 模式选择器 e2e 锚点（v4 switchCollaborationMode 链路断言用）。
  if (option.category === "mode") {
    return TID_CHAT_MODE_SELECT_TRIGGER;
  }

  return undefined;
}

function getConfigSelectItemTestId(
  option: QuinConfigOption,
  entry: QuinConfigSelectValue,
): string | undefined {
  if (option.category === "thought_level") {
    return testId(TID_CHAT_THOUGHT_LEVEL_SELECT_ITEM, entry.value);
  }
  if (option.category === "mode") {
    return testId(TID_CHAT_MODE_SELECT_ITEM, entry.value);
  }

  return undefined;
}

export function buildModelSearchText({
  itemName,
}: {
  itemName: string;
}): string {
  // Bugfix: 需求要求模型搜索仅匹配“展示名”，不能再命中分组名/模型值。
  // 这里统一只返回展示名，保证搜索范围收敛且稳定。
  return itemName.trim();
}

export function matchesModelDisplayNameSearch(
  modelDisplayName: string,
  searchText: string,
): boolean {
  const normalizedSearchText = searchText.trim().toLocaleLowerCase();
  if (normalizedSearchText.length === 0) {
    return true;
  }

  // Bugfix: 统一用大小写不敏感匹配，避免用户输入大小写与展示名不一致时搜不到。
  return modelDisplayName
    .trim()
    .toLocaleLowerCase()
    .includes(normalizedSearchText);
}

export function ChatApiRetryStatus({
  apiRetry,
  intl,
  locale,
}: {
  apiRetry: QuinApiRetryStatus | null;
  intl: ReturnType<typeof useQuinIntl>["intl"];
  locale: string;
}) {
  const retryLabel = useMemo(() => {
    if (!apiRetry) {
      return null;
    }

    // 当前 Quin Agent 只会推送某一刻的 retryDelayMs 快照，不会每秒递减。
    // 继续把这个值渲染成“X 秒后继续”会给用户造成倒计时在卡住的错觉。
    // 这里先收敛成稳定的重试状态文案，只展示第几次重试。
    const formatter = new Intl.NumberFormat(locale);
    return intl.formatMessage(
      { id: "chat.apiRetryStatus" },
      {
        attempt: formatter.format(apiRetry.attempt),
        maxRetries: formatter.format(apiRetry.maxRetries),
      },
    );
  }, [apiRetry, intl, locale]);

  if (!apiRetry || !retryLabel) {
    return null;
  }

  const retryTitle =
    apiRetry.errorStatus == null
      ? retryLabel
      : `${retryLabel} · HTTP ${apiRetry.errorStatus}`;

  return (
    <span
      className="inline-flex h-7 items-center whitespace-nowrap px-1 text-ui-base"
      title={retryTitle}
    >
      {/* 样式修复原因：Retry 需要保留 ToolCall/Thinking 的字号、扫光节奏和低透明度移动低谷，
      但作为次级运行状态不应使用同等的纯黑/纯白峰值；这里只将峰值降到 secondary 文本色。 */}
      <span className="animated-gradient-text animated-gradient-text-subtle font-medium">
        {retryLabel}
      </span>
    </span>
  );
}

export function getModeOptionDisplayLabel(
  intl: ReturnType<typeof useQuinIntl>["intl"],
  provider: QuinProvider | undefined,
  entry: Pick<QuinConfigSelectValue, "name" | "value">,
): string {
  const labelMessageId = getModeOptionLabelMessageId(provider, entry);
  if (!labelMessageId) {
    return entry.name;
  }

  return intl.formatMessage({ id: labelMessageId });
}

export function getModeOptionLabelMessageId(
  provider: QuinProvider | undefined,
  entry: Pick<QuinConfigSelectValue, "value">,
): string | null {
  if (!provider) {
    return null;
  }

  return QUIN_MODE_OPTION_LABEL_IDS[provider]?.[entry.value] ?? null;
}

export function getModeOptionDescriptionMessageId(
  provider: QuinProvider | undefined,
  entry: Pick<QuinConfigSelectValue, "value">,
): string | null {
  if (!provider) {
    return null;
  }

  return QUIN_MODE_OPTION_DESCRIPTION_IDS[provider]?.[entry.value] ?? null;
}

export function getConfigOptionEntryLabel(
  intl: ReturnType<typeof useQuinIntl>["intl"],
  provider: QuinProvider | undefined,
  option: QuinConfigOption,
  entry: QuinConfigSelectValue,
): string {
  if (option.category === "mode") {
    return getModeOptionDisplayLabel(intl, provider, entry);
  }

  return entry.name;
}

export function getConfigOptionEntryDescription(
  intl: ReturnType<typeof useQuinIntl>["intl"],
  provider: QuinProvider | undefined,
  option: QuinConfigOption,
  entry: QuinConfigSelectValue,
): string | undefined {
  if (option.category !== "mode") {
    return entry.description;
  }

  const descriptionMessageId = getModeOptionDescriptionMessageId(
    provider,
    entry,
  );
  if (descriptionMessageId) {
    return intl.formatMessage({ id: descriptionMessageId });
  }

  return entry.description;
}

export function isHighPermissionModeValue(value: unknown): boolean {
  return typeof value === "string" && HIGH_PERMISSION_MODE_VALUES.has(value);
}

/**
 * 权限模式的文字/图标颜色（四档一眼可辨，颜色与风险同向）：
 * - `plan` 计划模式 → 品牌蓝（先规划，不动手）；
 * - `build` 变更前确认 → 绿色（安全默认档）；
 * - `edit` / `auto*` 自动编辑 → 黄色（省事，但有代价）；
 * - `yolo` 完全访问 → 红色（最高风险）。
 *
 * 触发器要显式写出 hover / aria-expanded 变体：工具栏 hover 会把文字压回默认色，
 * 不写变体时高权限态只在静止时可见（这正是之前 yolo 单独处理的原因，现在四档统一）。
 */
const MODE_TRIGGER_COLOR_CLASSNAMES: Readonly<Record<string, string>> = {
  build: "text-success hover:text-success aria-expanded:text-success",
  edit: "text-warning hover:text-warning aria-expanded:text-warning",
  // 计划模式不用 `text-brand`：品牌色会被主题皮肤（`.theme-*`）覆盖成白/黑，
  // 在"四种模式必须一眼可辨"的诉求下用稳定的天蓝（与设置页徽章同一套明暗配对）。
  plan: "text-sky-500 hover:text-sky-500 aria-expanded:text-sky-500 dark:text-sky-400 dark:hover:text-sky-400 dark:aria-expanded:text-sky-400",
  yolo: "text-destructive hover:text-destructive aria-expanded:text-destructive",
};

const MODE_ITEM_COLOR_CLASSNAMES: Readonly<Record<string, string>> = {
  build: "text-success",
  edit: "text-warning",
  plan: "text-sky-500 dark:text-sky-400",
  yolo: "text-destructive",
};

function resolveModeColorKey(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.toLocaleLowerCase();
  if (normalized === "plan") return "plan";
  if (normalized === "build") return "build";
  // 这一组的成员必须与 resolveModeOptionIcon 里「盾牌图标」那一组保持一致：
  // 曾经只列到 `edit`，而模式值后来改名为 `guarded`，于是自主模式拿得到盾牌图标、
  // 却查不到颜色，掉回默认前景色（看起来像"白盾"）。两处集合再分叉就会重现。
  if (/^(auto|acceptedits|agent|autoedit|dontask|edit|guarded)$/u.test(normalized)) return "edit";
  if (isHighPermissionModeValue(value)) return "yolo";
  return null;
}

/** 下拉项里模式标题的颜色（认不出的模式不加色，沿用默认前景色）。 */
export function resolveModeItemColorClassName(value: unknown): string | undefined {
  const key = resolveModeColorKey(value);
  return key === null ? undefined : MODE_ITEM_COLOR_CLASSNAMES[key];
}

/** 触发器上模式文字的颜色（含 hover / 展开态，避免指针经过时掉回默认色）。 */
export function resolveModeTriggerColorClassName(value: unknown): string | undefined {
  const key = resolveModeColorKey(value);
  return key === null ? undefined : MODE_TRIGGER_COLOR_CLASSNAMES[key];
}

export function resolveModeOptionIcon(value: unknown): LucideIcon {
  if (isHighPermissionModeValue(value)) {
    return ShieldAlertIcon;
  }

  // Bugfix: build 会被本地化成“默认模式”，和 default 一样应使用常规确认图标。
  if (typeof value === "string" && /^(default|build)$/i.test(value))
    return HandIcon;
  if (typeof value === "string" && value.toLocaleLowerCase() === "plan")
    return NotepadText;

  if (
    typeof value === "string" &&
    /^(auto|acceptEdits|agent|autoEdit|dontAsk|edit|guarded)$/i.test(value)
  ) {
    return ShieldCheckIcon;
  }

  return HandIcon;
}

export function ConfigSelect({
  option,
  onValueChange,
  open,
  onOpenChange,
  disabled,
  tooltipTitle,
  shortcutLabel,
  triggerRef,
  triggerClassName,
  indicatorClassName,
  triggerVariant = "ghost",
  triggerSize = "lg",
  leadingIcon: LeadingIcon,
  labelVisibilityClassName = "hidden @xl/composer:inline-flex",
  provider,
  restoreFocusSelector = '[data-testid="chat-input"]',
}: {
  option: QuinConfigOption;
  onValueChange: (value: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  tooltipTitle: string;
  shortcutLabel?: string;
  triggerRef?: RefObject<HTMLSpanElement | null>;
  triggerClassName?: string;
  indicatorClassName?: string;
  triggerVariant?: ConfigSelectTriggerVariant;
  triggerSize?: ConfigSelectTriggerSize;
  leadingIcon?: LucideIcon;
  labelVisibilityClassName?: string;
  provider?: QuinProvider;
  restoreFocusSelector?: string | null;
}) {
  const { intl } = useQuinIntl();

  // 注意：handleContentKeyDown 必须在 early return 之前调用。
  // 之前 `if (option.type !== "select" ...) return null` 写在 useCallback 之前，
  // 当 option 在 select/非 select 之间切换（或 options 数组从空变非空）时，
  // 本组件这次渲染执行的 hook 数量和上次不一致，React 会抛
  // "Rendered fewer hooks than expected" 导致工具栏区域崩溃。
  // 修复方式：early return 下移到所有 hook 之后，保证 hook 调用顺序稳定。
  const handleContentKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "Tab") {
        return;
      }

      const highlightedItem =
        event.currentTarget.querySelector<HTMLElement>(
          '[data-slot="select-item"][data-highlighted]',
        ) ??
        event.currentTarget.querySelector<HTMLElement>(
          '[data-slot="select-item"][data-state="checked"]',
        ) ??
        event.currentTarget.querySelector<HTMLElement>(
          '[data-slot="select-item"]',
        );

    if (!highlightedItem) {
      return;
    }

      event.preventDefault();
      highlightedItem.click();
    },
    [],
  );

  // early return 必须在所有 hook 之后（见上方注释说明的崩溃原因）
  if (option.type !== "select" || !option.options?.length) {
    return null;
  }

  const shouldUseToolbarFloatingSelect =
    option.category === "mode" || option.category === "thought_level";
  const ResolvedLeadingIcon =
    option.category === "mode" ? resolveModeOptionIcon(option.currentValue) : LeadingIcon;
  // 四档权限模式各有自己的文字色（plan 蓝 / 变更前确认 绿 / 自动编辑 黄 / 完全访问 红）：
  // 图标沿用 `text-current` 跟随触发器颜色，保证图标与文字同色、hover/展开不闪回默认色。
  const modeTriggerColorClassName =
    option.category === "mode"
      ? resolveModeTriggerColorClassName(option.currentValue)
      : undefined;
  const resolvedTriggerClassName = cn(triggerClassName, modeTriggerColorClassName);
  const resolvedLeadingIconClassName = "pointer-events-none size-4 text-current";

  const selectContentProps = shouldUseToolbarFloatingSelect
    ? {
        // 聊天工具栏底部的 mode / thought_level 选单如果继续使用默认 item-aligned，
        // 会因为触发器靠近窗口底边而压缩可视高度，导致展开方向和可见区域不一致。
        // 这里统一改成 popper 向上展开，并收敛成一致的 4px 间距，保证两个菜单表现一致。
        position: "popper" as const,
        side: "top" as const,
        align: "start" as const,
        sideOffset: 4,
        collisionPadding: 8,
        className: option.category === "mode" ? "w-64" : undefined,
      }
    : undefined;
  const triggerTestId = getConfigSelectTriggerTestId(option);
  const currentEntry = option.options.find(
    (entry) => entry.value === option.currentValue,
  );
  const currentValueLabel = currentEntry
    ? getConfigOptionEntryLabel(intl, provider, option, currentEntry)
    : option.category === "mode"
      // 隐藏旧模式候选不应丢失其回显文案；只翻译当前值，不把它补回可选列表。
      ? getModeOptionDisplayLabel(intl, provider, {
          value: String(option.currentValue ?? ""),
          name: String(option.currentValue ?? ""),
        })
    : String(option.currentValue ?? "");
  const thoughtLevelTextClassName =
    option.category === "thought_level" ? "first-letter:uppercase" : undefined;

  return (
    <Select
      open={open}
      onOpenChange={onOpenChange}
      value={String(option.currentValue)}
      onValueChange={(value) => {
        // 见 isConfigSelectValueInOptions：值域外的回调来自 Radix 内部竞争，不是用户选择。
        if (!isConfigSelectValueInOptions(option, value)) {
          logger.warn("[ConfigSelect] 忽略值域外的选择回调", {
            category: option.category,
            value,
          });
          return;
        }
        onValueChange(value);
      }}
      disabled={disabled}
    >
      <ControlHintTooltip
        title={tooltipTitle}
        shortcut={shortcutLabel}
        triggerRef={triggerRef}
      >
        <SelectTrigger
          variant={triggerVariant}
          size={triggerSize}
          className={resolvedTriggerClassName}
          indicator={
            <ChevronDownIcon
              className={cn(
                "pointer-events-none size-3.5 text-foreground-subtle",
                indicatorClassName,
              )}
            />
          }
          aria-label={tooltipTitle}
          data-testid={triggerTestId}
        >
          {ResolvedLeadingIcon ? (
            <ResolvedLeadingIcon className={resolvedLeadingIconClassName} />
          ) : null}
          <span className={labelVisibilityClassName}>
            {/* Bugfix: mode 菜单项现在是“图标 + 标题 + 描述”的复合内容。
            如果继续让 Radix 从 ItemText 自动回填，trigger 会把描述也塞进按钮里。 */}
            {option.category === "mode" ? (
              <RollingToolbarLabel label={currentValueLabel} />
            ) : (
              <SelectValue>
                <span className={thoughtLevelTextClassName}>
                  {currentValueLabel}
                </span>
              </SelectValue>
            )}
          </span>
        </SelectTrigger>
      </ControlHintTooltip>
      <SelectContent
        {...selectContentProps}
        onKeyDown={handleContentKeyDown}
        onCloseAutoFocus={(event) => {
          if (!restoreFocusSelector) {
            // Automations 权限选择器没有聊天输入框可恢复；之前无条件
            // preventDefault 会把 Radix 默认的“回焦到 trigger”一并吃掉，键盘焦点
            // 关闭菜单后掉到 body。null 时保留默认行为，让焦点回到触发器。
            return;
          }
          event.preventDefault();
          if (
            !shouldRestoreChatInputFocusAfterPickerClose({
              isCoarseTouchDevice: isCoarseTouchDevice(),
            })
          ) {
            return;
          }
          // Bugfix: ConfigSelect 被 Bot 弹窗复用时，关闭菜单不能强制抢焦点到聊天输入框。
          const input =
            document.querySelector<HTMLElement>(restoreFocusSelector);
          logger.debug("[ConfigSelect] picker focus handoff", {
            category: option.category,
            restoreFocusSelector,
            targetFound: Boolean(input),
          });
          input?.focus();
        }}
      >
        {option.category === "mode"
          ? option.options.map((entry) => {
              const ModeIcon = resolveModeOptionIcon(entry.value);
              const optionLabel = getConfigOptionEntryLabel(
                intl,
                provider,
                option,
                entry,
              );
              const optionDescription = getConfigOptionEntryDescription(
                intl,
                provider,
                option,
                entry,
              );
              // 四档模式在下拉里也要用各自的颜色区分文字（与触发器同一套映射）。
              const itemColorClassName = resolveModeItemColorClassName(entry.value);

              return (
                <SelectItem
                  key={entry.value}
                  value={entry.value}
                  className="min-h-13 items-start gap-3 py-2 ps-2 pe-8"
                  data-testid={getConfigSelectItemTestId(option, entry)}
                >
                  <span className="flex min-w-0 items-start gap-3">
                    <ModeIcon
                      className={cn(
                        "mt-0.5 size-4.5 shrink-0",
                        itemColorClassName ?? "text-foreground",
                      )}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span
                        className={cn(
                          "truncate text-ui-base/relaxed",
                          itemColorClassName ?? "text-foreground",
                        )}
                      >
                        {optionLabel}
                      </span>
                      {optionDescription?.trim() ? (
                        <span className="line-clamp-2 text-ui-sm/relaxed text-foreground-subtle whitespace-nowrap">
                          {optionDescription}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </SelectItem>
              );
            })
          : option.options.map((entry) => (
              <SelectItem
                key={entry.value}
                value={entry.value}
                data-testid={getConfigSelectItemTestId(option, entry)}
              >
                <span className={thoughtLevelTextClassName}>
                  {getConfigOptionEntryLabel(intl, provider, option, entry)}
                </span>
              </SelectItem>
            ))}
      </SelectContent>
    </Select>
  );
}
