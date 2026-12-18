import { DownloadIcon, ListChecksIcon, Loader2Icon, RefreshCwIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { ModelDiscoveryDetails, ModelDiscoveryResult } from "@quin/services";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { cn } from "@/components/lib/utils.js";

/**
 * 「获取模型列表」（PRD-Quin-Work.md FR-3.3）：问一次端点有哪些模型，
 * 用弹窗勾选后加入列表——交互与 cc-switch 的 FetchedModelPicker 对齐。
 *
 * 三条边界：
 *
 * 1. **探测只读，导入要用户点「应用」**：自动把端点上所有模型写进配置，会污染列表——
 *    尤其本地端点上常有一堆试验模型；
 * 2. **勾选状态就是「在不在列表里」**：打开时已配置的模型都勾着且不可取消（这里不提供
 *    删除模型的能力，删除仍在模型行的删除按钮上）；供应商没返回的已配置模型单独列出；
 * 3. **探测失败原样说**：Host 那句话已经带了地址与状态码，这里不改成第二套文案。
 */

export function ProviderModelDiscovery({
  existingModelIds,
  onDiscover,
  onImport,
  trailing,
}: {
  existingModelIds: readonly string[];
  onDiscover: () => Promise<ModelDiscoveryResult>;
  /** 导入一个探测到的模型；`details` 是它的权威能力（FR-3.4，可能没有）。 */
  onImport: (modelId: string, details?: ModelDiscoveryDetails) => Promise<void>;
  /** 与「获取模型列表」同行的右侧按钮（模型列表的「添加模型」）。 */
  trailing?: ReactNode;
}) {
  const { intl } = useQuinIntl();
  const formatters = useLocaleFormatters();
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "running" }
    | { kind: "done"; result: ModelDiscoveryResult }
    | { kind: "failed"; message: string }
  >({ kind: "idle" });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const [draft, setDraft] = useState<Set<string>>(() => new Set());
  const [importing, setImporting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const label = (id: string, values?: Record<string, string>) =>
    intl.formatMessage({ id }, values);
  const existing = new Set(existingModelIds.map((id) => id.trim()).filter(Boolean));
  const fetched =
    state.kind === "done" && state.result.success ? [...state.result.models] : [];
  const hasFetched = fetched.length > 0;

  // 每次打开弹窗按当时的列表重新起草勾选（已配置的勾上，新模型默认不勾）。
  useEffect(() => {
    if (!open) return;
    setDraft(new Set(existingModelIds.map((id) => id.trim()).filter(Boolean)));
    setQuery("");
    setOnlySelected(false);
    setApplyError(null);
  }, [open, existingModelIds]);

  const openPicker = (): void => setOpen(true);

  const run = async (openOnSuccess: boolean): Promise<void> => {
    setState({ kind: "running" });
    setApplyError(null);
    try {
      const result = await onDiscover();
      setState({ kind: "done", result });
      if (openOnSuccess && result.success && result.models.length > 0) setOpen(true);
    } catch (error) {
      setState({
        kind: "failed",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const detailsOf = (modelId: string): ModelDiscoveryDetails | undefined =>
    state.kind === "done" && state.result.success
      ? state.result.details?.[modelId]
      : undefined;

  const describeDetails = (modelId: string): string[] => {
    const details = detailsOf(modelId);
    if (!details) return [];
    const chips: string[] = [];
    if (details.supportsToolCall === true) {
      chips.push(label("settings.modelProvider.discovery.detail.tools"));
    }
    if (details.supportsImage === true) {
      chips.push(label("settings.modelProvider.discovery.detail.vision"));
    }
    if (details.contextWindow !== undefined) {
      chips.push(
        label("settings.modelProvider.discovery.detail.context", {
          tokens: String(formatters.number(Math.round(details.contextWindow / 1024))),
        }),
      );
    }
    return chips;
  };

  const normalizedQuery = query.trim().toLowerCase();
  const matches = (id: string): boolean =>
    (!onlySelected || draft.has(id)) &&
    (normalizedQuery.length === 0 || id.toLowerCase().includes(normalizedQuery));
  const extraIds = [...existing].filter((id) => !fetched.includes(id));
  const visibleExtra = extraIds.filter(matches);
  const visibleFetched = fetched.filter(matches);
  const visibleIds = [...visibleExtra, ...visibleFetched];
  const allIds = [...extraIds, ...fetched];
  const selectedCount = allIds.filter((id) => draft.has(id)).length;

  const setChecked = (ids: readonly string[], checked: boolean): void => {
    setDraft((previous) => {
      const next = new Set(previous);
      for (const id of ids) {
        if (existing.has(id)) continue;
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };

  const apply = async (): Promise<void> => {
    const targets = fetched.filter((id) => draft.has(id) && !existing.has(id));
    if (targets.length === 0) {
      setOpen(false);
      return;
    }
    setImporting(true);
    setApplyError(null);
    try {
      for (const modelId of targets) {
        await onImport(modelId, detailsOf(modelId));
      }
      setOpen(false);
    } catch (error) {
      setApplyError(error instanceof Error ? error.message : String(error));
    } finally {
      setImporting(false);
    }
  };

  const renderRow = (id: string, first: boolean) => {
    const configured = existing.has(id);
    const chips = describeDetails(id);
    return (
      <li key={id} className={cn(!first && "border-t border-border")}>
        <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 hover:bg-hover">
          <Checkbox
            aria-label={id}
            checked={configured || draft.has(id)}
            disabled={configured}
            onCheckedChange={(checked) => setChecked([id], checked === true)}
          />
          <span className="min-w-0 flex-1 truncate text-ui-base text-foreground" title={id}>
            {id}
          </span>
          {chips.length > 0 ? (
            <span className="shrink-0 text-ui-sm tabular-nums text-foreground-subtle">
              {chips.join(" · ")}
            </span>
          ) : null}
        </label>
      </li>
    );
  };

  return (
    <div className="mb-3 flex flex-col gap-2" data-provider-model-discovery="true">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          size="default"
          className="rounded-lg"
          disabled={state.kind === "running"}
          onClick={() => {
            if (hasFetched) openPicker();
            else void run(true);
          }}
        >
          {state.kind === "running" ? (
            <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
          ) : hasFetched ? (
            <ListChecksIcon className="size-3.5" aria-hidden="true" />
          ) : (
            <DownloadIcon className="size-3.5" aria-hidden="true" />
          )}
          {label("settings.modelProvider.discovery.button")}
        </Button>
        {trailing}
        {state.kind === "done" && !state.result.success ? (
          <span className="text-ui-sm text-danger">{state.result.error.message}</span>
        ) : null}
        {state.kind === "failed" ? (
          <span className="text-ui-sm text-danger">{state.message}</span>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[560px]">
          {/* 标题区不放按钮：DialogContent 的标准关闭按钮固定在右上角（top-4 end-4），
              此前把「重新探测」放在同一位置会把关闭按钮盖住。刷新挪到搜索行末尾。 */}
          <DialogHeader>
            <DialogTitle>{label("settings.modelProvider.picker.title")}</DialogTitle>
            <DialogDescription>{label("settings.modelProvider.picker.lead")}</DialogDescription>
          </DialogHeader>

          {/* 搜索框独占一行（占满宽度）；全选 / 全不选 / 刷新与「仅显示已选」同排，
              收在右侧，避免与右上角关闭按钮重叠。 */}
          <Input
            aria-label={label("settings.modelProvider.picker.search")}
            className="w-full"
            placeholder={label("settings.modelProvider.picker.search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="flex items-center justify-between gap-3 text-ui-sm text-foreground-subtle">
            <span role="status">
              {label("settings.modelProvider.picker.selectedCount", {
                selected: String(selectedCount),
                total: String(allIds.length),
              })}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={visibleIds.length === 0}
                onClick={() => setChecked(visibleIds, true)}
              >
                {label("settings.modelProvider.picker.selectAll")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={visibleIds.length === 0}
                onClick={() => setChecked(visibleIds, false)}
              >
                {label("settings.modelProvider.picker.selectNone")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={label("settings.modelProvider.picker.refresh")}
                disabled={state.kind === "running"}
                onClick={() => void run(false)}
              >
                <RefreshCwIcon
                  className={cn("size-3.5", state.kind === "running" && "animate-spin")}
                  aria-hidden="true"
                />
              </Button>
              <label className="ml-1 flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={onlySelected}
                  onCheckedChange={(checked) => setOnlySelected(checked === true)}
                />
                {label("settings.modelProvider.picker.onlySelected")}
              </label>
            </div>
          </div>

          <div className="h-72 min-h-0 overflow-y-auto rounded-lg border border-border">
            {state.kind === "running" ? (
              <div className="flex h-full items-center justify-center gap-2 text-ui-base text-foreground-subtle">
                <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                {label("settings.modelProvider.picker.loading")}
              </div>
            ) : visibleIds.length === 0 ? (
              <p className="flex h-full items-center justify-center text-ui-base text-foreground-subtle">
                {label("settings.modelProvider.picker.empty")}
              </p>
            ) : (
              <ul className="m-0 list-none p-0">
                {visibleExtra.length > 0 ? (
                  <li className="sticky top-0 z-[1] border-b border-border bg-surface px-3 py-1.5 text-ui-sm font-medium text-foreground-subtle">
                    {label("settings.modelProvider.picker.notInProvider")}
                  </li>
                ) : null}
                {visibleExtra.map((id, index) => renderRow(id, index === 0))}
                {visibleExtra.length > 0 && visibleFetched.length > 0 ? (
                  <li className="sticky top-0 z-[1] border-b border-border bg-surface px-3 py-1.5 text-ui-sm font-medium text-foreground-subtle">
                    {label("settings.modelProvider.picker.fromProvider")}
                  </li>
                ) : null}
                {visibleFetched.map((id, index) => renderRow(id, index === 0))}
              </ul>
            )}
          </div>

          {applyError !== null ? (
            <p className="text-ui-sm text-destructive" role="alert">
              {applyError}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {label("common.cancel")}
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={importing}
              onClick={() => void apply()}
            >
              {importing ? (
                <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              {label("settings.modelProvider.picker.apply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
