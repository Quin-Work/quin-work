import { useCallback, useMemo } from "react";
import type {
  SkinInputGlowSettings,
  SkinSettings,
  SkinStatusColorSettings,
  SkinZoneKey,
} from "@quin/shared";
import {
  DEFAULT_SKIN_SETTINGS,
  DEFAULT_SKIN_GLOW_SETTINGS,
  DEFAULT_SKIN_STATUS_COLORS,
  skinSettingsSchema,
} from "@quin/shared";
import { SKIN_ZONES, isSkinVideoPath } from "@/skin/skinEngine.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { Slider } from "@/components/ui/slider.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SkinAmbientEdgeCard } from "@/settings/SkinAmbientEdgeCard.js";

/**
 * 外观-「皮肤设置」内容区（挂在界面设置分组之下）。
 *
 * 配置整体写入 AppSettings 的 `skin` 字段；实际应用在根部的 SkinSettingsApplier。
 */

/** "r,g,b" → "#rrggbb"（颜色控件的受控值）。 */
function rgbTripletToHex(triplet: string): string {
  const [r, g, b] = triplet.split(",").map((part) => Number(part.trim()));
  const toHex = (v: number | undefined) =>
    Number.isFinite(v) ? Math.max(0, Math.min(255, v ?? 0)).toString(16).padStart(2, "0") : "00";
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** "#rrggbb" → "r,g,b"。 */
function hexToRgbTriplet(hex: string): string {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `${r},${g},${b}`;
}

export function SkinSettingsSection() {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const { settings, update } = useSettings();

  const merged = useMemo<Required<SkinSettings>>(
    () => ({ ...DEFAULT_SKIN_SETTINGS, ...(settings?.skin ?? {}) }),
    [settings?.skin],
  );

  const patchSkin = useCallback(
    (patch: Partial<SkinSettings>) => {
      void update({ skin: { ...merged, ...patch } }).catch(() => {
        // 设置写失败保持表单原状；具体错误由设置服务侧上报。
      });
    },
    [merged, update],
  );

  const mergedGlow = useMemo<Required<Omit<SkinInputGlowSettings, "userPresets">>>(
    () => ({
      ...DEFAULT_SKIN_GLOW_SETTINGS,
      ...(merged.glow ?? {}),
      states: { ...DEFAULT_SKIN_GLOW_SETTINGS.states, ...(merged.glow?.states ?? {}) },
      night: { ...DEFAULT_SKIN_GLOW_SETTINGS.night, ...(merged.glow?.night ?? {}) },
    }),
    [merged.glow],
  );
  const mergedStatus = useMemo<Required<SkinStatusColorSettings>>(
    () => ({ ...DEFAULT_SKIN_STATUS_COLORS, ...(merged.statusColors ?? {}) }),
    [merged.statusColors],
  );
  const patchGlow = useCallback(
    (patch: Partial<SkinInputGlowSettings>) => patchSkin({ glow: { ...mergedGlow, ...patch } }),
    [mergedGlow, patchSkin],
  );
  const patchStatus = useCallback(
    (patch: Partial<SkinStatusColorSettings>) => patchSkin({ statusColors: { ...mergedStatus, ...patch } }),
    [mergedStatus, patchSkin],
  );
  const exportConfig = useCallback(() => {
    void platform.writeClipboardText?.(JSON.stringify({ skin: merged }, null, 2));
  }, [merged, platform]);
  const importConfig = useCallback(async () => {
    try {
      const raw = await navigator.clipboard.readText();
      const parsed = JSON.parse(raw) as { skin?: unknown };
      const result = skinSettingsSchema.safeParse(parsed.skin ?? parsed);
      if (!result.success) {
        logger.warn("[SkinSettings] 导入配置格式无效");
        return;
      }
      await update({ skin: result.data });
    } catch (error) {
      logger.warn("[SkinSettings] 导入配置失败", error);
    }
  }, [platform, update]);

  const pickWallpaper = useCallback(async () => {
    try {
      const path = await platform.selectFile();
      if (!path) return;
      patchSkin({ wallpaper: path, enabled: true, videoPaused: false });
    } catch (error) {
      logger.warn("[SkinSettings] 选择壁纸失败", error);
    }
  }, [patchSkin, platform]);

  const setZoneOpacity = useCallback(
    (zone: SkinZoneKey, value: number) => {
      patchSkin({ opacities: { ...merged.opacities, [zone]: value } });
    },
    [merged.opacities, patchSkin],
  );

  const isVideo = isSkinVideoPath(merged.wallpaper);

  return (
    <Card data-skin-settings-section="true">
      <CardContent className="flex flex-col gap-5">
        {/* 启用开关 */}
        <div className="flex items-center justify-between gap-3">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.enabled" })}
          </Label>
          <Switch
            checked={merged.enabled}
            onCheckedChange={(next) => patchSkin({ enabled: next === true })}
            aria-label={intl.formatMessage({ id: "skin.enabled" })}
          />
        </div>

        {/* 壁纸 */}
        <div className="flex flex-col gap-2">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.wallpaper" })}
          </Label>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void pickWallpaper()}>
              {intl.formatMessage({ id: "skin.browse" })}
            </Button>
            {merged.wallpaper ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => patchSkin({ wallpaper: "" })}
              >
                {intl.formatMessage({ id: "skin.clear" })}
              </Button>
            ) : null}
            <span className="min-w-0 flex-1 truncate text-ui-sm text-foreground-subtle">
              {merged.wallpaper || intl.formatMessage({ id: "skin.wallpaper.none" })}
            </span>
          </div>
          <SkinSlider
            label={intl.formatMessage({ id: "skin.wallpaperBlur" })}
            min={0}
            max={40}
            step={1}
            value={merged.wallpaperBlur}
            format={(v) => `${v}px`}
            onChange={(v) => patchSkin({ wallpaperBlur: v })}
          />
          {isVideo ? (
            <div className="flex flex-wrap items-center gap-4">
              <SkinSlider
                label={intl.formatMessage({ id: "skin.videoSpeed" })}
                min={0.25}
                max={4}
                step={0.25}
                value={merged.videoSpeed}
                format={(v) => `${v}x`}
                onChange={(v) => patchSkin({ videoSpeed: v })}
              />
              <label className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                <Checkbox
                  checked={merged.videoPaused}
                  onCheckedChange={(next) => patchSkin({ videoPaused: next === true })}
                />
                {intl.formatMessage({ id: "skin.videoPaused" })}
              </label>
            </div>
          ) : null}
        </div>

        {/* 区域透明度 */}
        <div className="flex flex-col gap-2">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.zones" })}
          </Label>
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
            {SKIN_ZONES.map((zone) => (
              <div key={zone.key} data-skin-zone={zone.key}>
                <SkinSlider
                  label={intl.formatMessage({ id: `skin.zone.${zone.key}` })}
                  min={0}
                  max={1}
                  step={0.05}
                  value={merged.opacities[zone.key] ?? 1}
                  format={(v) => Number(v).toFixed(2)}
                  onChange={(v) => setZoneOpacity(zone.key, v)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 毛玻璃 */}
        <SkinSlider
          label={intl.formatMessage({ id: "skin.blurPanel" })}
          min={0}
          max={40}
          step={1}
          value={merged.blurPanel}
          format={(v) => `${v}px`}
          onChange={(v) => patchSkin({ blurPanel: v })}
        />

        {/* 透明区底色：原生颜色选择器（自带吸管/色板/RGB 输入） */}
        <div className="flex flex-col gap-2">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.tint" })}
          </Label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={rgbTripletToHex(merged.tint)}
              onChange={(event) => patchSkin({ tint: hexToRgbTriplet(event.target.value) })}
              className="h-9 w-14 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
              aria-label={intl.formatMessage({ id: "skin.tint" })}
            />
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "skin.tint.hint" })}
            </span>
          </div>
        </div>

        {/* 动态特效 */}
        <div className="flex flex-col gap-2">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.effect" })}
          </Label>
          <Select
            value={merged.effect}
            onValueChange={(next) => patchSkin({ effect: next as SkinSettings["effect"] })}
          >
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{intl.formatMessage({ id: "skin.effect.none" })}</SelectItem>
              <SelectItem value="stars">{intl.formatMessage({ id: "skin.effect.stars" })}</SelectItem>
              <SelectItem value="snow">{intl.formatMessage({ id: "skin.effect.snow" })}</SelectItem>
              <SelectItem value="aurora">{intl.formatMessage({ id: "skin.effect.aurora" })}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 输入框氛围灯 */}
        <SkinAmbientEdgeCard glow={mergedGlow} patchGlow={patchGlow} />

        {/* 状态指示染色 */}
        <div className="flex flex-col gap-2">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.status.title" })}
          </Label>
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
            <label className="flex items-center gap-3">
              <input type="color" value={mergedStatus.error || "#ef4444"} onChange={(e) => patchStatus({ error: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent p-0" />
              <span className="text-ui-sm text-foreground-subtle">{intl.formatMessage({ id: "skin.status.error" })}</span>
            </label>
            <label className="flex items-center gap-3">
              <input type="color" value={mergedStatus.unread || "#339CFF"} onChange={(e) => patchStatus({ unread: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent p-0" />
              <span className="text-ui-sm text-foreground-subtle">{intl.formatMessage({ id: "skin.status.unread" })}</span>
            </label>
            <label className="flex items-center gap-3">
              <input type="color" value={mergedStatus.idle || "#8a8a8a"} onChange={(e) => patchStatus({ idle: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent p-0" />
              <span className="text-ui-sm text-foreground-subtle">{intl.formatMessage({ id: "skin.status.idle" })}</span>
            </label>
            <label className="flex items-center gap-3">
              <input type="color" value={mergedStatus.success || "#34D399"} onChange={(e) => patchStatus({ success: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent p-0" />
              <span className="text-ui-sm text-foreground-subtle">{intl.formatMessage({ id: "skin.status.success" })}</span>
            </label>
          </div>
          <label className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Checkbox checked={mergedStatus.failPulse} onCheckedChange={(next) => patchStatus({ failPulse: next === true })} />
            {intl.formatMessage({ id: "skin.status.failPulse" })}
          </label>
          {mergedStatus.failPulse ? (
            <>
              <SkinSlider label={intl.formatMessage({ id: "skin.status.failSize" })} min={6} max={40} step={1} value={mergedStatus.failSize} format={(v) => `${v}px`} onChange={(v) => patchStatus({ failSize: v })} />
              <SkinSlider label={intl.formatMessage({ id: "skin.status.failOpacity" })} min={0.1} max={0.9} step={0.05} value={mergedStatus.failOpacity} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => patchStatus({ failOpacity: v })} />
            </>
          ) : null}
        </div>

        {/* 配置导入导出 */}
        <div className="flex items-center gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" size="sm" onClick={exportConfig}>
            {intl.formatMessage({ id: "skin.export" })}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void importConfig()}>
            {intl.formatMessage({ id: "skin.import" })}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SkinSlider({
  label,
  min,
  max,
  step,
  value,
  format,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-ui-sm text-foreground-subtle">{label}</span>
      {/* 原生 range 已替换为 ui 库 Slider（radix 标准件）：轨道/已填充/滑块的
       * 深浅色与 hover/focus 态走主题变量，见 components/ui/slider.tsx。 */}
      <Slider
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(values) => {
          const next = values[0];
          if (next !== undefined) onChange(next);
        }}
        aria-label={label || undefined}
        className="min-w-0 flex-1"
      />
      <span className="w-12 shrink-0 text-end text-ui-sm tabular-nums text-foreground-subtle">
        {format(value)}
      </span>
    </div>
  );
}
