import { useCallback } from "react";
import { Switch } from "@/components/ui/switch.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { LauncherHotkeyStatusNotice } from "@/settings/LauncherHotkeyStatusNotice.js";

/** 设置页「启动器」：总开关、提示音总开关、拖动截图开关（唤起快捷键已移至快捷键设置页）。 */
export function LauncherSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );
  const enabled = settings?.launcherEnabled !== false;
  const soundEnabled = settings?.promptSoundEnabled !== false;
  const dragCaptureEnabled = settings?.launcherDragCaptureEnabled !== false;

  return (
    <SettingsGroupCard>
      <LauncherHotkeyStatusNotice className="border-b border-border px-4 py-3" />
      <SettingsRow
        label={label("settings.launcher.enabled")}
        description={label("settings.launcher.enabledHint")}
        control={
          <Switch
            checked={enabled}
            aria-label={label("settings.launcher.enabled")}
            onCheckedChange={(checked) => void update({ launcherEnabled: checked === true })}
          />
        }
      />
      <SettingsRow
        label={label("settings.launcher.sound")}
        description={label("settings.launcher.soundHint")}
        control={
          <Switch
            checked={soundEnabled}
            aria-label={label("settings.launcher.sound")}
            onCheckedChange={(checked) => void update({ promptSoundEnabled: checked === true })}
          />
        }
      />
      <SettingsRow
        label={label("settings.launcher.captureNote")}
        description={label("settings.launcher.captureNoteHint")}
        control={
          <Switch
            checked={dragCaptureEnabled}
            aria-label={label("settings.launcher.captureNote")}
            onCheckedChange={(checked) =>
              void update({ launcherDragCaptureEnabled: checked === true })
            }
          />
        }
      />
    </SettingsGroupCard>
  );
}
