import { useCallback, useMemo, useState } from "react";
import type { SkinInputGlowSettings } from "@quin/shared";
import { previewGlowState } from "@/skin/skinGlowEngine.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { Button } from "@/components/ui/button.js";
import { SkinSlider } from "@/settings/SkinSettingsSection.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

const STATE_ROWS = [
  { key: "focus", label: "skin.glow.state.focus", kind: "boost" },
  { key: "typing", label: "skin.glow.state.typing", kind: "speedup" },
  { key: "blur", label: "skin.glow.state.blur", kind: "dim" },
  { key: "send", label: "skin.glow.state.send", kind: "color-dur" },
  { key: "working", label: "skin.glow.state.working", kind: "working" },
  { key: "done", label: "skin.glow.state.done", kind: "color-dur" },
  { key: "error", label: "skin.glow.state.error", kind: "pulses" },
] as const;

type StateKey = (typeof STATE_ROWS)[number]["key"];

/** 氛围灯「配置…」展开区：状态反馈 + 夜间降亮 + 我的预设。 */
export function SkinAmbientEdgeStates({
  glow,
  patchGlow,
}: {
  glow: Required<Omit<SkinInputGlowSettings, "userPresets">> & {
    userPresets?: SkinInputGlowSettings["userPresets"];
  };
  patchGlow: (patch: Partial<SkinInputGlowSettings>) => void;
}) {
  const { intl } = useQuinIntl();
  const [presetName, setPresetName] = useState("");
  const presets = useMemo(() => Object.keys(glow.userPresets ?? {}), [glow.userPresets]);

  const patchState = useCallback(
    (key: StateKey, patch: Record<string, unknown>) => {
      patchGlow({ states: { ...glow.states, [key]: { ...glow.states[key], ...patch } } });
    },
    [glow.states, patchGlow],
  );

  const savePreset = useCallback(() => {
    const name = presetName.trim();
    if (!name || presets.length >= 5) return;
    patchGlow({
      userPresets: { ...(glow.userPresets ?? {}), [name]: { ...glow, userPresets: undefined } },
    });
    setPresetName("");
  }, [glow, presetName, presets.length]);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <Label className="text-ui-sm font-medium text-foreground">
        {intl.formatMessage({ id: "skin.glow.states" })}
      </Label>
      {STATE_ROWS.map(({ key, label, kind }) => {
        const state = glow.states[key] ?? {};
        const preview = () => previewGlowState(key);
        return (
          <div key={key} className="flex flex-wrap items-center gap-2" data-skin-glow-state={key}>
            <Switch
              checked={Boolean(state.on)}
              onCheckedChange={(next) => patchState(key, { on: next === true })}
              aria-label={intl.formatMessage({ id: label })}
            />
            <span className="w-36 text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: label })}
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={preview}>
              ▶
            </Button>
            {state.color ? (
              <input
                type="color"
                value={state.color}
                onChange={(event) => patchState(key, { color: event.target.value })}
                className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0"
                aria-label={intl.formatMessage({ id: label })}
              />
            ) : null}
            {kind === "boost" && state.on ? (
              <SkinSlider label="" min={0} max={60} step={1} value={state.boost ?? 10} format={(v) => `+${v}`} onChange={(v) => patchState(key, { boost: v })} />
            ) : null}
            {kind === "speedup" && state.on ? (
              <SkinSlider label="" min={1} max={5} step={0.5} value={state.speedup ?? 1.5} format={(v) => `${v}x`} onChange={(v) => patchState(key, { speedup: v })} />
            ) : null}
            {kind === "dim" && state.on ? (
              <SkinSlider label="" min={0} max={90} step={5} value={state.dim ?? 50} format={(v) => `${v}%`} onChange={(v) => patchState(key, { dim: v })} />
            ) : null}
            {kind === "working" && state.on ? (
              <>
                <Select value={state.mode ?? "flow"} onValueChange={(next) => patchState(key, { mode: next as "flow" | "static" | "breath" })}>
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="flow">flow</SelectItem>
                    <SelectItem value="breath">breath</SelectItem>
                    <SelectItem value="static">static</SelectItem>
                  </SelectContent>
                </Select>
                <SkinSlider label="" min={1} max={20} step={1} value={state.period ?? 5} format={(v) => `${v}s`} onChange={(v) => patchState(key, { period: v })} />
              </>
            ) : null}
            {(kind === "color-dur" || kind === "pulses") && state.on ? (
              <SkinSlider label="" min={0.2} max={4} step={0.2} value={state.dur ?? 1} format={(v) => `${v}s`} onChange={(v) => patchState(key, { dur: v })} />
            ) : null}
            {kind === "pulses" && state.on ? (
              <SkinSlider label="" min={1} max={5} step={1} value={state.pulses ?? 2} format={(v) => `${v}`} onChange={(v) => patchState(key, { pulses: v })} />
            ) : null}
          </div>
        );
      })}
      <label className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "skin.glow.idleBack" })}
        <Input
          value={String(glow.states.idleBack ?? 2)}
          className="w-20"
          onChange={(event) => {
            const value = Number(event.target.value);
            if (Number.isFinite(value) && value > 0) {
              patchGlow({ states: { ...glow.states, idleBack: value } });
            }
          }}
        />
        s
      </label>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Switch
          checked={glow.night.on}
          onCheckedChange={(next) => patchGlow({ night: { ...glow.night, on: next === true } })}
          aria-label={intl.formatMessage({ id: "skin.glow.night" })}
        />
        <span className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "skin.glow.night" })}
        </span>
        {glow.night.on ? (
          <>
            <Input value={glow.night.from} className="w-20" onChange={(e) => patchGlow({ night: { ...glow.night, from: e.target.value } })} />
            <span className="text-ui-sm text-foreground-subtle">→</span>
            <Input value={glow.night.to} className="w-20" onChange={(e) => patchGlow({ night: { ...glow.night, to: e.target.value } })} />
            <SkinSlider label="" min={0} max={80} step={5} value={glow.night.dim ?? 40} format={(v) => `-${v}%`} onChange={(v) => patchGlow({ night: { ...glow.night, dim: v } })} />
          </>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <span className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "skin.glow.presets" })}
        </span>
        {presets.map((name) => (
          <span key={name} className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const preset = glow.userPresets?.[name];
                if (preset) patchGlow({ ...preset, enabled: true, mode: "custom" });
              }}
            >
              {name}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                const next = { ...(glow.userPresets ?? {}) };
                delete next[name];
                patchGlow({ userPresets: next });
              }}
            >
              ×
            </Button>
          </span>
        ))}
        {presets.length < 5 ? (
          <>
            <Input
              value={presetName}
              placeholder={intl.formatMessage({ id: "skin.glow.presetName" })}
              className="w-28"
              onChange={(e) => setPresetName(e.target.value)}
            />
            <Button type="button" variant="outline" size="sm" disabled={!presetName.trim()} onClick={savePreset}>
              {intl.formatMessage({ id: "skin.glow.presetSave" })}
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
