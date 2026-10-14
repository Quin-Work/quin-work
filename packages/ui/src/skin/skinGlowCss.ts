import type { SkinInputGlowSettings, SkinSettings } from "@luan/shared";

const GLOW_PALETTE_FALLBACK = ["#38D9E8", "#5B8CFF", "#A78BFA"];
const GLOW_CLASS = "luan-skin-glow-host";

/** 氛围灯 CSS 构建：渐变生成、亮度（含夜间窗口）与完整样式表。由 skinGlowEngine 调用。 */
export function glowEnabled(s: SkinSettings | undefined): boolean {
  return Boolean(s?.enabled && s.glow?.enabled);
}

export function hexToRgb(hex: string): [number, number, number] {
  const value = String(hex).replace(/^#/, "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : value;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b))
      .toString(16)
      .slice(1)
  );
}

export function mixColors(c1: string, c2: string, t: number): string {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}

export function rgbaStr(hex: string, a: number): string {
  const c = hexToRgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(2)})`;
}

export function glowGradient(g: Required<Omit<SkinInputGlowSettings, "userPresets">>): string {
  const FALLBACK_COLOR = "#38D9E8";
  const palette = (g.colors ?? []).filter(Boolean) as string[];
  const cols = palette.length ? palette : [...GLOW_PALETTE_FALLBACK];
  const colorAt = (index: number): string => cols[index % cols.length] ?? FALLBACK_COLOR;
  if (cols.length === 1) cols.push(colorAt(0));
  // 流动感关键：渐变必须亮暗不均——每段中部是高亮"灯头"（混白提亮），段界是暗谷
  // （同色相降 alpha，保持可见不断裂）。旋转时灯头沿框体 orbit，视觉即"光环绕框流动"。
  const hotspot = Math.max(0, Math.min(80, g.hotspotPct));
  const valleyAlpha = 0.45 - (hotspot / 100) * 0.4;
  const n = cols.length;
  if (g.cometMode) {
    const c0 = colorAt(0);
    const head = mixColors(c0, "#ffffff", 0.5);
    const c1 = colorAt(1);
    const c2 = colorAt(2);
    const segs = [
      head + " 0%",
      c0 + " 5%",
      rgbaStr(c0, valleyAlpha) + " 13%",
      rgbaStr(c1, valleyAlpha) + " 35%",
      rgbaStr(c2, valleyAlpha) + " 55%",
      rgbaStr(c0, valleyAlpha) + " 72%",
      c0 + " 88%",
      mixColors(c0, "#ffffff", 0.25) + " 95%",
      head + " 100%",
    ];
    return `conic-gradient(from var(--luan-glow-angle),${segs.join(",")})`;
  }
  const segs: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const cur = colorAt(i);
    const start = (i / n) * 100;
    const seg = 100 / n;
    segs.push(`${rgbaStr(cur, valleyAlpha)} ${start.toFixed(1)}%`);
    segs.push(`${cur} ${(start + seg * 0.3).toFixed(1)}%`);
    segs.push(`${mixColors(cur, "#ffffff", 0.35)} ${(start + seg * 0.5).toFixed(1)}%`);
    segs.push(`${cur} ${(start + seg * 0.7).toFixed(1)}%`);
    segs.push(`${rgbaStr(cur, valleyAlpha)} ${(start + seg).toFixed(1)}%`);
  }
  return `conic-gradient(from var(--luan-glow-angle),${segs.join(",")})`;
}

export function glowStateGradient(color: string): string {
  return `conic-gradient(from var(--luan-glow-angle),${color}55,${color},${color}88,${color}55)`;
}

function glowInNightWindow(night: { from?: string; to?: string }): boolean {
  const toMin = (value: string | undefined): number | null => {
    const m = /^(\d{1,2}):(\d{2})$/u.exec(String(value ?? "").trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const from = toMin(night.from);
  const to = toMin(night.to);
  if (from == null || to == null) return false;
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  if (from <= to) return cur >= from && cur < to;
  return cur >= from || cur < to; // 跨午夜（如 22:00-06:00）
}

export function glowEffectiveBrightness(
  g: Required<Omit<SkinInputGlowSettings, "userPresets">>,
): number {
  let b = Math.max(0, Math.min(100, g.brightness));
  if (g.night.on && glowInNightWindow(g.night)) {
    b *= 1 - Math.max(0, Math.min(80, g.night.dim ?? 0)) / 100;
  }
  return b;
}

export function buildGlowCss(
  g: Required<Omit<SkinInputGlowSettings, "userPresets">>,
  /** JS 侧 matchMedia 判定的减动效开关（见 applySkinGlow，绕开 CSS 媒体查询的不一致表现）。 */
  preferStatic: boolean,
): string {
  const dir = g.direction;
  const anim =
    dir === "ccw"
      ? "luan-glow-spin-rev var(--luan-glow-t) linear infinite"
      : dir === "alt"
        ? "luan-glow-spin var(--luan-glow-t) ease-in-out infinite alternate"
        : "luan-glow-spin var(--luan-glow-t) linear infinite";
  const breatheStyle = g.breatheStyle || "dim";
  const breatheSuffix =
    g.breatheAmp > 0
      ? breatheStyle === "glow"
        ? ",luan-glow-breathe-glow var(--luan-glow-bt) ease-in-out infinite"
        : ",luan-glow-ambient-breathe var(--luan-glow-bt) ease-in-out infinite"
      : "";
  const glowBlurBase = Math.max(4, g.glowBlur || 10) * (0.5 + (g.breatheAmp || 0.3) * 2);

  return (
    // @property 注册自定义属性后 Chromium 才能对其做关键帧插值（角度/长度），实现 GPU 合成流光
    "@property --luan-glow-angle{syntax:'<angle>';inherits:false;initial-value:0deg}" +
    "@property --luan-glow-hue{syntax:'<angle>';inherits:false;initial-value:0deg}" +
    "@property --luan-glow-bblur{syntax:'<length>';inherits:false;initial-value:0px}" +
    "@keyframes luan-glow-spin{0%{--luan-glow-angle:0deg}100%{--luan-glow-angle:360deg}}" +
    "@keyframes luan-glow-spin-rev{0%{--luan-glow-angle:360deg}100%{--luan-glow-angle:0deg}}" +
    "@keyframes luan-glow-breathe{0%,100%{filter:brightness(1)}50%{filter:brightness(1.7)}}" +
    "@keyframes luan-glow-ambient-breathe{0%,100%{opacity:calc(var(--luan-glow-b)/100)}50%{opacity:calc(var(--luan-glow-b)/100*var(--luan-glow-ba))}}" +
    "@keyframes luan-glow-send{0%{filter:brightness(1)}25%{filter:brightness(2.4)}100%{filter:brightness(1)}}" +
    "@keyframes luan-glow-bloom{0%{filter:brightness(1)}35%{filter:brightness(1.9)}100%{filter:brightness(1)}}" +
    "@keyframes luan-glow-err{0%,100%{filter:brightness(1)}50%{filter:brightness(2.1)}}" +
    "@keyframes luan-glow-breathe-glow{0%,100%{--luan-glow-bblur:0px}50%{--luan-glow-bblur:" +
    Math.round(glowBlurBase) +
    "px}}" +
    // 失焦/隐藏暂停（pauseOnHide）：JS 给 host 打 data-luan-paused
    `.${GLOW_CLASS}[data-luan-paused]::before,.${GLOW_CLASS}[data-luan-paused]::after{animation-play-state:paused !important}` +
    `.${GLOW_CLASS}{transition:box-shadow .6s ease}` +
    // 不强制 position:relative（Slate 编辑器内部定位链对 position 敏感）；
    // 宿主本来没有定位时才由 JS 补（data 标记，可完整回滚）。
    `.${GLOW_CLASS}{` +
    "--luan-glow-r:18px;" +
    "--luan-glow-grad:" + glowGradient(g) + ";" +
    `--luan-glow-t:${g.period}s;` +
    `--luan-glow-w:${g.trackWidth}px;` +
    `--luan-glow-b:${glowEffectiveBrightness(g)};` +
    `--luan-glow-gblur:${g.glowBlur}px;` +
    `--luan-glow-gb:${g.glowOpacity};` +
    `--luan-glow-fb:${g.states.focus?.on ? g.states.focus.boost ?? 0 : 0};` +
    `--luan-glow-dim:${g.states.blur?.on ? g.states.blur.dim ?? 0 : 0};` +
    `--luan-glow-ease:${g.easing};` +
    `--luan-glow-odur:${g.states.send?.dur ?? 0.8}s;` +
    `--luan-glow-en:${g.states.error?.pulses ?? 2};` +
    `--luan-glow-ba:${1 + g.breatheAmp};` +
    `--luan-glow-bt:${g.breathePeriod}s;` +
    "}" +
    // 伪元素圆角不 inherit：内层输入框是 rounded-2xl，光轨 18px 近似贴合
    `.${GLOW_CLASS}::before,.${GLOW_CLASS}::after{content:\"\";position:absolute;pointer-events:none;border-radius:var(--luan-glow-r)}` +
    // 光芯：细环（mask 挖出环形，conic 渐变随角度旋转）
    `.${GLOW_CLASS}::before{` +
    "inset:calc(var(--luan-glow-w) * -1 - 1px);padding:var(--luan-glow-w);" +
    "background:var(--luan-glow-grad);" +
    "-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);" +
    "-webkit-mask-composite:xor;" +
    "mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);" +
    "mask-composite:exclude;" +
    "opacity:calc(var(--luan-glow-b)/100);" +
    `animation:${anim}${g.breatheAmp > 0 && breatheStyle === "dim" ? ",luan-glow-ambient-breathe var(--luan-glow-bt) ease-in-out infinite" : ""};z-index:1}` +
    // 光晕：外层模糊扩散。必须同样做 ring mask 只画环形带，否则模糊矩形会糊住编辑器内容
    `.${GLOW_CLASS}::after{` +
    "inset:calc(var(--luan-glow-w) * -1 - var(--luan-glow-gblur) - 1px);" +
    "padding:calc(var(--luan-glow-w) + var(--luan-glow-gblur));" +
    "background:var(--luan-glow-grad);" +
    "-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);" +
    "-webkit-mask-composite:xor;" +
    "mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);" +
    "mask-composite:exclude;" +
    "filter:blur(calc(var(--luan-glow-gblur) + var(--luan-glow-bblur)));" +
    "opacity:calc(var(--luan-glow-gb)/100*var(--luan-glow-b)/40);" +
    `animation:${anim}${breatheSuffix};z-index:-1}` +
    // 聚焦增强 / 失焦降亮
    `.${GLOW_CLASS}[data-luan-focus]::before{opacity:calc((var(--luan-glow-b) + var(--luan-glow-fb))/100)}` +
    `.${GLOW_CLASS}[data-luan-focus]::after{opacity:calc(var(--luan-glow-gb)/100*(var(--luan-glow-b) + var(--luan-glow-fb))/40)}` +
    `.${GLOW_CLASS}[data-luan-blur]::before{opacity:calc(var(--luan-glow-b)*(100 - var(--luan-glow-dim))/10000)}` +
    `.${GLOW_CLASS}[data-luan-blur]::after{opacity:calc(var(--luan-glow-gb)/100*var(--luan-glow-b)*(100 - var(--luan-glow-dim))/4000)}` +
    // 生成中：flow 变速流光 / breath 呼吸 / static 定亮
    `.${GLOW_CLASS}[data-luan-state='working'][data-luan-wmode='breath']::before{animation:${anim},luan-glow-breathe calc(var(--luan-glow-wt,5)*1s) var(--luan-glow-ease) infinite}` +
    `.${GLOW_CLASS}[data-luan-state='working'][data-luan-wmode='static']::before{filter:brightness(1.4)}` +
    // 一次性事件：send 扫光 / done 扩散 / error 脉冲（颜色由 JS 临时改 --luan-glow-grad）
    `.${GLOW_CLASS}[data-luan-once='send']::before{animation:${anim},luan-glow-send var(--luan-glow-odur) ease-out 1}` +
    `.${GLOW_CLASS}[data-luan-once='done']::before{animation:${anim},luan-glow-bloom var(--luan-glow-odur) var(--luan-glow-ease) 1}` +
    `.${GLOW_CLASS}[data-luan-once='error']::before{animation:${anim},luan-glow-err calc(var(--luan-glow-odur)/var(--luan-glow-en)) ease-in-out var(--luan-glow-en)}` +
    // 全谱色相循环（hue-rotate 只动 filter，不重排）
    (g.hueCycle
      ? `@keyframes luan-glow-hue{0%{--luan-glow-hue:0deg}100%{--luan-glow-hue:${g.hueRange}deg}}` +
        `.${GLOW_CLASS}::before{animation:${anim},luan-glow-hue ${g.period * 2}s ease-in-out infinite alternate;filter:hue-rotate(var(--luan-glow-hue))}` +
        `.${GLOW_CLASS}::after{animation:${anim},luan-glow-hue ${g.period * 2}s ease-in-out infinite alternate;filter:blur(var(--luan-glow-gblur)) hue-rotate(var(--luan-glow-hue))}`
      : "") +
    // 无障碍：系统要求减少动态时冻结为静态渐变
    "@media (prefers-reduced-motion:reduce){" +
    `.${GLOW_CLASS}::before,.${GLOW_CLASS}::after{animation:none !important}` +
    "}"
  );
}
