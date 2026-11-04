import { useEffect, useRef, useState } from "react";
import {
  DESKTOP_PET_PERCENT_MAX,
  DESKTOP_PET_PERCENT_MIN,
  DESKTOP_PET_SCALE_DEFAULT,
  desktopPetPercentToScale,
  desktopPetScaleToPercent,
  type DesktopPetAvailability,
} from "@quin/shared";
import { Slider } from "@/components/ui/slider.js";
import { Switch } from "@/components/ui/switch.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

/** 滑块步长：百分比刻度按 5% 递增（倍率步长 0.05）。 */
const SCALE_PERCENT_STEP = 5;
/** 拖动滑块时先本地即时反馈，停顿约 200ms 再落盘，避免高频写设置。 */
const SCALE_PERSIST_DEBOUNCE_MS = 200;

/**
 * 设置页「桌面宠物」分节。
 *
 * 负责三个持久化偏好：
 * - 「显示桌面宠物」开关写入 `desktopPetEnabled`，主进程监听后显示/隐藏宠物窗口；
 * - 「宠物大小」滑块写入 `desktopPetScale`（2/3~4/3），主进程节流后按新倍率重排窗口；
 * - 「允许宠物四处走动」开关写入 `desktopPetWalkEnabled`，关闭后主进程拒绝走动请求。
 *
 * 滑块显示百分比：75% = 当前基准大小（倍率 1.0，默认值，位于中点），
 * 50% = 2/3 倍，100% = 4/3 倍；两端围绕默认值对称。
 *
 * 可用性来自 `platform.desktopPet.getState()`：Web / 手机端没有该桥，
 * 或本次会话宠物被临时关闭（sessionDisabled）时，控件置灰并提示「本次会话不可用」，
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
  const walkEnabled = settings?.desktopPetWalkEnabled ?? true;
  const savedScale = settings?.desktopPetScale ?? DESKTOP_PET_SCALE_DEFAULT;
  // 滑块以整数百分比呈现；本地草稿保证拖动时即时反馈，落盘后由设置快照回填校准。
  const savedPercent = Math.round(desktopPetScaleToPercent(savedScale));
  const [scalePercent, setScalePercent] = useState(() => savedPercent);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // 其它窗口改动设置或写盘回读后对齐滑块；防抖等待期间快照未变，不会打断拖动。
    setScalePercent(savedPercent);
  }, [savedPercent]);

  useEffect(() => {
    return () => {
      if (persistTimerRef.current !== null) {
        clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, []);

  const unavailable =
    !desktopPet ||
    probeFailed ||
    availability?.supported === false ||
    availability?.sessionDisabled === true;

  const persistScale = (percent: number) => {
    if (persistTimerRef.current !== null) {
      clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = setTimeout(() => {
      persistTimerRef.current = null;
      void update({ desktopPetScale: desktopPetPercentToScale(percent) }).catch((error) => {
        logger.warn("[desktop-pet] 保存宠物大小失败", error);
      });
    }, SCALE_PERSIST_DEBOUNCE_MS);
  };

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
      {/* 与上方开关卡片同一行式布局：左侧标题与说明，右侧数值 + 滑块。 */}
      <div className="flex items-center justify-between gap-4 rounded-lg border border-input-border p-4">
        <div className="min-w-0">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.desktopPet.size" })}
          </div>
          <div className="mt-0.5 text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "settings.desktopPet.sizeDescription" })}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="w-10 text-right text-ui-sm tabular-nums text-foreground-subtle">
            {intl.formatMessage(
              { id: "settings.desktopPet.sizeValue" },
              { value: scalePercent },
            )}
          </span>
          <Slider
            className="w-40"
            min={DESKTOP_PET_PERCENT_MIN}
            max={DESKTOP_PET_PERCENT_MAX}
            step={SCALE_PERCENT_STEP}
            value={[scalePercent]}
            disabled={unavailable}
            onValueChange={(values) => {
              const next = values[0];
              if (next === undefined) return;
              setScalePercent(next);
              persistScale(next);
            }}
            aria-label={intl.formatMessage({ id: "settings.desktopPet.size" })}
          />
        </div>
      </div>
      {/* 与上方卡片同一行式布局：关闭后宠物停在当前位置，不再自动走动。 */}
      <div className="flex items-center justify-between gap-4 rounded-lg border border-input-border p-4">
        <div className="min-w-0">
          <div className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "settings.desktopPet.walkEnabled" })}
          </div>
          <div className="mt-0.5 text-ui-sm text-foreground-subtle">
            {unavailable
              ? intl.formatMessage({ id: "settings.desktopPet.unavailable" })
              : intl.formatMessage({ id: "settings.desktopPet.walkEnabledDescription" })}
          </div>
        </div>
        <Switch
          checked={walkEnabled}
          disabled={unavailable}
          onCheckedChange={(checked) => {
            void update({ desktopPetWalkEnabled: checked }).catch((error) => {
              logger.warn("[desktop-pet] 保存走动开关失败", error);
            });
          }}
          aria-label={intl.formatMessage({ id: "settings.desktopPet.walkEnabled" })}
        />
      </div>
    </div>
  );
}
