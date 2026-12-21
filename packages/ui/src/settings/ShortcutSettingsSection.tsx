/* eslint-disable max-lines -- 快捷键设置页集中处理命令表、录制、冲突与启动器快捷键行。 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Pencil, RotateCcw, Trash2 } from "lucide-react";
import {
  resolveLauncherShortcut,
  SHORTCUT_COMMANDS,
  getDefaultShortcutBindings,
  type ShortcutCommandId,
} from "@quin/shared";
import { Kbd, KbdGroup } from "@/components/ui/kbd.js";
import { Button } from "@/components/ui/button.js";
import { toast } from "@/components/ui/toast.js";
import { useConfirmDialogStore } from "@/store/confirmDialogStore.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import {
  buildShortcutOverridesAfterAppend,
  buildShortcutOverridesAfterSteal,
  buildShortcutOverridesWithBindingAt,
  checkShortcutBindingConflict,
  isSamePhysicalBinding,
} from "@/shortcuts/conflicts.js";
import { formatShortcutBindingLabel, formatShortcutBindingLabelParts } from "@/shortcuts/label.js";
import {
  resolveEffectiveShortcutBindings,
  setShortcutRecordingActive,
} from "@/shortcuts/bindings.js";
import { ShortcutBindingRow, type RecordingState } from "./ShortcutBindingRow.js";
import { LauncherHotkeyStatusNotice } from "./LauncherHotkeyStatusNotice.js";
import { ShortcutSearchBar } from "./ShortcutSearchBar.js";
import { useShortcutKeySearch } from "./useShortcutKeySearch.js";
import { useShortcutRecording } from "./useShortcutRecording.js";

/**
 * 快捷键设置分区：命令表只读展示 + 键盘录入 + 冲突处理。
 * 只读写 shortcutBindings 覆盖数据，键位语义（匹配/录制/冲突/抢绑）全部经 shortcuts 内核。
 * 系统保留键直接拒绝；app 内命令占用提示占用者并支持二次确认抢绑。
 * 单行多绑定：一个命令一行，多组键帽在键位列纵向排列；每条可替换/删除，
 * 命令级「+」追加；同命令物理等价重复在录制入口拒绝。
 */
function launcherShortcutParts(value: string): string[] {
  if (value === "AltRight") return ["Alt", "Right"];
  if (value === "AltLeft") return ["Alt", "Left"];
  return formatShortcutBindingLabelParts(value);
}

