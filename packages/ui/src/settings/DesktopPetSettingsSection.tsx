import { useEffect, useState } from "react";
import type { DesktopPetAvailability } from "@quin/shared";
import { Switch } from "@/components/ui/switch.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

/**
 * 设置页「桌面宠物」分节。
 *
 * 只负责「显示桌面宠物」这一个持久化开关：开关写入 `desktopPetEnabled`，
 * 主进程监听设置变化后显示/隐藏宠物窗口。
 *
 * 可用性来自 `platform.desktopPet.getState()`：Web / 手机端没有该桥，
 * 或本次会话宠物被临时关闭（sessionDisabled）时，开关置灰并提示「本次会话不可用」，
 * 避免用户点了没反应。
 */
export function DesktopPetSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const platform = usePlatform();
  const desktopPet = platform.desktopPet;
  const [availability, setAvailability] = useState<DesktopPetAvailability | null>(null);
  const [probeFailed, setProbeFailed] = useState(false);

  useEffect(() => {
    if (!desktopPet) {
      return;
    }
    let active = true;
    // 探测函数同时用于首次挂载与 main 的状态变化通知：
    // 异常停用（崩溃/素材错误）、Wayland 能力不足、开关变化后都要即时刷新置灰态。
    const probe = () => {
      void desktopPet
        .getState()
        .then((next) => {
          if (active) {
            setAvailability(next);
          }
        })
        .catch((error) => {
          logger.warn("[desktop-pet] 读取宠物窗口状态失败", error);
          if (active) {
            setProbeFailed(true);
          }
        });
    };
    probe();
    const dispose = desktopPet.onStateChanged?.(probe) ?? (() => {});
    return () => {
      active = false;
      dispose();
    };
  }, [desktopPet]);

  const enabled = settings?.desktopPetEnabled ?? true;
  const unavailable =
    !desktopPet ||
    probeFailed ||
    availability?.supported === false ||
    availability?.sessionDisabled === true;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-ui-lg font-medium text-foreground">
          {intl.formatMessage({ id: "settings.desktopPet.title" })}
        </h3>
        <p className="mt-1 text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "settings.desktopPet.description" })}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-lg border border-input-border p-4">
        <div className="min-w-0">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.desktopPet.show" })}
          </div>
          <div className="mt-0.5 text-ui-sm text-foreground-subtle">
            {unavailable
              ? intl.formatMessage({ id: "settings.desktopPet.unavailable" })
              : intl.formatMessage({ id: "settings.desktopPet.showDescription" })}
          </div>
        </div>
        <Switch
          checked={enabled}
          disabled={unavailable}
          onCheckedChange={(checked) => {
            void update({ desktopPetEnabled: checked }).catch((error) => {
              logger.warn("[desktop-pet] 保存显示开关失败", error);
            });
          }}
          aria-label={intl.formatMessage({ id: "settings.desktopPet.show" })}
        />
      </div>
    </div>
  );
}
