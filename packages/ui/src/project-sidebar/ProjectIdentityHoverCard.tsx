import { useEffect, useRef, useState, type ReactElement, type PointerEvent } from "react";
import { ChevronRight, Settings } from "lucide-react";
import { sourceServerConnectionStateSchema } from "@quin/shared";
import type { RemoteProjectHost } from "@/project-sidebar/contract.js";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { resolveRemoteConnectionPresentation } from "@/lib/remoteConnectionPresentation.js";

/**
 * 项目模型迁移曾漏接详情；项目入口只读项目及其可选 Host，悬停结束即关闭，不保存点击锁定状态。
 * 待处理设备只提供定位设置的入口，实际处理仍由设置页设备卡完成。
 */
export function ProjectIdentityHoverCard({
  host,
  title,
  deviceName,
  paths,
  connectionError,
  anchorToMenu = false,
  contentClassName,
  onOpenDeviceSettings,
  children,
}: {
  host?: RemoteProjectHost;
  title: string;
  deviceName?: string;
  paths: readonly string[];
  /** 项目行已合并旧 workspace 错误的连接错误；缺省读 Host 投影。 */
  connectionError?: string;
  anchorToMenu?: boolean;
  contentClassName?: string;
  onOpenDeviceSettings?: () => void;
  children: ReactElement;
}) {
  // 不用自定义 HoverCard/Popper scope：ui/hover-card 包装不转发 scope，Radix Portal
  // 会退回默认 context 并抛 `HoverCardPortal must be used within HoverCard`。
  // 菜单行也不能外挂 Radix Anchor：它在 HoverCard 内部 Popper scope 之外，
  // 改成打开时测量菜单外沿与行的差值作为 sideOffset。
  const trigger = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const [sideOffset, setSideOffset] = useState(4);
  const details = useRef<HTMLDivElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const overDetails = useRef(false);
  // 行右沿在菜单滚动容器内，菜单外沿还隔着内边距/滚动条；固定偏移会在没有滚动条时
  // 多留空隙，所以在打开时按实际矩形补差。
  const menuSideOffset = () => {
    const row = trigger.current;
    const menu = row?.closest('[role="menu"]')?.getBoundingClientRect();
    if (!row || !menu) return 4;
    return Math.max(4, menu.right - row.getBoundingClientRect().right + 4);
  };
  const changeOpen = (next: boolean) => {
    clearTimeout(openTimer.current);
    if (next && anchorToMenu) setSideOffset(menuSideOffset());
    setOpen(next);
  };
  const scheduleOpen = () => {
    // 菜单的指针进入会同时触发聚焦；只保留一个打开任务，避免离开后旧任务再次打开浮层。
    clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => changeOpen(true), 300);
  };
  const leave = (event: PointerEvent<HTMLElement>) => {
    event.preventDefault();
    const next = event.relatedTarget;
    if (
      next instanceof Node &&
      (trigger.current?.contains(next) || details.current?.contains(next))
    )
      return;
    changeOpen(false);
  };
  useEffect(() => {
    // Host 消失或换代时撤销旧浮层，不能在设备重新出现后恢复旧的展示状态。
    clearTimeout(openTimer.current);
    setOpen(false);
    overDetails.current = false;
    return () => clearTimeout(openTimer.current);
  }, [host?.id]);
  const msg = (id: string) => intl.formatMessage({ id });
  // 旧详情以 Host 存在为前提，普通项目无法查看目录；Host 只决定远程附加信息。
  const { intl } = useQuinIntl();
  const error = connectionError ?? host?.lastConnectionError;
  const presentation = host
    ? resolveRemoteConnectionPresentation({
        state:
          sourceServerConnectionStateSchema.safeParse(host.lastConnectionStatus).data ??
          host.connectionStatus,
        projectError: error,
      })
    : undefined;
  return (
    <HoverCard open={open} onOpenChange={changeOpen}>
      <HoverCardTrigger
        ref={trigger}
        asChild
        onPointerEnter={(event) => {
          event.preventDefault();
          if (event.pointerType !== "touch") scheduleOpen();
        }}
        onPointerLeave={leave}
        onFocus={(event) => {
          event.preventDefault();
          // 触屏点击也会聚焦；只有键盘焦点打开详情，避免点击后留下 hover 浮层。
          if (event.target.matches(":focus-visible")) scheduleOpen();
        }}
        onBlur={(event) => {
          event.preventDefault();
          // 菜单移出条目时会把焦点收回容器，这不是离开详情；关闭交给指针移出处理，
          // 同时阻止 Radix 默认失焦关闭，否则鼠标进入详情后仍会被菜单的焦点回收关闭。
          const menu = event.currentTarget.closest('[role="menu"]');
          if (menu && event.relatedTarget === menu) return;
          // 点击详情文字会让按钮失焦但没有新焦点；仍在详情内时保留选择和复制。
          if (event.relatedTarget || !overDetails.current) changeOpen(false);
        }}
      >
        {children}
      </HoverCardTrigger>
      <HoverCardContent
        ref={details}
        data-testid={host ? "remote-identity-details" : "project-identity-details"}
        role="tooltip"
        side="right"
        align="start"
        sideOffset={sideOffset}
        onPointerEnter={(event) => {
          event.preventDefault();
          overDetails.current = true;
          clearTimeout(openTimer.current);
        }}
        onPointerLeave={(event) => {
          overDetails.current = false;
          leave(event);
        }}
        // 窄屏左右空间都不足时，固定宽度会溢出；按定位器的实际可用空间换行和滚动。
        className={cn(
          "w-80 max-w-(--radix-hover-card-content-available-width) rounded-xl p-0 text-ui-sm data-closed:hidden data-closed:animate-none before:absolute before:inset-y-0 before:w-1 data-[side=right]:before:-left-1 data-[side=left]:before:-right-1",
          contentClassName,
        )}
      >
        {/* 4px 间隙由透明命中区连接，滚动放在内层，移入复制不再依赖关闭延时。 */}
        <div className="@container/project-details max-h-(--radix-hover-card-content-available-height) overflow-y-auto p-3">
          <div className="flex min-w-0 items-center gap-3 border-b border-border pb-3">
            <strong className="min-w-0 flex-1 break-words font-medium">{title}</strong>
            {/* 修复原因：曾显示 pending 的泛化文案“需要处理”，看不出要更新、安装还是确认身份；改用与项目行一致的短状态。 */}
            {presentation ? (
              <span className={presentation.foreground}>
                {intl.formatMessage(
                  { id: presentation.shortMessageId },
                  presentation.recovery?.values,
                )}
              </span>
            ) : null}
          </div>
          {/* 菜单旁可用空间很窄时，横向标签会把路径挤成一字一行；改为上下排列。 */}
          <dl className="mt-3 grid grid-cols-1 gap-x-3 gap-y-2 @min-[16rem]/project-details:grid-cols-[auto_minmax(0,1fr)]">
            {/* 标题已展示项目名，正文只保留目录和远程连接信息，避免重复。 */}
            {host ? (
              <>
                <dt className="text-remote-foreground-muted">
                  {msg("workspaceSidebar.projectDevice")}
                </dt>
                <dd className="break-words">{deviceName || "—"}</dd>
                <dt className="text-remote-foreground-muted">
                  {msg("workspaceSidebar.projectLine")}
                </dt>
                <dd>{msg(`remote.kind.${host.kind}`)}</dd>
              </>
            ) : null}
            <dt className="text-remote-foreground-muted">{msg("workspaceSidebar.projectPath")}</dt>
            <dd className="min-w-0 break-all font-mono">
              {paths.length ? paths.map((path) => <div key={path}>{path}</div>) : "—"}
            </dd>
          </dl>
          {presentation?.status === "pending" && onOpenDeviceSettings ? (
            <button
              type="button"
              data-testid="remote-identity-device-settings"
              className={cn(
                "mt-3 flex w-full items-center gap-1.5 border-t border-border pt-3 text-left hover:underline",
                presentation.foreground,
              )}
              onClick={() => {
                setOpen(false);
                onOpenDeviceSettings();
              }}
            >
              <Settings aria-hidden="true" className="size-3.5" />
              <span className="min-w-0 flex-1 break-words">
                {msg(presentation.actionMessageId)}
              </span>
              <ChevronRight aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
