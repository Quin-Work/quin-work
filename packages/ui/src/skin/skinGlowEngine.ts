import type { SkinInputGlowSettings, SkinSettings } from "@quin/shared";
import { DEFAULT_SKIN_GLOW_SETTINGS } from "@quin/shared";
import {
  buildGlowCss,
  glowEffectiveBrightness,
  glowGradient,
  glowStateGradient,
  glowEnabled,
  rgbaStr,
} from "./skinGlowCss.js";

/**
 * 输入框氛围灯引擎（Ambient Edge）——由皮肤管理器注入补丁内置化移植。
 *
 * 三层结构：环境光轨（conic 渐变环绕慢流，::before 细环 + ::after 外晕）→
 * 聚焦/输入层 → 状态反馈层（send/done/error 一次性事件，working 常驻状态）。
 * 全部动画只动 --quin-glow-angle / --quin-glow-hue（@property 注册后 Chromium 才能
 * 对自定义属性做关键帧插值，实现 GPU 合成）、opacity、filter。
 *
 * 宿主定位：聊天输入是 Slate contenteditable，骨架
 * `.chat-composer-region > .chat-composer-input-surface > 内层 .bg-input`。
 * 宿主必须是**外层** surface（内层有 overflow-hidden，会把负 inset 伪元素裁掉）。
 */

const GLOW_STYLE_ID = "quin-skin-glow-style";
const GLOW_CLASS = "quin-skin-glow-host";

const GLOW_PALETTE_FALLBACK = ["#38D9E8", "#5B8CFF", "#A78BFA"];

let glowHost: HTMLElement | null = null;
let glowWorkingOn = false;
let glowLastSendAt = 0;
let glowOnceTimer: ReturnType<typeof setTimeout> | null = null;
let glowTypingTimer: ReturnType<typeof setTimeout> | null = null;
let glowNightTimer: ReturnType<typeof setInterval> | null = null;
let glowListenersBound = false;
let glowObserver: MutationObserver | null = null;
let glowSyncScheduled = false;

/** 引擎实时持有配置（listener 闭包里取最新值，避免旧闭包写回旧参数）。 */
let liveGlow: Required<Omit<SkinInputGlowSettings, "userPresets">> & {
  userPresets?: SkinInputGlowSettings["userPresets"];
} = structuredClone(DEFAULT_SKIN_GLOW_SETTINGS);
let glowEnabledFlag = false;


function removeGlowHost(): void {
  if (!glowHost) return;
  const host = glowHost;
  host.classList.remove(GLOW_CLASS);
  host.removeAttribute("data-quin-focus");
  host.removeAttribute("data-quin-blur");
  host.removeAttribute("data-quin-state");
  host.removeAttribute("data-quin-wmode");
  host.removeAttribute("data-quin-once");
  const style = host.style;
  for (let i = style.length - 1; i >= 0; i -= 1) {
    const prop = style[i];
    if (!prop) continue;
    if (prop.startsWith("--quin-glow")) style.removeProperty(prop);
  }
  if (host.getAttribute("data-quin-glow-relpos")) {
    host.style.removeProperty("position");
    host.removeAttribute("data-quin-glow-relpos");
  }
  glowHost = null;
  glowWorkingOn = false;
}

/** 定位聊天主输入框容器（外层 surface，没 overflow-hidden，光不被裁）。 */
function findGlowHost(): HTMLElement | null {
  for (const region of document.querySelectorAll(".chat-composer-region")) {
    if (region.getClientRects().length === 0) continue;
    const surface = region.querySelector(".chat-composer-input-surface");
    if (surface) return surface as HTMLElement;
    const box = region.querySelector(".bg-input");
    if (box) return (box.parentElement ?? box) as HTMLElement;
    return region as HTMLElement;
  }
  return null;
}

function applyGlowInlineVars(
  g: Required<Omit<SkinInputGlowSettings, "userPresets">>,
): void {
  if (!glowHost) return;
  const style = glowHost.style;
  style.setProperty("--quin-glow-grad", glowGradient(g));
  style.setProperty("--quin-glow-t", `${g.period}s`);
  style.setProperty("--quin-glow-w", `${g.trackWidth}px`);
  style.setProperty("--quin-glow-b", String(glowEffectiveBrightness(g)));
  style.setProperty("--quin-glow-gblur", `${g.glowBlur}px`);
  style.setProperty("--quin-glow-gb", String(g.glowOpacity));
  style.setProperty("--quin-glow-ease", g.easing);
}

/** 生成中检测：主区域有可见运行态 spinner（父级非按钮）即视为 working。 */
function detectWorking(): boolean {
  for (const svg of document.querySelectorAll("svg.animate-spin")) {
    const parent = svg.parentElement;
    if (
      (parent && parent.tagName === "BUTTON") ||
      svg.closest("[role='dialog'],[data-quin-skin-panel]")
    ) {
      continue;
    }
    if (svg.getClientRects().length) return true;
  }
  return false;
}

