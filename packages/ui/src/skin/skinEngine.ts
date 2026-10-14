import type { SkinSettings, SkinZoneKey } from "@luan/shared";
import { applySkinGlow } from "@/skin/skinGlowEngine.js";
import { DEFAULT_SKIN_STATUS_COLORS, type SkinStatusColorSettings as SkinStatusColorSettings2 } from "@luan/shared";

/**
 * 皮肤引擎（外观-皮肤设置的执行层）。
 *
 * 由社区注入补丁内置化而来，原理不变：Luan 的界面底色全部走
 * `--color-*` CSS 变量（`.theme-zai-*`），引擎按 14 区把变量覆写成 `rgba(底色, 透明度)`，
 * 并在 `z-index:-1` 铺壁纸媒体层——上层越透明，壁纸透出越多。
 *
 * 与补丁的差异（内置化的意义）：
 * - 配置来自 AppSettings（跨窗口广播同步），不再用 localStorage；
 * - 壁纸路径经 `createLocalMediaPreviewUrl` 换成宿主可读 URL（file:// 在 http renderer 里会被拦）；
 * - 生命周期挂在 React 树上（设置变化即重放），卸载/关闭即完全撤除，无全局残留。
 */

const STYLE_ID = "luan-skin-style";
const WALLPAPER_ID = "luan-skin-wallpaper";
const FX_ID = "luan-skin-fx";

/** 14 区定义：CSS 变量 + 中文名。 */
export const SKIN_ZONES: ReadonlyArray<{
  key: SkinZoneKey;
  label: string;
  cssVar: string;
}> = [
  { key: "backgroundWinAlt", label: "主区域", cssVar: "--color-background-win-alt" },
  { key: "background", label: "背景", cssVar: "--color-background" },
  { key: "backgroundAlt", label: "背景2", cssVar: "--color-background-alt" },
  { key: "surface", label: "表面", cssVar: "--color-surface" },
  { key: "surfaceHover", label: "悬停表面", cssVar: "--color-surface-hover" },
  { key: "sidebar", label: "侧栏", cssVar: "--color-sidebar" },
  { key: "header", label: "顶栏", cssVar: "--color-header" },
  { key: "panel", label: "面板", cssVar: "--color-panel" },
  { key: "card", label: "卡片", cssVar: "--color-card" },
  { key: "input", label: "输入框", cssVar: "--color-input" },
  { key: "tooltip", label: "提示", cssVar: "--color-tooltip" },
  { key: "menu", label: "菜单", cssVar: "--color-menu" },
  { key: "terminal", label: "终端", cssVar: "--color-terminal-bg" },
  { key: "border", label: "边框", cssVar: "--color-border" },
];

export function isSkinVideoPath(path: string): boolean {
  return /\.(webm|mp4|mkv|mov|ogv|avi)$/iu.test(String(path).split("?")[0] ?? "");
}

function buildSkinCss(s: Required<SkinSettings>): string {
  const vars: string[] = [];
  for (const zone of SKIN_ZONES) {
    const opacity = s.opacities[zone.key];
    if (opacity != null && !Number.isNaN(opacity)) {
      vars.push(`${zone.cssVar}:rgba(${s.tint},${opacity})`);
    }
  }
  let css = `.theme-zai-dark,.theme-zai-light{${vars.join(";")}}`;
  // 壁纸在 z-index:-1，必须把根链路背景放透明才能透出来（上游补丁依赖既有规则，这里显式声明）。
  css += `html[data-luan-skin="on"],html[data-luan-skin="on"] body,html[data-luan-skin="on"] #root{background:transparent !important}`;
  if (s.blurPanel > 0) {
    css += `.bg-background,.bg-sidebar,.bg-header,.bg-panel,.bg-background-win-alt{backdrop-filter:blur(${s.blurPanel}px)}`;
  }
  css += buildStatusColorsCss(s);
  return css;
}

/**
 * 状态指示染色：失败红点/完成绿勾通过覆盖语义色变量（--color-destructive/--color-success）
 * 统一改色；未读/空闲用精确 data 锚点。失败红点可叠加呼吸光晕。
 */
