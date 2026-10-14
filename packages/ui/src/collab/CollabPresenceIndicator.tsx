import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge.js";
import { cn } from "@/components/lib/utils.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { TID_COLLAB_PRESENCE } from "@quin/shared";
import { useCollabSessionStore } from "@/collab/collabSessionStore.js";

/**
 * 协同在线指示（PRD-Quin-Work.md FR-5.5）。
 *
 * 只显示**用户能感知且需要知道**的事实：当前在线的其他人（不含自己）、连接状态。
 * 三种状态各有明确文案，不用一个转圈图标糊过去：
 * - `unavailable`：宿主没有协作端点（例如本地桌面）→ 明确说不可用，并给出原因类别；
 * - `connecting/reconnecting`：正在连接/重连（弱网下这是常态，必须让用户知道自己在离线编辑）；
 * - `connected`：显示在线人数；只有自己时显示"仅你"。
 */
export function CollabPresenceIndicator({ className }: { className?: string }) {
  const { intl } = useQuinIntl();
  const status = useCollabSessionStore((state) => state.status);
  const participants = useCollabSessionStore((state) => state.participants);

  if (status === "unavailable") {
    return (
      <Badge
        variant="outline"
        data-testid={TID_COLLAB_PRESENCE}
        data-collab-status="unavailable"
        // 与相邻控制件同一套收窄规则（见 useComposerToolbarFit）：优先级 3 = 最后才收起。
        // 这一支是纯文字状态提示、没有"图标态"可退，窄到放不下时整体收起——
        // 它只是一句状态说明，设置页仍有完整说明，收起不会让用户失去能力。
        data-composer-collapse-priority="3"
        className={cn(
          "h-7 gap-1 rounded-lg px-2 text-ui-base data-[composer-compact=true]:hidden",
          className,
        )}
      >
        {intl.formatMessage({ id: "collab.presence.unavailable" })}
      </Badge>
    );
  }

  if (status === "idle" || status === "closed") return null;

  const others = participants.filter((participant) => !participant.isSelf);
  const names = others.map((participant) => participant.name ?? participant.userId).join("、");
  const label =
    status === "connected"
      ? others.length === 0
        ? intl.formatMessage({ id: "collab.presence.onlySelf" })
        : intl.formatMessage({ id: "collab.presence.online" }, { count: others.length })
      : intl.formatMessage({ id: "collab.presence.reconnecting" });

  // 提示仍走统一的 ControlHintTooltip：2026-09-22 的更新风暴一度点名本组件，
  // 但根因在 useCollabComposerRoom 的 transport 每次渲染换身份（已修），
  // 不是这层——所以这里保持既有约定，不额外发明一种提示样式。
  return (
    <ControlHintTooltip
      title={
        others.length > 0
          ? intl.formatMessage({ id: "collab.presence.tooltip" }, { names })
          : intl.formatMessage({ id: "collab.presence.hint" })
      }
    >
      <Badge
        variant={status === "connected" ? "secondary" : "outline"}
        // 与相邻的「变更前确认」（V4ComposerModeSwitch 的 chip）保持同一规格：
        // 高度 7、圆角 lg、内边距 2、正文号、图标 size-4 —— 一行控制件的字号/图标大小必须一致，
        // 否则并排看就是"这个好像小一号"。className 仍由调用方补充（如外边距）。
        //
        // 收窄规则也照抄同一套：`@xl/composer` 以下只留人形图标，拟合钩子判定放不下时
        // （`data-composer-compact=true`）同样退成 `size-7` 图标态。
        // 2026-09 修：这一枚以前不参与收窄，会话列被拖窄后它的文字会把整行顶出可用宽度，
        // 于是"仅你在线"和发送键叠在一起。
        aria-label={label}
        data-testid={TID_COLLAB_PRESENCE}
        data-collab-status={status}
        data-composer-collapse-priority="3"
        className={cn(
          "group/presence size-7 shrink-0 justify-center gap-1 rounded-lg p-0 text-ui-base @xl/composer:w-auto @xl/composer:px-2 data-[composer-compact=true]:w-7 data-[composer-compact=true]:px-0",
          className,
        )}
      >
        {/* Badge 变体里带 [&>svg]:size-2.5! —— 直接子 svg 会被强制缩到 10px。
            包一层 span 让选择器不命中，图标才真的按 size-4 渲染（与「变更前确认」的图标同尺寸）。 */}
        <span className="inline-flex shrink-0 items-center">
          <Users className="size-4" aria-hidden="true" />
        </span>
        <span className="hidden truncate @xl/composer:inline group-data-[composer-compact=true]/presence:hidden">
          {label}
        </span>
      </Badge>
    </ControlHintTooltip>
  );
}