export function ShortcutSettingsSection({ isDesktop = false }: { isDesktop?: boolean }) {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const platform = usePlatform();
  const [query, setQuery] = useState("");
  const [recording, setRecording] = useState<RecordingState | null>(null);
  const [launcherRecording, setLauncherRecording] = useState(false);
  const [launcherPreview, setLauncherPreview] = useState<string | null>(null);
  const keySearch = useShortcutKeySearch();
  const savingRef = useRef(false);

  const overrides = settings?.shortcutBindings;
  const effective = useMemo(() => resolveEffectiveShortcutBindings(overrides), [overrides]);
  const commandLabel = useCallback(
    (commandId: ShortcutCommandId) =>
      intl.formatMessage({ id: `settings.shortcuts.command.${commandId}` }),
    [intl],
  );

  const visibleCommands = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    // 取局部变量：some 回调闭包里 TS 无法保持 keySearch.binding 的非空收窄
    const keyBinding = keySearch.binding;
    return SHORTCUT_COMMANDS.filter((entry) => {
      // 这些快捷键保留注册和冲突检测，但不在用户可见列表中展示。
      if (
        entry.id === "openOnboarding" ||
        entry.id === "toggleInterfaceMode" ||
        entry.id === "voiceDictationToggle"
      ) {
        return false;
      }
      const matchesText =
        !keyword ||
        entry.id.toLowerCase().includes(keyword) ||
        commandLabel(entry.id).toLowerCase().includes(keyword);
      // 按键过滤走冲突检测的物理等价口径（win 的 Ctrl+m ≡ CmdOrCtrl+m），
      // 与「这组键占了谁」的冲突提示看到的是同一张表。
      const matchesKey =
        keyBinding === null ||
        (effective[entry.id] ?? []).some((binding) => isSamePhysicalBinding(binding, keyBinding));
      return matchesText && matchesKey;
    });
  }, [commandLabel, effective, keySearch.binding, query]);

  const persistBindings = useCallback(
    async (next: Record<string, string[]>) => {
      if (savingRef.current) {
        return;
      }
      savingRef.current = true;
      try {
        await update({ shortcutBindings: next });
      } catch (error) {
        logger.error("[shortcuts] 保存快捷键绑定失败", { error: String(error) });
      } finally {
        savingRef.current = false;
      }
    },
    [update],
  );

  /** 追加一条（占位行录第一条也走这里：生效列表为空时等价于写入第一条）。 */
  const appendBinding = useCallback(
    (commandId: ShortcutCommandId, binding: string) => {
      void persistBindings(buildShortcutOverridesAfterAppend(overrides, commandId, binding));
    },
    [overrides, persistBindings],
  );

  /** 替换生效列表第 bindingIndex 条（覆盖整组替换语义，须写完整生效列表）。 */
  const replaceBindingAt = useCallback(
    (commandId: ShortcutCommandId, bindingIndex: number, binding: string) => {
      void persistBindings(
        buildShortcutOverridesWithBindingAt(overrides, commandId, bindingIndex, binding),
      );
    },
    [overrides, persistBindings],
  );

  /**
   * 二次确认后的抢绑：目标命令按录制时的行级语义写入新键（replace 指定条 / 未分配录
   * 第一条 → append），并从占用命令移除冲突键。抢绑只改变冲突处理方式，不改变用户
   * 原本选择的行级操作（多绑定命令抢绑不得静默删除其余绑定）。
   */
  const stealBinding = useCallback(
    (commandId: ShortcutCommandId, binding: string) => {
      const next = buildShortcutOverridesAfterSteal(overrides, commandId, binding, {
        mode: recording?.mode,
        bindingIndex: recording?.bindingIndex,
      });
      void persistBindings(next);
    },
    [overrides, persistBindings, recording],
  );

  /** 操作列垃圾桶「清除」= 清空该命令全部绑定 = 未分配：覆盖写显式空数组，不回退默认
   * （含 menu 通道 accelerator 摘除）。与录制态 Backspace 的「恢复默认」是两个语义。 */
  const clearAllBindings = useCallback(
    (commandId: ShortcutCommandId) => {
      void persistBindings({ ...overrides, [commandId]: [] });
    },
    [overrides, persistBindings],
  );

  /**
   * 录制态 Backspace「恢复默认」= 删除覆盖条目。默认键被同作用域其他命令占用
   * （含物理等价，如 win 的 Ctrl+m ≡ CmdOrCtrl+m）时提示冲突且不落盘——恢复默认与录制
   * 是同一不变量（一键一命令）的两个入口；按用户口径只提示不自动清占用方。
   */
  const clearBinding = useCallback(
    (commandId: ShortcutCommandId) => {
      if (overrides?.[commandId] === undefined) {
        return;
      }
      const defaultBinding = getDefaultShortcutBindings(commandId)[0];
      if (defaultBinding) {
        const conflict = checkShortcutBindingConflict(commandId, defaultBinding, overrides, {
          menuChannelReserved: !isDesktop,
        });
        if (conflict?.kind === "occupied" && conflict.ownerCommandId) {
          toast(
            intl.formatMessage(
              { id: "settings.shortcuts.clearConflict" },
              { command: commandLabel(conflict.ownerCommandId) },
            ),
          );
          return;
        }
      }
      const next = { ...overrides };
      delete next[commandId];
      void persistBindings(next);
    },
    [overrides, persistBindings, isDesktop, intl, commandLabel],
  );

  // 「全部恢复默认」是破坏性操作（清空全部自定义键位覆盖），复用全局确认弹窗（Promise 式）防一键误触
  const requestConfirmation = useConfirmDialogStore((state) => state.requestConfirmation);
  const resetAll = useCallback(async () => {
    if (!overrides || Object.keys(overrides).length === 0) {
      return;
    }
    const confirmed = await requestConfirmation({
      title: intl.formatMessage({ id: "settings.shortcuts.resetAllConfirmTitle" }),
      description: intl.formatMessage({ id: "settings.shortcuts.resetAllConfirmDescription" }),
    });
    if (confirmed) {
      void persistBindings({});
    }
  }, [overrides, persistBindings, requestConfirmation, intl]);

  // 录制态抑制：录制监听注册晚于 useAppKeyboard 的 capture 监听（同阶段先注册先执行），
  // 不抑制的话录制按下的组合会先触发原命令，改键永远不成功。
  // renderer 通道靠内核标记短路 useAppKeyboard；menu 通道靠 main 摘除菜单 accelerator
  // （macOS 系统菜单先于 renderer 吃键，preventDefault 拦不住）。
  // 按键搜索武装态复用同一套键盘独占（同样是显式意图下捕获组合键，不触发命令）。
  const keyboardExclusive = recording !== null || keySearch.armed;
  useEffect(() => {
    if (!keyboardExclusive) {
      return;
    }
    setShortcutRecordingActive(true);
    platform.setShortcutRecordingActive?.(true);
    return () => {
      setShortcutRecordingActive(false);
      platform.setShortcutRecordingActive?.(false);
    };
  }, [keyboardExclusive, platform]);

  useShortcutRecording({
    recording,
    setRecording,
    effective,
    overrides,
    isDesktop,
    clearBinding,
    appendBinding,
    replaceBindingAt,
  });

  // 启动器唤起快捷键：与其他命令相同的「点击铅笔/键帽 → 录制」交互（支持右键 Alt 单键）。
  useEffect(() => {
    if (!launcherRecording) return;
    const handler = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") {
        setLauncherRecording(false);
        setLauncherPreview(null);
        return;
      }
      if (event.key === "Backspace") {
        void update({ launcherShortcut: "" });
        setLauncherRecording(false);
        setLauncherPreview(null);
        return;
      }
      const isModifierKey =
        event.key === "Control" || event.key === "Shift" || event.key === "Alt" || event.key === "Meta";
      if (isModifierKey) {
        if (
          (event.code === "AltRight" || event.code === "AltLeft") &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.metaKey
        ) {
          void update({ launcherShortcut: event.code });
          setLauncherRecording(false);
          setLauncherPreview(null);
          return;
        }
        const mods: string[] = [];
        if (event.ctrlKey) mods.push("Control");
        if (event.altKey) mods.push("Alt");
        if (event.shiftKey) mods.push("Shift");
        if (event.metaKey) mods.push("Super");
        setLauncherPreview(mods.join("+") || event.key);
        return;
      }
      const modifiers: string[] = [];
      if (event.ctrlKey) modifiers.push("Control");
      if (event.altKey) modifiers.push("Alt");
      if (event.shiftKey) modifiers.push("Shift");
      if (event.metaKey) modifiers.push("Super");
      if (modifiers.length === 0) return;
      let key = event.key === " " ? "Space" : event.key.length === 1 ? event.key.toUpperCase() : event.key;
      if (key === "+") key = "Plus";
      void update({ launcherShortcut: [...modifiers, key].join("+") });
      setLauncherRecording(false);
      setLauncherPreview(null);
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [launcherRecording, update]);

  const recordingCommandId = recording?.commandId ?? null;
  const isLinuxPlatform =
    typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("linux");
  const launcherShortcut = resolveLauncherShortcut(
    settings?.launcherShortcut,
    isLinuxPlatform ? "linux" : "darwin",
  );

  return (
    <div className="space-y-4" data-testid="settings-shortcuts-section">
      <ShortcutSearchBar
        query={query}
        onQueryChange={setQuery}
        keySearch={keySearch}
        // 与行内录制互斥：武装前取消进行中的录制，两套 window capture 监听不并存
        onArmKeySearch={() => setRecording(null)}
        actions={
          <Button
            variant="outline"
            onClick={resetAll}
            disabled={!overrides || Object.keys(overrides).length === 0}
            data-testid="settings-shortcut-reset-all"
          >
            <RotateCcw className="me-2 size-4" />
            {intl.formatMessage({ id: "settings.shortcuts.resetAll" })}
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_80px_72px] bg-surface px-4 py-3 text-ui-sm text-foreground-subtle">
          <span>{intl.formatMessage({ id: "settings.shortcuts.columnHeaderCommand" })}</span>
          <span>{intl.formatMessage({ id: "settings.shortcuts.columnHeaderBinding" })}</span>
          <span>{intl.formatMessage({ id: "settings.shortcuts.columnHeaderScope" })}</span>
          <span>{intl.formatMessage({ id: "settings.shortcuts.columnHeaderActions" })}</span>
        </div>
        {visibleCommands.map((entry) => (
          <ShortcutBindingRow
            key={entry.id}
            entry={entry}
            commandLabel={commandLabel(entry.id)}
            bindings={effective[entry.id] ?? []}
            isOverridden={overrides?.[entry.id] !== undefined}
            isRecording={recordingCommandId === entry.id}
            recording={recording}
            menuChannelUnavailable={entry.channel === "menu" && !isDesktop}
            onRecord={(bindingIndex) => {
              // 行内录制与按键搜索武装态互斥：两套 window capture 监听并存会互相吞键
              keySearch.disarm();
              setRecording({
                commandId: entry.id,
                mode: "replace",
                bindingIndex,
                preview: null,
                error: null,
                conflictBinding: null,
              });
            }}
            onSteal={(binding) => {
              stealBinding(entry.id, binding);
              setRecording(null);
            }}
            onClearAll={() => clearAllBindings(entry.id)}
          />
        ))}
        <div
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_80px_72px] items-center border-t border-border px-4 py-3 text-ui-base"
          data-testid="settings-shortcut-row-launcher"
        >
          <span className="flex min-w-0 items-center">
            <span className="truncate">{intl.formatMessage({ id: "settings.launcher.shortcut" })}</span>
          </span>
          <span className="flex min-w-0 flex-col items-start gap-1.5">
            {launcherRecording ? (
              <span className="flex min-w-0 flex-col gap-1">
                <span className="flex items-center gap-2">
                  <Keyboard className="size-4 text-foreground-subtle" />
                  <kbd
                    ref={(el) => {
                      el?.focus();
                    }}
                    tabIndex={-1}
                    className="w-fit rounded-md bg-surface px-2 py-1 font-mono text-ui-sm outline-none"
                  >
                    {launcherPreview ?? intl.formatMessage({ id: "settings.shortcuts.recording" })}
                  </kbd>
                </span>
                <span className="text-ui-xs text-foreground-subtlest">
                  {intl.formatMessage({ id: "settings.shortcuts.recordingHint" })}
                </span>
              </span>
            ) : launcherShortcut ? (
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="w-fit rounded-lg px-0 py-1 text-start focus-visible:outline-2 focus-visible:outline-offset-4"
                  aria-label={intl.formatMessage(
                    { id: "settings.shortcuts.rebindAria" },
                    { command: intl.formatMessage({ id: "settings.launcher.shortcut" }) },
                  )}
                  data-testid="settings-shortcut-bind-launcher"
                  onClick={() => {
                    keySearch.disarm();
                    setRecording(null);
                    setLauncherPreview(null);
                    setLauncherRecording(true);
                  }}
                >
                  <KbdGroup>
                    {launcherShortcutParts(launcherShortcut).map((part, partIndex) => (
                      <Kbd key={part + "-" + partIndex}>{part}</Kbd>
                    ))}
                  </KbdGroup>
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={intl.formatMessage(
                    { id: "settings.shortcuts.rebindAria" },
                    { command: intl.formatMessage({ id: "settings.launcher.shortcut" }) },
                  )}
                  data-testid="settings-shortcut-edit-launcher"
                  onClick={() => {
                    keySearch.disarm();
                    setRecording(null);
                    setLauncherPreview(null);
                    setLauncherRecording(true);
                  }}
                >
                  <Pencil className="size-3.5" />
                </Button>
              </span>
            ) : (
              <button
                type="button"
                className="w-fit rounded-lg px-0 py-1 text-start focus-visible:outline-2 focus-visible:outline-offset-4"
                aria-label={intl.formatMessage(
                  { id: "settings.shortcuts.rebindAria" },
                  { command: intl.formatMessage({ id: "settings.launcher.shortcut" }) },
                )}
                data-testid="settings-shortcut-bind-launcher-unassigned"
                onClick={() => {
                  keySearch.disarm();
                  setRecording(null);
                  setLauncherPreview(null);
                  setLauncherRecording(true);
                }}
              >
                <Kbd>{intl.formatMessage({ id: "settings.shortcuts.notSet" })}</Kbd>
              </button>
            )}
          </span>
          <span className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.shortcuts.scopeGlobal" })}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={intl.formatMessage(
              { id: "settings.shortcuts.clearAria" },
              { command: intl.formatMessage({ id: "settings.launcher.shortcut" }) },
            )}
            disabled={launcherShortcut.length === 0}
            onClick={() => void update({ launcherShortcut: "" })}
            data-testid="settings-shortcut-clear-launcher"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
        {launcherShortcut.length > 0 ? (
          <LauncherHotkeyStatusNotice className="border-t border-border px-4 py-3" />
        ) : null}
        {visibleCommands.length === 0 ? (
          <div
            className="border-t border-border px-4 py-8 text-center text-ui-sm text-foreground-subtle"
            data-testid="settings-shortcut-search-empty"
          >
            {keySearch.binding !== null
              ? intl.formatMessage(
                  { id: "settings.shortcuts.keySearchEmpty" },
                  { keys: formatShortcutBindingLabel(keySearch.binding) },
                )
              : intl.formatMessage({ id: "settings.shortcuts.searchEmpty" })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