function syncGlowHost(
  g: Required<Omit<SkinInputGlowSettings, "userPresets">>,
  enabled: boolean,
): void {
  if (!enabled || !g.enabled) {
    removeGlowHost();
    return;
  }
  const host = findGlowHost();
  if (glowHost && glowHost !== host) removeGlowHost();
  if (!host) return;
  glowHost = host;
  if (!host.classList.contains(GLOW_CLASS)) host.classList.add(GLOW_CLASS);
  if (getComputedStyle(host).position === "static") {
    host.style.position = "relative";
    host.setAttribute("data-quin-glow-relpos", "1");
  }
  applyGlowInlineVars(g);
  updateGlowWorking(g, detectWorking());
}

function setGlowOnce(
  g: Required<Omit<SkinInputGlowSettings, "userPresets">>,
  name: "send" | "done" | "error",
): void {
  if (!glowEnabledFlag || !glowHost) return;
  const state = g.states[name];
  if (!state?.on) return;
  if (glowHost.getAttribute("data-quin-state") === "working") return;
  if (glowOnceTimer) {
    clearTimeout(glowOnceTimer);
    glowOnceTimer = null;
  }
  glowHost.setAttribute("data-quin-once", name);
  glowHost.style.setProperty("--quin-glow-grad", glowStateGradient(state.color || "#22D3EE"));
  glowHost.style.setProperty("--quin-glow-odur", `${state.dur ?? 0.8}s`);
  glowHost.style.setProperty("--quin-glow-en", String(state.pulses ?? 2));
  glowOnceTimer = setTimeout(() => {
    glowOnceTimer = null;
    if (!glowHost) return;
    glowHost.removeAttribute("data-quin-once");
    applyGlowInlineVars(liveGlow);
  }, (state.dur ?? 0.8) * 1000 + 60);
}

function updateGlowWorking(
  g: Required<Omit<SkinInputGlowSettings, "userPresets">>,
  on: boolean,
): void {
  if (on === glowWorkingOn) return;
  glowWorkingOn = on;
  if (!glowHost) return;
  const working = g.states.working;
  if (on) {
    if (!working?.on) return;
    glowHost.setAttribute("data-quin-state", "working");
    glowHost.setAttribute("data-quin-wmode", working.mode || "flow");
    glowHost.style.setProperty("--quin-glow-grad", glowStateGradient(working.color || "#818CF8"));
    glowHost.style.setProperty("--quin-glow-wt", String(working.period ?? 5));
    if ((working.mode || "flow") === "flow") {
      glowHost.style.setProperty("--quin-glow-t", `${working.period ?? 5}s`);
    }
    glowHost.style.boxShadow = `0 0 22px 4px ${rgbaStr(working.color || "#818CF8", 0.35)}`;
  } else {
    glowHost.removeAttribute("data-quin-state");
    glowHost.removeAttribute("data-quin-wmode");
    glowHost.style.boxShadow = "";
    applyGlowInlineVars(g);
    // 刚发过消息且生成正常结束 → done；界面有失败红点 → error
    if (working?.on && Date.now() - glowLastSendAt < 5 * 60 * 1000) {
      setGlowOnce(g, "error");
      setGlowOnce(g, "done");
    }
  }
}

function bindGlowListeners(): void {
  if (glowListenersBound) return;
  glowListenersBound = true;
  const setPaused = (paused: boolean) => {
    if (!liveGlow.pauseOnHide) return;
    if (glowHost) {
      if (paused) glowHost.setAttribute("data-quin-paused", "1");
      else glowHost.removeAttribute("data-quin-paused");
    }
  };
  document.addEventListener("visibilitychange", () => setPaused(document.hidden));
  window.addEventListener("blur", () => setPaused(true));
  window.addEventListener("focus", () => setPaused(false));
  document.addEventListener("focusin", (e) => {
    const host = (e.target as HTMLElement | null)?.closest?.(`.${GLOW_CLASS}`);
    if (!host) return;
    host.removeAttribute("data-quin-blur");
    if (liveGlow.states.focus?.on) host.setAttribute("data-quin-focus", "1");
  });
  document.addEventListener("focusout", (e) => {
    const host = (e.target as HTMLElement | null)?.closest?.(`.${GLOW_CLASS}`);
    if (!host) return;
    host.removeAttribute("data-quin-focus");
    if (liveGlow.states.blur?.on) host.setAttribute("data-quin-blur", "1");
  });
  document.addEventListener("input", (e) => {
    const host = (e.target as HTMLElement | null)?.closest?.(`.${GLOW_CLASS}`) as HTMLElement | null;
    if (!host) return;
    const typing = liveGlow.states.typing;
    host.removeAttribute("data-quin-blur");
    if (typing?.on) {
      host.style.setProperty(
        "--quin-glow-t",
        `${liveGlow.period / (typing.speedup || 1)}s`,
      );
    }
    if (glowTypingTimer) clearTimeout(glowTypingTimer);
    glowTypingTimer = setTimeout(() => {
      glowTypingTimer = null;
      if (glowHost) applyGlowInlineVars(liveGlow);
    }, (liveGlow.states.idleBack ?? 2) * 1000);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey) return;
    if (e.isComposing || e.keyCode === 229) return; // IME 选词回车不是发送
    const host = (e.target as HTMLElement | null)?.closest?.(`.${GLOW_CLASS}`);
    if (!host) return;
    glowLastSendAt = Date.now();
    setGlowOnce(liveGlow, "send");
  });
}

