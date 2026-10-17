import { useCallback } from "react";
import type { SkinInputGlowSettings } from "@quin/shared";
import { SKIN_GLOW_PALETTES } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { SkinAmbientEdgeStates } from "@/settings/SkinAmbientEdgeStates.js";
import { SkinSlider } from "@/settings/SkinSettingsSection.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useMemo, useState } from "react";

/**
 * 输入框氛围灯（Ambient Edge）设置卡片。
 *
 * 模式一键预设（Lounge/Aurora/Reactive）+ 8 组配色 + 2-6 色标自定义；滑杆组为
 * 周期/亮度/光轨宽度/光晕扩散与强度/灯头位置；「配置…」展开状态反馈、夜间降亮
 * 与我的预设（SkinAmbientEdgeStates）。引擎遵循系统 prefers-reduced-motion。
 */
export function SkinAmbientEdgeCard({
  glow,
  patchGlow,
}: {
  glow: Required<Omit<SkinInputGlowSettings, "userPresets">> & {
    userPresets?: SkinInputGlowSettings["userPresets"];
  };
  patchGlow: (patch: Partial<SkinInputGlowSettings>) => void;
}) {
  const { intl } = useQuinIntl();
  const [expanded, setExpanded] = useState(false);
  const presets = useMemo(() => Object.keys(glow.userPresets ?? {}), [glow.userPresets]);

  const applyMode = useCallback(
    (mode: SkinInputGlowSettings["mode"]) => {
      if (mode === "lounge") {
        patchGlow({ mode, colors: ["#38D9E8", "#5B8CFF", "#A78BFA"], period: 10, brightness: 18, hueCycle: false });
      } else if (mode === "aurora") {
        patchGlow({ mode, colors: ["#34D399", "#22D3EE", "#818CF8"], period: 10, brightness: 18, hueCycle: true, hueRange: 90 });
      } else if (mode === "reactive") {
        patchGlow({ mode, colors: ["#38D9E8", "#5B8CFF", "#A78BFA"], period: 22, brightness: 10, hueCycle: false });
      } else {
        patchGlow({ mode });
      }
    },
    [patchGlow],
  );

  const setColors = useCallback(
    (colors: string[]) => patchGlow({ colors, mode: "custom" }),
    [patchGlow],
  );

  return (
    <Card data-skin-ambient-edge="true">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Label className="text-ui-base font-medium text-foreground">
            {intl.formatMessage({ id: "skin.glow.title" })}
          </Label>
          <Switch
            checked={glow.enabled}
            onCheckedChange={(next) => patchGlow({ enabled: next === true })}
            aria-label={intl.formatMessage({ id: "skin.glow.title" })}
          />
        </div>

        {glow.enabled ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={glow.mode} onValueChange={(next) => applyMode(next as SkinInputGlowSettings["mode"])}>
                <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lounge">{intl.formatMessage({ id: "skin.glow.mode.lounge" })}</SelectItem>
                  <SelectItem value="aurora">{intl.formatMessage({ id: "skin.glow.mode.aurora" })}</SelectItem>
                  <SelectItem value="reactive">{intl.formatMessage({ id: "skin.glow.mode.reactive" })}</SelectItem>
                  <SelectItem value="custom">{intl.formatMessage({ id: "skin.glow.mode.custom" })}</SelectItem>
                </SelectContent>
              </Select>
              {SKIN_GLOW_PALETTES.map((palette) => (
                <button
                  key={palette.name}
                  type="button"
                  title={palette.name}
                  onClick={() => setColors([...palette.colors])}
                  className="flex h-6 w-10 overflow-hidden rounded border border-border transition-colors hover:border-border-hover"
                >
                  {palette.colors.map((color) => (
                    <span key={color} className="h-full flex-1" style={{ background: color }} />
                  ))}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "skin.glow.stops" })}
              </span>
              {(glow.colors ?? []).map((color, index) => (
                <input
                  key={`${color}-${index}`}
                  type="color"
                  value={color}
                  onChange={(event) => {
                    const colors = [...(glow.colors ?? [])];
                    colors[index] = event.target.value;
                    setColors(colors);
                  }}
                  className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent p-0"
                  aria-label={`${intl.formatMessage({ id: "skin.glow.stops" })} ${index + 1}`}
                />
              ))}
              {(glow.colors?.length ?? 0) < 6 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setColors([...(glow.colors ?? []), (glow.colors ?? []).at(-1) ?? "#38D9E8"])}>
                  +
                </Button>
              ) : null}
              {(glow.colors?.length ?? 0) > 2 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setColors((glow.colors ?? []).slice(0, -1))}>
                  −
                </Button>
              ) : null}
            </div>

            <SkinSlider label={intl.formatMessage({ id: "skin.glow.period" })} min={2} max={60} step={1} value={glow.period} format={(v) => `${v}s`} onChange={(v) => patchGlow({ period: v })} />
            <SkinSlider label={intl.formatMessage({ id: "skin.glow.brightness" })} min={0} max={100} step={1} value={glow.brightness} format={(v) => `${v}`} onChange={(v) => patchGlow({ brightness: v })} />
            <SkinSlider label={intl.formatMessage({ id: "skin.glow.trackWidth" })} min={0.5} max={8} step={0.5} value={glow.trackWidth} format={(v) => `${v}px`} onChange={(v) => patchGlow({ trackWidth: v })} />
            <SkinSlider label={intl.formatMessage({ id: "skin.glow.glowBlur" })} min={0} max={40} step={1} value={glow.glowBlur} format={(v) => `${v}px`} onChange={(v) => patchGlow({ glowBlur: v })} />
            <SkinSlider label={intl.formatMessage({ id: "skin.glow.glowOpacity" })} min={0} max={100} step={1} value={glow.glowOpacity} format={(v) => `${v}`} onChange={(v) => patchGlow({ glowOpacity: v })} />
            <SkinSlider label={intl.formatMessage({ id: "skin.glow.hotspot" })} min={0} max={80} step={1} value={glow.hotspotPct} format={(v) => `${v}%`} onChange={(v) => patchGlow({ hotspotPct: v })} />

            <div className="grid gap-2 md:grid-cols-2">
              <label className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                <Checkbox checked={glow.cometMode} onCheckedChange={(next) => patchGlow({ cometMode: next === true })} />
                {intl.formatMessage({ id: "skin.glow.comet" })}
              </label>
              <label className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                <Checkbox checked={glow.hueCycle} onCheckedChange={(next) => patchGlow({ hueCycle: next === true })} />
                {intl.formatMessage({ id: "skin.glow.hueCycle" })}
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Label className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "skin.glow.direction" })}
              </Label>
              <Select value={glow.direction} onValueChange={(next) => patchGlow({ direction: next as SkinInputGlowSettings["direction"] })}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cw">{intl.formatMessage({ id: "skin.glow.direction.cw" })}</SelectItem>
                  <SelectItem value="ccw">{intl.formatMessage({ id: "skin.glow.direction.ccw" })}</SelectItem>
                  <SelectItem value="alt">{intl.formatMessage({ id: "skin.glow.direction.alt" })}</SelectItem>
                </SelectContent>
              </Select>
              <Label className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "skin.glow.easing" })}
              </Label>
              <Select value={glow.easing} onValueChange={(next) => patchGlow({ easing: next })}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ease-in-out">ease-in-out</SelectItem>
                  <SelectItem value="ease">ease</SelectItem>
                  <SelectItem value="ease-out">ease-out</SelectItem>
                  <SelectItem value="linear">linear</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setExpanded(!expanded)}>
              {expanded ? intl.formatMessage({ id: "skin.glow.collapse" }) : intl.formatMessage({ id: "skin.glow.configure" })}
            </Button>

            {expanded ? <SkinAmbientEdgeStates glow={glow} patchGlow={patchGlow} /> : null}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