function buildStatusColorsCss(s: Required<SkinSettings>): string {
  const status: Required<SkinStatusColorSettings2> = { ...DEFAULT_SKIN_STATUS_COLORS, ...(s.statusColors ?? {}) };
  const css: string[] = [];
  if (status.error) css.push(`.theme-zai-dark,.theme-zai-light{--color-destructive:${status.error}}`);
  if (status.unread) {
    css.push(`[data-unread-indicator]{background-color:${status.unread} !important}`);
  }
  if (status.idle) {
    css.push(`[data-idle-indicator]{background-color:${status.idle} !important}`);
  }
  if (status.success) {
    css.push(`.theme-zai-dark,.theme-zai-light{--color-success:${status.success}}`);
  }
  if (status.failPulse) {
    // 失败红点呼吸光晕：侧栏对话条目的失败红点 class = "size-1.5 rounded-full bg-destructive"
    //（无 data 属性锚点）；与模型列表失效红点的区别是有无 shrink-0，用 :not(.shrink-0) 精确锁定。
    const blurRadius = Math.max(6, Math.min(40, status.failSize));
    const alpha = Math.max(0.1, Math.min(0.9, status.failOpacity));
    const glowColor = status.error ? rgbaStr(status.error, alpha) : `rgba(255,80,80,${alpha})`;
    css.push(
      "@keyframes luan-skin-fail-pulse{" +
        "0%{box-shadow:0 0 0 0 rgba(255,80,80,0);transform:scale(1)}" +
        `50%{box-shadow:0 0 ${blurRadius}px ${Math.round(blurRadius * 0.35)}px ${glowColor};transform:scale(1.8)}` +
        "100%{box-shadow:0 0 0 0 rgba(255,80,80,0);transform:scale(1)}" +
        "}" +
        "span.size-1\\.5.rounded-full.bg-destructive:not(.shrink-0){" +
        "animation:luan-skin-fail-pulse 1.6s ease-in-out infinite !important}" +
        "[data-error-indicator]{display:inline-block !important;animation:luan-skin-fail-pulse 1.6s ease-in-out infinite !important}",
    );
  }
  return css.join("");
}

function rgbaStr(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
}

function ensureStyle(css: string): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = css;
}

function mkMedia(
  url: string,
  isVideo: boolean,
  s: Required<SkinSettings>,
): HTMLImageElement | HTMLVideoElement {
  let media: HTMLImageElement | HTMLVideoElement;
  if (isVideo) {
    const video = document.createElement("video");
    video.autoplay = true;
    video.muted = true;
    video.loop = true;
    video.setAttribute("playsinline", "");
    video.playbackRate = s.videoSpeed;
    video.src = url;
    video.onerror = () => {
      loggerWarn("视频壁纸加载失败", url);
    };
    media = video;
  } else {
    const img = document.createElement("img");
    img.src = url;
    img.onerror = () => {
      loggerWarn("图片壁纸加载失败", url);
    };
    media = img;
  }
  media.id = WALLPAPER_ID;
  media.style.cssText =
    "position:fixed;left:0;top:0;width:100vw;height:100vh;object-fit:cover;z-index:-1;pointer-events:none;user-select:none;background:transparent";
  if (s.wallpaperBlur > 0) media.style.filter = `blur(${s.wallpaperBlur}px)`;
  return media;
}

function applyVideoControl(video: HTMLVideoElement, s: Required<SkinSettings>): void {
  video.playbackRate = s.videoSpeed;
  if (s.videoPaused) {
    video.pause();
  } else {
    const playing = video.play();
    if (playing && typeof playing.catch === "function") playing.catch(() => {});
  }
}

/* ---------- 动态特效层 ---------- */

let fxTimer: ReturnType<typeof setInterval> | null = null;
let fxResizeHandler: (() => void) | null = null;

function removeFx(): void {
  document.getElementById(FX_ID)?.remove();
  if (fxTimer) {
    clearInterval(fxTimer);
    fxTimer = null;
  }
  if (fxResizeHandler) {
    window.removeEventListener("resize", fxResizeHandler);
    fxResizeHandler = null;
  }
}

