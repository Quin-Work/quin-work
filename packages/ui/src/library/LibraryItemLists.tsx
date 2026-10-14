import type { LibraryItem, LibrarySearchHit } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  resolveLibraryEntryIcon,
  resolveLibraryEntryIconColor,
} from "@/library/libraryPresentation.js";

/** 资料库列表的纯展示件：搜索命中（名称 + snippet）、最近使用与空态提示。 */

export function LibraryEmptyHint({ textId }: { textId: string }) {
  const { intl } = useQuinIntl();
  return (
    <p className="px-3 py-6 text-center text-ui-sm text-foreground-subtle">
      {intl.formatMessage({ id: textId })}
    </p>
  );
}

export function LibrarySearchResults({
  hits,
  onSelect,
}: {
  hits: readonly LibrarySearchHit[];
  onSelect: (item: LibraryItem) => void;
}) {
  return (
    <>
      {hits.map((hit) => {
        const Icon = resolveLibraryEntryIcon({ kind: "item", ext: hit.item.ext });
        const iconColor = resolveLibraryEntryIconColor({ kind: "item", ext: hit.item.ext });
        return (
          <button
            key={hit.item.id}
            type="button"
            className="flex w-full min-w-0 flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left hover:bg-surface-hover"
            onClick={() => onSelect(hit.item)}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon className={`size-4 shrink-0 ${iconColor}`} aria-hidden="true" />
              <span className="min-w-0 truncate text-ui-base text-foreground">{hit.item.name}</span>
            </span>
            <span className="truncate text-ui-sm text-foreground-subtle">{hit.snippet}</span>
          </button>
        );
      })}
    </>
  );
}

export function LibraryRecentList({
  items,
  onSelect,
}: {
  items: readonly LibraryItem[];
  onSelect: (item: LibraryItem) => void;
}) {
  return (
    <>
      {items.map((item) => {
        const Icon = resolveLibraryEntryIcon({ kind: "item", ext: item.ext });
        const iconColor = resolveLibraryEntryIconColor({ kind: "item", ext: item.ext });
        return (
          <button
            key={item.id}
            type="button"
            className="flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-left hover:bg-surface-hover"
            onClick={() => onSelect(item)}
          >
            <Icon className={`size-4 shrink-0 ${iconColor}`} aria-hidden="true" />
            <span className="min-w-0 truncate text-ui-base text-foreground">{item.name}</span>
          </button>
        );
      })}
    </>
  );
}
