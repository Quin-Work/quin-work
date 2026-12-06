import { Search, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button.js";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import enUS from "@/i18n/locales/en-US.js";
import type { SettingsSearchResult } from "@/settings-search/contract.js";
import type { createSettingsPageConfig } from "@/settings/settingsPageConfig.js";
import { resolveDynamicWorkflowModeSettingView } from "@/settings/DynamicWorkflowModeSetting.js";
import { useDynamicWorkflowAvailability } from "@/hooks/useDynamicWorkflowAvailability.js";
import {
  SETTINGS_SEARCH_ITEMS,
  type SettingsSearchAvailability,
} from "@/settings-search/settingsSearchIndex.js";
import {
  matchesSettingsNavigation,
  settingsNavigationSearchKeys,
} from "@/settings-search/settingsNavigationSearch.js";

/**
 * 设置页侧栏的搜索入口。
 *
 * 只持有「对话框开关 + 查询草稿」两份本地状态，结果全部由传入的分区列表、翻译和平台可见性投影出来，
 * 不会为了搜索提前挂载未选中的设置页。选中后把结果交回 SettingsPage 走原导航，
 * 由设置行自己按稳定 id 滚动、聚焦和高亮。
 */
export function SettingsSearch({
  sections,
  availability,
  onSelect,
}: {
  sections: ReturnType<typeof createSettingsPageConfig>["settingsSections"];
  availability: Omit<SettingsSearchAvailability, "workflow">;
  onSelect: (result: SettingsSearchResult) => void;
}) {
  const { intl } = useQuinIntl();
  // 动态工作流是灰度能力：只在快照就绪且 Host 声明了可选模式时，索引里的那条才可见。
  const workflowAvailability = useDynamicWorkflowAvailability();
  const visible: SettingsSearchAvailability = {
    ...availability,
    workflow: resolveDynamicWorkflowModeSettingView(workflowAvailability) !== null,
  };
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // 记住本次选中的结果：对话框关闭后才触发导航，避免焦点在关闭动画里被抢两次。
  const selectedRef = useRef<SettingsSearchResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const title = intl.formatMessage({ id: "settings.searchPlaceholder" });
  const entries = useMemo(
    () =>
      sections.flatMap((section) => {
        const sectionLabel = intl.formatMessage({ id: section.titleId });
        const items = SETTINGS_SEARCH_ITEMS.filter((item) => item.section === section.id).map(
          (item) => ({
            section: section.id,
            setting: item.id,
            label: intl.formatMessage({ id: item.id }),
            sectionLabel,
            keys: settingsNavigationSearchKeys([
              intl.formatMessage({ id: item.id }),
              enUS[item.id] ?? "",
            ]),
            descriptionKeys: [
              intl.formatMessage({ id: item.description }),
              enUS[item.description] ?? "",
            ],
            visibility: item.visibility,
          }),
        );
        // 分区本身也是一条结果：保留原来「按分区名过滤」的能力，选中后跳到该分区首屏。
        return [
          {
            section: section.id,
            setting: undefined,
            label: sectionLabel,
            sectionLabel,
            keys: settingsNavigationSearchKeys([sectionLabel, enUS[section.titleId] ?? ""]),
            descriptionKeys: [] as string[],
            visibility: "all" as const,
          },
          ...items,
        ];
      }),
    [sections, intl],
  );
  const results = entries
    .flatMap((entry) => {
      if (entry.visibility !== "all" && !visible[entry.visibility]) return [];
      const nameMatch = matchesSettingsNavigation(query, entry.keys);
      // 说明较长，只做片段匹配：对整段说明用子序列匹配会产出大量无关结果。
      const descriptionMatch =
        query.trim() &&
        entry.descriptionKeys.some((text) =>
          text.normalize("NFKC").toLowerCase().includes(query.normalize("NFKC").trim().toLowerCase()),
        );
      return nameMatch || descriptionMatch ? [{ ...entry, rank: nameMatch ? 0 : 1 }] : [];
    })
    .sort((left, right) => left.rank - right.rank);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setQuery("");
          selectedRef.current = null;
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="lg"
          aria-label={title}
          data-testid="settings-search-open"
          // 默认 lg 内边距为 10px，比返回按钮多 4px；统一为 6px，避免图标和文案错位。
          className="w-full justify-start gap-2 rounded-xl px-1.5 text-foreground-subtle max-lg:size-10 max-lg:justify-center max-lg:px-0"
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate max-lg:sr-only">{title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        data-testid="settings-search-dialog"
        showCloseButton={false}
        className="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
        onCloseAutoFocus={(event) => {
          const selected = selectedRef.current;
          if (selected) {
            // 设置行要比对话框更晚拿到焦点：先让 Dialog 跳过自己的关闭聚焦，
            // 再由设置行在挂载后接管，避免焦点停在已卸载的触发器上。
            if (selected.setting) event.preventDefault();
            selectedRef.current = null;
            // 只交出契约里的两个字段：匹配用的 keys/descriptionKeys 等中间态不外泄给导航方。
            onSelect({ section: selected.section, setting: selected.setting });
          }
        }}
        onEscapeKeyDown={(event) => {
          // 中文输入法组字中的 Esc 是取消候选，不能当成关闭对话框。
          if (event.isComposing || event.keyCode === 229) {
            event.preventDefault();
            return;
          }
          if (query) {
            event.preventDefault();
            setQuery("");
          }
        }}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>
        <Command shouldFilter={false} label={title} className="rounded-xl p-2">
          <div className="relative">
            <CommandInput
              ref={inputRef}
              value={query}
              onValueChange={setQuery}
              aria-label={title}
              placeholder={title}
              data-testid="settings-search-input"
              // 输入框尾部有搜索图标，清空按钮再向左让出一格，两者不重叠。
              className="pe-10"
            />
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={intl.formatMessage({ id: "settings.search.clear" })}
                data-testid="settings-search-clear"
                className="absolute end-9 top-2"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
              >
                <X className="size-3.5" />
              </Button>
            ) : null}
          </div>
          <CommandList
            className="max-h-[55vh]"
            aria-label={intl.formatMessage({ id: "settings.search.results" })}
          >
            {results.length === 0 ? (
              <p
                role="status"
                data-testid="settings-search-empty"
                className="px-4 py-8 text-center text-ui-base text-foreground-subtle"
              >
                {intl.formatMessage({ id: "settings.searchNoResults" })}
              </p>
            ) : (
              results.map((entry) => (
                <CommandItem
                  key={entry.setting ?? entry.section}
                  value={entry.setting ?? entry.section}
                  data-settings-search-result={entry.setting ?? entry.section}
                  className="items-start rounded-md py-2"
                  onSelect={() => {
                    selectedRef.current = entry;
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-ui-base">{entry.label}</span>
                    <span className="block text-ui-sm text-foreground-subtle">
                      {entry.setting
                        ? entry.sectionLabel
                        : intl.formatMessage({ id: "settings.search.section" })}
                    </span>
                  </span>
                </CommandItem>
              ))
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
