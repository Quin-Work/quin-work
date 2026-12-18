import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { MEETING_KNOWN_APP_GROUPS } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { cn } from "@/components/lib/utils.js";

/**
 * 会议应用多选（对齐其它 AI agent 的「摘要行 chips + 展开选择」形态）：
 * 收起时只显示「全部应用 / 已选 N 个 + 前几个 chips / 未选择」，点开后才展开勾选列表与全选/清空。
 *
 * 不用 Popover/Dropdown 浮层：设置页在桌面端是滚动容器，浮层在此环境里点击后不稳定；
 * 内联展开只是状态切换，行为最可预期，应用再多也只是面板变高。
 *
 * 语义：`enabledApps === undefined` 表示全部（缺省）；`[]` 表示全部禁用（仍保留自定义应用）。
 */
export function MeetingAppsMultiSelect({
  enabledApps,
  onChange,
  label,
}: {
  enabledApps: readonly string[] | undefined;
  onChange: (next: string[] | undefined) => void;
  label: (id: string, values?: Record<string, string>) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const allIds = MEETING_KNOWN_APP_GROUPS.map((group) => group.id);
  const selected = enabledApps === undefined ? allIds : enabledApps;
  const allSelected = selected.length === allIds.length;
  const selectedGroups = MEETING_KNOWN_APP_GROUPS.filter((group) => selected.includes(group.id));

  return (
    <div className="flex w-full flex-col gap-2">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        aria-label={label("settings.meeting.apps")}
        data-testid="meeting-apps-trigger"
        className="flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-border bg-transparent px-2.5 text-ui-base text-foreground hover:bg-input/50"
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-start">
          {allSelected ? (
            <span className="truncate">{label("settings.meeting.appsAll")}</span>
          ) : selected.length === 0 ? (
            <span className="truncate">{label("settings.meeting.appsNone")}</span>
          ) : (
            <>
              <span className="shrink-0 text-foreground-subtle">
                {label("settings.meeting.appsSelected", { count: String(selected.length) })}
              </span>
              {selectedGroups.slice(0, 3).map((group) => (
                <span
                  key={group.id}
                  className="shrink-0 rounded bg-selected px-1.5 py-0.5 text-ui-xs text-foreground"
                >
                  {group.label}
                </span>
              ))}
              {selected.length > 3 ? (
                <span className="shrink-0 text-ui-xs text-foreground-subtle">
                  +{selected.length - 3}
                </span>
              ) : null}
            </>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 opacity-60 transition-transform",
            expanded && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {expanded ? (
        <div
          className="flex flex-col gap-2 rounded-lg border border-border bg-input p-2"
          data-testid="meeting-apps-panel"
        >
          <div className="flex items-center gap-1">
            <Button type="button" size="xs" variant="ghost" onClick={() => onChange(undefined)}>
              {label("settings.meeting.appsSelectAll")}
            </Button>
            <Button type="button" size="xs" variant="ghost" onClick={() => onChange([])}>
              {label("settings.meeting.appsClear")}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {MEETING_KNOWN_APP_GROUPS.map((group) => (
              <label
                key={group.id}
                className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-ui-sm text-foreground hover:bg-hover"
              >
                <Checkbox
                  checked={selected.includes(group.id)}
                  aria-label={group.label}
                  onCheckedChange={(value) => {
                    const next =
                      value === true
                        ? [...new Set([...selected, group.id])]
                        : selected.filter((id) => id !== group.id);
                    onChange(next.length === allIds.length ? undefined : next);
                  }}
                />
                <span className="truncate">{group.label}</span>
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
