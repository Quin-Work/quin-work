import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { IIdentityService, IdentityView } from "@quin/services";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
import { Spinner } from "@/components/ui/spinner.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { logger } from "@/logger.js";
import {
  IdentityBehaviorVisibility,
  IdentityFileActions,
  IdentityFormRows,
  IdentitySaveRow,
  IdentityScanWarnings,
} from "@/settings/IdentitySettingsParts.js";
import {
  buildBehaviorVisibility,
  resolveOutputStyleSelection,
  draftFromIdentityView,
  hasIdentityPatches,
  identityPatchesFromDraft,
  isIdentityDraftDirty,
  type IdentityDraft,
} from "@/settings/identityEditing.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import {
  SETTINGS_SELECT_NONE,
  fromSettingsSelectValue,
  toSettingsSelectValue,
} from "@/settings/settingsSelectValue.js";

/**
 * 「称呼与身份」（PRD-Quin-Work.md FR-19.8 / 19.7 / 19.9 / 19.24 / 19.25）。
 *
 * 与既有 `PersonaSettingsSection` 的关系说清楚：那一节写的是**设置项**（`settingService.persona`，
 * 优先级最高），这一节写的是**身份文件**（`~/.quin/identity/*.md`，可手改、可版本化）。
 * 两处都在，是因为 FR-19.25 要求"设置页显式值优先于文件中的人设"——
 * 那么用户必须能分别看见"我在文件里写了什么"和"现在到底哪个生效"。
 *
 * 三条体验上的硬要求：
 *
 * 1. **外部改文件要能看见**（FR-19.7）：监听回调到达时，若用户正在编辑就**不覆盖草稿**，
 *    只提示"文件变了"并给出重新加载；没有未保存改动就直接重载。
 *    直接重载会悄悄丢掉用户刚打的字，那比"冲突"更糟。
 * 2. **冲突以文件为准**：重新加载读的是文件，界面从不反向覆盖外部修改。
 * 3. **越权与越界必须可见**（FR-19.24）：`behavior` 的被丢弃项与钳制项都列出来，
 *    而不是静默忽略——静默会让用户以为"我写了就该生效"。
 */

export type IdentitySettingsService = Pick<
  IIdentityService,
  | "readIdentity"
  | "ensureIdentityFiles"
  | "writeIdentity"
  | "writeSoul"
  | "writeUser"
  | "exportIdentity"
  | "importIdentity"
  | "onIdentityChange"
>;

type LoadState = "idle" | "loading" | "ready" | "error";

