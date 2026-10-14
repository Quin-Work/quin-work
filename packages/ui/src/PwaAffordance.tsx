import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

/**
 * PWA 的两条应用级提示（PRD-Quin-Work.md FR-8.2 / FR-8.4）：**可安装**、**有新版本**。
 *
 * 为什么两条合并成一个组件：它们是同一类东西——"浏览器侧有一条状态变了，要问用户一下"，
 * 位置、样式、出现时机都该一致；分成两个组件必然在同一个角落叠出两个条。
 *
 * 三条刻意的取舍：
 * - **不抢焦点、不遮正文**：固定在底部居中的浮层，宽度受上限约束，窄屏时贴边；
 * - **永远给得出"拒绝"**：安装能关（带冷却期），更新能"以后再说"（刷新是用户的决定，
 *   我们只负责把"有新版本"说清楚——静默替换会让界面与缓存不同代）；
 * - **文案全部走 i18n**，iOS 的手动指引单独一句（那边没有自动安装可点）。
 */
export interface PwaAffordanceCopy {
  readonly description: string;
  readonly dismissLabel: string;
  readonly primaryLabel: string;
  readonly title: string;
}

export interface PwaAffordanceProps {
  readonly copy: PwaAffordanceCopy;
  readonly onDismiss: () => void;
  readonly onPrimary: () => void;
}

export function PwaAffordance({ copy, onDismiss, onPrimary }: PwaAffordanceProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
      data-pwa-affordance="true"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border border-border bg-card p-3 shadow-lg">
        <div className="min-w-0 flex-1">
          <p className="text-ui-base font-medium text-foreground">{copy.title}</p>
          <p className="mt-0.5 text-ui-sm text-foreground-subtle">{copy.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button onClick={onDismiss} size="sm" type="button" variant="ghost">
            {copy.dismissLabel}
          </Button>
          <Button
            aria-label={copy.primaryLabel}
            data-pwa-affordance-primary="true"
            onClick={onPrimary}
            size="sm"
            type="button"
          >
            {copy.primaryLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** 三条提示的文案键（web 与 ui 共用一处，避免两边各写一份键名）。 */
export function usePwaAffordanceCopy(build: {
  readonly descriptionId: string;
  readonly dismissId: string;
  readonly primaryId: string;
  readonly titleId: string;
}): PwaAffordanceCopy {
  const { intl } = useQuinIntl();
  return {
    description: intl.formatMessage({ id: build.descriptionId }),
    dismissLabel: intl.formatMessage({ id: build.dismissId }),
    primaryLabel: intl.formatMessage({ id: build.primaryId }),
    title: intl.formatMessage({ id: build.titleId }),
  };
}