function ensureGlowObserver(): void {
  if (glowObserver) return;
  glowObserver = new MutationObserver(() => {
    if (glowSyncScheduled) return;
    glowSyncScheduled = true;
    requestAnimationFrame(() => {
      glowSyncScheduled = false;
      if (glowEnabledFlag) {
        syncGlowHost(liveGlow, true);
      }
    });
  });
  glowObserver.observe(document.body, { childList: true, subtree: true });
}

function setupGlowNightTimer(): void {
  if (glowNightTimer) {
    clearInterval(glowNightTimer);
    glowNightTimer = null;
  }
  if (!liveGlow.night.on) return;
  glowNightTimer = setInterval(() => {
    if (glowEnabledFlag && glowHost) {
      glowHost.style.setProperty("--quin-glow-b", String(glowEffectiveBrightness(liveGlow)));
    }
  }, 60 * 1000);
}

function mergeGlow(
  skin: SkinSettings | undefined,
): Required<Omit<SkinInputGlowSettings, "userPresets">> & {
  userPresets?: SkinInputGlowSettings["userPresets"];
} {
  return {
    ...DEFAULT_SKIN_GLOW_SETTINGS,
    ...(skin?.glow ?? {}),
    states: {
      ...DEFAULT_SKIN_GLOW_SETTINGS.states,
      ...(skin?.glow?.states ?? {}),
    },
    night: { ...DEFAULT_SKIN_GLOW_SETTINGS.night, ...(skin?.glow?.night ?? {}) },
    userPresets: skin?.glow?.userPresets,
  };
}

/** 应用（或更新）氛围灯。幂等；关闭时清样式并卸载宿主。 */
export function applySkinGlow(skin: SkinSettings | undefined): void {
  liveGlow = mergeGlow(skin);
  glowEnabledFlag = glowEnabled(skin);
  let style = document.getElementById(GLOW_STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = GLOW_STYLE_ID;
    document.head.appendChild(style);
  }
  if (!glowEnabledFlag) {
    style.textContent = "";
    removeGlowHost();
    return;
  }
  style.textContent = buildGlowCss(liveGlow, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (style !== document.head.lastElementChild) document.head.appendChild(style);
  bindGlowListeners();
  ensureGlowObserver();
  setupGlowNightTimer();
  syncGlowHost(liveGlow, true);
}

/** ▶ 一键预览状态效果（设置面板用）：短暂置位对应状态后回落。 */
export function previewGlowState(
  name: "focus" | "typing" | "blur" | "send" | "working" | "done" | "error",
): void {
  if (!glowEnabledFlag || !glowHost) return;
  const host = glowHost;
  const g = liveGlow;
  const attr = (value: string) => glowHost?.setAttribute("data-quin-" + name, value);
  switch (name) {
    case "send":
    case "done":
    case "error":
      setGlowOnce(g, name);
      return;
    case "working": {
      const working = g.states.working;
      if (!working?.on) return;
      host.setAttribute("data-quin-state", "working");
      host.setAttribute("data-quin-wmode", working.mode || "flow");
      host.style.setProperty("--quin-glow-grad", glowStateGradient(working.color || "#818CF8"));
      host.style.setProperty("--quin-glow-wt", String(working.period ?? 5));
      host.style.boxShadow = `0 0 22px 4px ${rgbaStr(working.color || "#818CF8", 0.35)}`;
      setTimeout(() => {
        host.removeAttribute("data-quin-state");
        host.removeAttribute("data-quin-wmode");
        host.style.boxShadow = "";
        applyGlowInlineVars(g);
      }, (working.period ?? 5) * 1000);
      return;
    }
    default: {
      const state = g.states[name];
      attr("1");
      if (name === "typing" && state?.on) {
        glowHost.style.setProperty(
          "--quin-glow-t",
          `${g.period / (state.speedup || 1)}s`,
        );
      }
      setTimeout(() => {
        host.removeAttribute("data-quin-" + name);
        if (name === "typing") applyGlowInlineVars(g);
      }, 2000);
    }
  }
}
