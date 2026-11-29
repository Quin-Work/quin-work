// [app-region:no-drag]：命令面板可能落在标题栏拖拽区上方。Electron 的原生命中测试不受
// DOM 层级与 pointer-events 影响，不显式声明 no-drag 时点击会被当成拖窗吞掉。
export const quickPickDialogClassName =
  "[app-region:no-drag] top-1/2 max-w-lg -translate-y-1/2 overflow-hidden rounded-2xl! border-popover-border bg-popover p-0 shadow-md";

export const quickPickCommandClassName = "rounded-2xl bg-popover p-0.5 text-foreground";

export const quickPickInputClassName = "text-ui-base";

export const quickPickListClassName = "max-h-[min(460px,64vh)] py-0.5";

export const quickPickItemClassName = "min-h-8 items-center rounded-xl px-2.5 text-ui-base";

export const quickPickShortcutPillClassName =
  "inline-flex h-4 min-w-7 items-center justify-center rounded-sm bg-surface px-1 py-0 font-sans text-ui-base leading-none tracking-normal text-foreground-subtle";

export const quickPickMetadataClassName =
  "max-w-[45%] truncate font-sans text-ui-base leading-none tracking-normal text-foreground-subtle";