function applyEffect(s: Required<SkinSettings>): void {
  removeFx();
  if (!s.enabled || s.effect === "none") return;

  if (s.effect === "aurora") {
    const aurora = document.createElement("div");
    aurora.id = FX_ID;
    aurora.style.cssText =
      "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;" +
      "background:radial-gradient(ellipse at 20% 30%,rgba(56,189,248,.25),transparent 50%)," +
      "radial-gradient(ellipse at 80% 60%,rgba(168,85,247,.22),transparent 50%)," +
      "radial-gradient(ellipse at 50% 80%,rgba(34,211,238,.2),transparent 50%);" +
      "animation:luan-skin-aurora 12s ease-in-out infinite alternate";
    document.body.appendChild(aurora);
    const keyframes = document.createElement("style");
    keyframes.textContent =
      "@keyframes luan-skin-aurora{0%{filter:hue-rotate(0deg)}100%{filter:hue-rotate(40deg)}}";
    document.head.appendChild(keyframes);
    return;
  }

  // stars / snow：canvas 粒子（30fps，粒子数与补丁一致）
  const canvas = document.createElement("canvas");
  canvas.id = FX_ID;
  canvas.style.cssText =
    "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let width = window.innerWidth;
  let height = window.innerHeight;
  const resize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  resize();
  fxResizeHandler = resize;
  window.addEventListener("resize", resize);

  const count = s.effect === "stars" ? 140 : 90;
  const parts = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: s.effect === "stars" ? Math.random() * 1.6 + 0.3 : Math.random() * 3 + 1,
    vy: s.effect === "stars" ? 0 : Math.random() * 0.8 + 0.3,
    vx: s.effect === "stars" ? 0 : (Math.random() - 0.5) * 0.3,
    a: Math.random() * Math.PI * 2,
    tw: Math.random() * 0.02 + 0.005,
  }));

  fxTimer = setInterval(() => {
    ctx.clearRect(0, 0, width, height);
    for (const p of parts) {
      if (s.effect === "stars") {
        p.a += p.tw;
        ctx.globalAlpha = 0.4 + Math.abs(Math.sin(p.a)) * 0.6;
      } else {
        p.y += p.vy;
        p.x += p.vx;
        if (p.y > height) {
          p.y = -5;
          p.x = Math.random() * width;
        }
        ctx.globalAlpha = 0.7;
      }
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, 1000 / 30);
}

/* ---------- 对外 API ---------- */

function loggerWarn(message: string, detail: string): void {
  // 引擎在 React 树外运行，不走 ui logger 的 hook 链；保持与补丁一致的 console 诊断。
  console.warn(`[luan-skin] ${message}: ${detail}`);
}

let currentWallpaperUrl = "";

/**
 * 应用（或更新）皮肤。幂等：壁纸 URL 未变时只更新模糊/播放参数，不重建媒体元素。
 * `resolveMediaUrl` 把壁纸绝对路径换成宿主可读 URL（Desktop 用 createLocalMediaPreviewUrl）。
 */
export async function applySkinSettings(
  settings: SkinSettings,
  resolveMediaUrl: (path: string) => Promise<string>,
): Promise<void> {
  const s = {
    ...{ enabled: false, wallpaper: "", wallpaperBlur: 0, videoSpeed: 1, videoPaused: false, tint: "22,22,22", opacities: {}, blurPanel: 0, effect: "none" as const },
    ...settings,
    opacities: { ...(settings.opacities ?? {}) },
  } as Required<SkinSettings>;

  if (!s.enabled) {
    clearSkin();
    return;
  }

  document.documentElement.dataset.luanSkin = "on";
  ensureStyle(buildSkinCss(s));

  // 壁纸：URL 没变且现有元素还在 → 不重建，只更新模糊与播放参数
  let mediaUrl = "";
  if (s.wallpaper) {
    try {
      mediaUrl = await resolveMediaUrl(s.wallpaper);
    } catch {
      loggerWarn("壁纸地址解析失败", s.wallpaper);
    }
  }
  const existing = document.getElementById(WALLPAPER_ID) as HTMLImageElement | HTMLVideoElement | null;
  if (mediaUrl && mediaUrl === currentWallpaperUrl && existing) {
    existing.style.filter = s.wallpaperBlur > 0 ? `blur(${s.wallpaperBlur}px)` : "";
    if (existing.tagName === "VIDEO") applyVideoControl(existing as HTMLVideoElement, s);
  } else {
    existing?.remove();
    currentWallpaperUrl = "";
    if (mediaUrl) {
      const media = mkMedia(mediaUrl, isSkinVideoPath(s.wallpaper), s);
      document.body.appendChild(media);
      currentWallpaperUrl = mediaUrl;
      if (media.tagName === "VIDEO") applyVideoControl(media as HTMLVideoElement, s);
    }
  }

  applyEffect(s);
  // 氛围灯（Ambient Edge）：随同一次 skin 配置变化重放。
  applySkinGlow(settings);
}

/** 完全撤除皮肤（样式/壁纸层/特效层/根标记一并移除）。 */
export function clearSkin(): void {
  // 氛围灯随总开关一并撤除（enabled=false 路径也会走到这里）。
  applySkinGlow(undefined);
  document.getElementById(STYLE_ID)?.remove();
  document.getElementById(WALLPAPER_ID)?.remove();
  removeFx();
  currentWallpaperUrl = "";
  delete document.documentElement.dataset.luanSkin;
}