export function IdentitySettingsSection({
  identityService,
  settingsPersona,
  outputStyleRef,
  pluginOutputStyles,
  onOutputStyleRefChange,
}: {
  identityService: IdentitySettingsService;
  /** 设置页里那份 `UserPersona`：用来解释"当前生效值可能来自设置页"（FR-19.25）。 */
  settingsPersona?: { assistantName?: string; userName?: string };
  /** 当前选中的插件人设（FR-19.18）：`<pluginId>:<名字>`；空表示跟随身份文件。 */
  outputStyleRef?: string;
  /** 可选的插件人设（来自已启用插件的组件清单）。 */
  pluginOutputStyles?: readonly {
    readonly id: string;
    readonly name: string;
    readonly pluginName: string;
  }[];
  /** 由外层写入设置并同步进 agent 配置（与 persona 同一条链路）。 */
  onOutputStyleRefChange?: (next: string | undefined) => Promise<void>;
}) {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const confirmDialog = useConfirmDialog();
  const [view, setView] = useState<IdentityView | undefined>(undefined);
  const [draft, setDraft] = useState<IdentityDraft>(() => draftFromIdentityView(undefined));
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [externalChanged, setExternalChanged] = useState(false);

  const dirty = useMemo(() => isIdentityDraftDirty(draft, view), [draft, view]);
  // 监听回调里要读"当前是否有未保存草稿"，但不能把它写进 effect 依赖（否则每次输入都会重订阅）。
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const load = useCallback(async (): Promise<void> => {
    setLoadState("loading");
    try {
      // 先补齐三个文件（验收标准要求它们齐备），再读；已有内容不会被覆盖。
      await identityService.ensureIdentityFiles();
      const next = await identityService.readIdentity();
      setView(next);
      setDraft(draftFromIdentityView(next));
      setExternalChanged(false);
      setLoadState("ready");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
      setLoadState("error");
    }
  }, [identityService]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    // 外部改文件（FR-19.7）：有未保存草稿就只提示，没有就直接重载。
    // 走 RPC 事件通道（不是把回调当参数发出去——那会打崩 host 进程）。
    const subscription = identityService.onIdentityChange(() => {
      setExternalChanged(true);
      if (!dirtyRef.current) void load();
    });
    return () => subscription.dispose();
  }, [identityService, load]);

  const save = useCallback(async (): Promise<void> => {
    const patches = identityPatchesFromDraft(draft, view);
    if (!hasIdentityPatches(patches)) {
      setStatus("saved");
      return;
    }
    setSaving(true);
    setStatus("idle");
    try {
      let next = view;
      if (patches.identity) next = (await identityService.writeIdentity(patches.identity)).view;
      if (patches.soul) next = (await identityService.writeSoul(patches.soul)).view;
      if (patches.user) next = (await identityService.writeUser(patches.user)).view;
      const finalView = next ?? (await identityService.readIdentity());
      setView(finalView);
      setDraft(draftFromIdentityView(finalView));
      setErrorMessage(null);
      setStatus("saved");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
      setStatus("error");
    } finally {
      setSaving(false);
    }
  }, [draft, identityService, view]);

  const openDirectory = useCallback((): void => {
    const directory = view?.directory;
    if (!directory) return;
    void platform.openInEditor("explorer", directory).then(
      (result) => {
        if (!result.success) setNoticeMessage(result.error ?? "打开目录失败");
      },
      (error: unknown) => {
        logger.warn("[identity] 打开身份目录失败", error);
        setNoticeMessage(error instanceof Error ? error.message : String(error));
      },
    );
  }, [platform, view?.directory]);

  const exportIdentity = useCallback((): void => {
    void (async () => {
      const target = await platform.selectDirectory();
      if (!target) return;
      try {
        const result = await identityService.exportIdentity({ targetDirectory: target });
        setNoticeMessage(
          intl.formatMessage(
            { id: "settings.identity.exportDone" },
            { count: String(result.exported.length), directory: target },
          ),
        );
      } catch (error) {
        setNoticeMessage(error instanceof Error ? error.message : String(error));
      }
    })();
  }, [identityService, intl, platform]);

  const importIdentity = useCallback((): void => {
    void (async () => {
      const source = await platform.selectDirectory();
      if (!source) return;
      const confirmed = await confirmDialog({
        confirmLabel: intl.formatMessage({ id: "settings.identity.import" }),
        description: intl.formatMessage(
          { id: "settings.identity.importConfirm" },
          { directory: source },
        ),
        title: intl.formatMessage({ id: "settings.identity.import" }),
      });
      if (!confirmed) return;
      try {
        await identityService.importIdentity({ sourceDirectory: source, mode: "replace" });
        setNoticeMessage(intl.formatMessage({ id: "settings.identity.importDone" }));
        await load();
      } catch (error) {
        setNoticeMessage(error instanceof Error ? error.message : String(error));
      }
    })();
  }, [confirmDialog, identityService, intl, load, platform]);

  const behaviorVisibility = useMemo(
    () => buildBehaviorVisibility(view?.snapshot),
    [view?.snapshot],
  );
  const { dangling: hasDanglingRef, value: selectValue } = resolveOutputStyleSelection({
    ref: outputStyleRef,
    options: pluginOutputStyles ?? [],
  });
  const scanHits = view?.snapshot.scanHits ?? [];
  const effectiveName = view?.snapshot.assistantName;
  const effectiveAddress = view?.snapshot.userAddress ?? "";

  if (loadState === "error") {
    return (
      <div className="min-w-0 space-y-3" data-identity-settings="true">
        <h3 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "settings.identity.title" })}
        </h3>
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3" data-identity-settings="true">
      <div>
        <h3 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "settings.identity.title" })}
        </h3>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.identity.description" })}
        </p>
      </div>

      {loadState === "loading" && !view ? (
        <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <Spinner />
          {intl.formatMessage({ id: "settings.identity.loading" })}
        </div>
      ) : null}

      <SettingsGroupCard>
        <SettingsRow
          label={intl.formatMessage({ id: "settings.identity.effective" })}
          description={intl.formatMessage({ id: "settings.identity.effectiveHint" })}
          control={
            <span className="text-ui-sm text-foreground" data-testid="settings-identity-effective">
              {intl.formatMessage(
                { id: "settings.identity.effectiveValue" },
                {
                  address:
                    effectiveAddress.length > 0
                      ? effectiveAddress
                      : intl.formatMessage({ id: "settings.identity.addressUnset" }),
                  name: effectiveName ?? "",
                  source: intl.formatMessage({
                    id: `settings.identity.source.${view?.snapshot.assistantNameSource ?? "default"}`,
                  }),
                },
              )}
            </span>
          }
        />
        {settingsPersona?.assistantName || settingsPersona?.userName ? (
          <SettingsRow
            label={intl.formatMessage({ id: "settings.identity.settingsOverride" })}
            description={intl.formatMessage({ id: "settings.identity.settingsOverrideHint" })}
            control={<span className="text-ui-sm text-foreground-subtle">—</span>}
          />
        ) : null}
        {onOutputStyleRefChange ? (
          <SettingsRow
            label={intl.formatMessage({ id: "settings.identity.outputStyle" })}
            description={intl.formatMessage(
              { id: "settings.identity.outputStyleHint" },
              { count: String(pluginOutputStyles?.length ?? 0) },
            )}
            detail={
              <div className="space-y-2">
                {hasDanglingRef ? (
                  <p className="text-ui-sm text-foreground-subtle">
                    {intl.formatMessage({ id: "settings.identity.outputStyle.dangling" })}
                  </p>
                ) : null}
                <Select
                  value={toSettingsSelectValue(selectValue)}
                  onValueChange={(value) => {
                    const next = fromSettingsSelectValue(value);
                    void onOutputStyleRefChange(next.length === 0 ? undefined : next);
                  }}
                >
                  <SelectTrigger
                    aria-label={intl.formatMessage({ id: "settings.identity.outputStyle" })}
                    className="w-full max-w-[420px] justify-between"
                    data-testid="settings-identity-output-style"
                    size="lg"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start" className="max-w-[420px]">
                    <SelectItem value={SETTINGS_SELECT_NONE}>
                      {intl.formatMessage({ id: "settings.identity.outputStyle.followSoul" })}
                    </SelectItem>
                    {(pluginOutputStyles ?? []).map((style) => (
                      <SelectItem key={style.id} value={style.id}>
                        {`${style.name} — ${style.pluginName}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            }
            control={<span className="text-ui-sm text-foreground-subtle">—</span>}
          />
        ) : null}
        <IdentityFormRows
          disabled={loadState !== "ready"}
          draft={draft}
          onChange={(next) => {
            setStatus("idle");
            setDraft((previous) => ({ ...previous, ...next }));
          }}
        />
      </SettingsGroupCard>

      <SettingsGroupCard>
        <SettingsRow
          label={intl.formatMessage({ id: "settings.identity.behavior.title" })}
          description={intl.formatMessage({ id: "settings.identity.behavior.description" })}
          detail={<IdentityBehaviorVisibility visibility={behaviorVisibility} />}
          control={<span className="text-ui-sm text-foreground-subtle">SOUL.md</span>}
        />
        {scanHits.length > 0 ? (
          <SettingsRow
            label={intl.formatMessage({ id: "settings.identity.scan.title" })}
            description={intl.formatMessage({ id: "settings.identity.scan.hint" })}
            detail={<IdentityScanWarnings hits={scanHits} />}
            control={<span className="text-ui-sm text-foreground-subtle">—</span>}
          />
        ) : null}
        <SettingsRow
          label={intl.formatMessage({ id: "settings.identity.directory" })}
          description={intl.formatMessage({ id: "settings.identity.directoryHint" })}
          detail={
            <IdentityFileActions
              directory={view?.directory ?? ""}
              disabled={loadState !== "ready"}
              onExport={exportIdentity}
              onImport={importIdentity}
              onOpenDirectory={openDirectory}
            />
          }
          control={<span className="text-ui-sm text-foreground-subtle">—</span>}
        />
      </SettingsGroupCard>

      {externalChanged ? (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            <span>{intl.formatMessage({ id: "settings.identity.externalChanged" })}</span>
          </AlertDescription>
        </Alert>
      ) : null}
      {noticeMessage ? (
        <Alert>
          <AlertDescription>{noticeMessage}</AlertDescription>
        </Alert>
      ) : null}
      {status === "error" && errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <IdentitySaveRow
        dirty={dirty}
        saving={saving}
        status={status}
        onReload={() => void load()}
        onSave={() => void save()}
      />
    </div>
  );
}
