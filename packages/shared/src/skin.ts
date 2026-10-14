import { z } from "zod";

/**
 * 皮肤设置（外观-皮肤设置）。
 *
 * 能力来源：桌面端内置化的皮肤管理器（原注入补丁方案转正）——壁纸（图片/视频）、14 区透明度
 * （主区域/背景×2/表面×2/侧栏/顶栏/面板/卡片/输入框/提示/菜单/终端/边框，滑杆
 * 悬停带红框实时预览）、毛玻璃、动态特效（星空/飘雪/极光渐变）。
 *
 * 原理与注入补丁一致：Luan 的全部界面底色都走 `--color-*` CSS 变量（`.theme-zai-*`），
 * 皮肤引擎只需按区覆写这些变量为 `rgba(底色, 透明度)`，再在 z-index:-1 铺一层
 * 壁纸媒体元素——上层界面越透明，壁纸透出越多。
 *
 * 持久化走 AppSettings（`skin` 字段，跨窗口/广播同步）；壁纸存**绝对路径**，
 * 渲染时经 `createLocalMediaPreviewUrl` 换成宿主可读 URL。
 */

export const SKIN_ZONE_KEYS = [
  "backgroundWinAlt",
  "background",
  "backgroundAlt",
  "surface",
  "surfaceHover",
  "sidebar",
  "header",
  "panel",
  "card",
  "input",
  "tooltip",
  "menu",
  "terminal",
  "border",
] as const;

export type SkinZoneKey = (typeof SKIN_ZONE_KEYS)[number];

export const SKIN_EFFECTS = ["none", "stars", "snow", "aurora"] as const;

export type SkinEffect = (typeof SKIN_EFFECTS)[number];

/** 输入框氛围灯（Ambient Edge）状态反馈项。 */
export interface SkinGlowStateSettings {
  on?: boolean;
  /** focus：聚焦亮度增益（0-100 加点）；typing：输入提速倍率；blur：失焦降亮百分比；working：呼吸周期 s。 */
  boost?: number;
  speedup?: number;
  dim?: number;
  color?: string;
  dur?: number;
  mode?: "flow" | "static" | "breath";
  period?: number;
  pulses?: number;
}

/** 状态指示染色（失败红点/未读蓝点/空闲灰点/完成对勾）。 */
export interface SkinStatusColorSettings {
  error?: string;
  unread?: string;
  idle?: string;
  success?: string;
  /** 失败红点呼吸光晕。 */
  failPulse?: boolean;
  /** 光晕半径 px（6-40）。 */
  failSize?: number;
  /** 光晕强度 alpha（0.1-0.9）。 */
  failOpacity?: number;
}

/** 输入框氛围灯完整配置。 */
export interface SkinInputGlowSettings {
  enabled?: boolean;
  /** lounge | aurora | reactive（三套模式一键预设）。 */
  mode?: "lounge" | "aurora" | "reactive" | "custom";
  /** 2-6 色标自定义渐变。 */
  colors?: string[];
  /** cw 顺时针 | ccw 逆时针 | alt 往返摆动。 */
  direction?: "cw" | "ccw" | "alt";
  /** 环绕周期 s（2-60）。 */
  period?: number;
  /** 亮度 0-100。 */
  brightness?: number;
  /** 光轨宽度 px。 */
  trackWidth?: number;
  /** 光晕扩散 blur px（0-40）。 */
  glowBlur?: number;
  /** 光晕强度 0-100。 */
  glowOpacity?: number;
  /** 灯头热点百分比（流动强度）。 */
  hotspotPct?: number;
  /** 彗星模式：单亮头拖尾。 */
  cometMode?: boolean;
  /** 呼吸幅度 0-1（0 = 关）。 */
  breatheAmp?: number;
  /** 呼吸周期 s。 */
  breathePeriod?: number;
  /** dim=整体明暗呼吸 / glow=光晕扩散呼吸。 */
  breatheStyle?: "dim" | "glow";
  /** 窗口失焦/最小化时暂停动画。 */
  pauseOnHide?: boolean;
  /** 全谱色相循环。 */
  hueCycle?: boolean;
  /** 色相循环范围 deg。 */
  hueRange?: number;
  states?: {
    focus?: SkinGlowStateSettings;
    typing?: SkinGlowStateSettings;
    blur?: SkinGlowStateSettings;
    send?: SkinGlowStateSettings;
    working?: SkinGlowStateSettings;
    done?: SkinGlowStateSettings;
    error?: SkinGlowStateSettings;
    /** 输入停止后回落环境速度的等待 s。 */
    idleBack?: number;
  };
  /** 夜间定时降亮。 */
  night?: { on?: boolean; from?: string; to?: string; dim?: number };
  /** 缓动函数（CSS easing 值）。 */
  easing?: string;
  /** 我的预设（最多 5 个，名字 → 完整 inputGlow 配置）。 */
  userPresets?: Record<string, SkinInputGlowSettings>;
}

export const SKIN_GLOW_STATE_COLORS = ["#22D3EE", "#818CF8", "#34D399", "#F59E0B"] as const;

export const SKIN_GLOW_PALETTES: ReadonlyArray<{ name: string; colors: string[] }> = [
  { name: "青蓝紫", colors: ["#38D9E8", "#5B8CFF", "#A78BFA"] },
  { name: "暖夜", colors: ["#F5E6C8", "#D4A95C", "#C97B4A"] },
  { name: "极光", colors: ["#34D399", "#22D3EE", "#818CF8"] },
  { name: "玫瑰暮色", colors: ["#FDA4AF", "#F472B6", "#C084FC"] },
  { name: "冰川蓝", colors: ["#A5F3FC", "#67E8F9", "#38BDF8"] },
  { name: "赛博霓虹", colors: ["#F0ABFC", "#E879F9", "#22D3EE"] },
  { name: "日落", colors: ["#FDE68A", "#FB923C", "#F43F5E"] },
  { name: "单色青", colors: ["#22D3EE"] },
];

// 空串 = 未设置（状态染色的默认值就是空串，校验不能拒掉）。
const hexColor = z.string().regex(/^$|^#[0-9a-fA-F]{6}$/u, "color must be #rrggbb or empty");
const timeOfDay = z.string().regex(/^\d{1,2}:\d{2}$/u, "time must be HH:MM");

export const skinGlowStateSchema = z.object({
  on: z.boolean().optional(),
  boost: z.number().min(0).max(100).optional(),
  speedup: z.number().min(1).max(10).optional(),
  dim: z.number().min(0).max(100).optional(),
  color: hexColor.optional(),
  dur: z.number().min(0.1).max(10).optional(),
  mode: z.enum(["flow", "static", "breath"]).optional(),
  period: z.number().min(1).max(60).optional(),
  pulses: z.number().int().min(1).max(6).optional(),
});

export const skinInputGlowSchema: z.ZodType<SkinInputGlowSettings> = z.object({
  enabled: z.boolean().optional(),
  mode: z.enum(["lounge", "aurora", "reactive", "custom"]).optional(),
  colors: z.array(hexColor).min(1).max(6).optional(),
  direction: z.enum(["cw", "ccw", "alt"]).optional(),
  period: z.number().min(2).max(60).optional(),
  brightness: z.number().min(0).max(100).optional(),
  trackWidth: z.number().min(0.5).max(8).optional(),
  glowBlur: z.number().min(0).max(40).optional(),
  glowOpacity: z.number().min(0).max(100).optional(),
  hotspotPct: z.number().min(0).max(80).optional(),
  cometMode: z.boolean().optional(),
  breatheAmp: z.number().min(0).max(1).optional(),
  breathePeriod: z.number().min(2).max(30).optional(),
  breatheStyle: z.enum(["dim", "glow"]).optional(),
  pauseOnHide: z.boolean().optional(),
  hueCycle: z.boolean().optional(),
  hueRange: z.number().min(0).max(360).optional(),
  states: z
    .object({
      focus: skinGlowStateSchema.optional(),
      typing: skinGlowStateSchema.optional(),
      blur: skinGlowStateSchema.optional(),
      send: skinGlowStateSchema.optional(),
      working: skinGlowStateSchema.optional(),
      done: skinGlowStateSchema.optional(),
      error: skinGlowStateSchema.optional(),
      idleBack: z.number().min(0.5).max(30).optional(),
    })
    .optional(),
  night: z
    .object({
      on: z.boolean().optional(),
      from: timeOfDay.optional(),
      to: timeOfDay.optional(),
      dim: z.number().min(0).max(80).optional(),
    })
    .optional(),
  easing: z
    .string()
    .regex(/^[a-z-]+(\([^)]*\))?$/iu, "easing must be a CSS easing value")
    .optional(),
  // userPresets 是用户手写的完整 inputGlow 配置块，引擎侧防御性读取；schema 层不递归校验（会自引用）。
  userPresets: z.record(z.string().min(1).max(30), z.lazy(() => skinInputGlowSchema)).optional(),
});

export const skinStatusColorSchema = z.object({
  error: hexColor.optional(),
  unread: hexColor.optional(),
  idle: hexColor.optional(),
  success: hexColor.optional(),
  failPulse: z.boolean().optional(),
  failSize: z.number().min(6).max(40).optional(),
  failOpacity: z.number().min(0.1).max(0.9).optional(),
});

export const DEFAULT_SKIN_GLOW_SETTINGS: Required<Omit<SkinInputGlowSettings, "userPresets">> = {
  enabled: false,
  mode: "lounge",
  colors: ["#38D9E8", "#5B8CFF", "#A78BFA"],
  direction: "cw",
  period: 10,
  brightness: 18,
  trackWidth: 1.5,
  glowBlur: 10,
  glowOpacity: 35,
  hotspotPct: 40,
  cometMode: false,
  breatheAmp: 0.3,
  breathePeriod: 6,
  breatheStyle: "dim",
  pauseOnHide: true,
  hueCycle: false,
  hueRange: 60,
  states: {
    focus: { on: true, boost: 10 },
    typing: { on: true, speedup: 1.5 },
    blur: { on: true, dim: 50 },
    send: { on: true, color: "#22D3EE", dur: 0.8 },
    working: { on: true, mode: "flow", color: "#818CF8", period: 5, boost: 30 },
    done: { on: true, color: "#34D399", dur: 1.2 },
    error: { on: true, color: "#F59E0B", pulses: 2, dur: 1.6 },
    idleBack: 2,
  },
  night: { on: false, from: "22:00", to: "06:00", dim: 40 },
  easing: "ease-in-out",
};

export const DEFAULT_SKIN_STATUS_COLORS: Required<SkinStatusColorSettings> = {
  error: "",
  unread: "",
  idle: "",
  success: "",
  failPulse: false,
  failSize: 13,
  failOpacity: 0.25,
};

export interface SkinSettings {
  /** 总开关；关闭时引擎完全撤除（壁纸层/特效层/变量覆写一并移除）。 */
  enabled?: boolean;
  /** 壁纸文件绝对路径；图片按扩展名、视频（webm/mp4…）按扩展名分流。空串 = 无壁纸。 */
  wallpaper?: string;
  /** 壁纸模糊半径 px（0 = 不模糊）。 */
  wallpaperBlur?: number;
  /** 视频壁纸播放速率（0.25–4）。 */
  videoSpeed?: number;
  /** 视频壁纸暂停。 */
  videoPaused?: boolean;
  /** 透明区底色，"r,g,b" 三元组字符串（默认深色 22,22,22）。 */
  tint?: string;
  /** 14 区透明度（0 = 全透明，1 = 实色）；未设置的区不覆写。 */
  opacities?: Partial<Record<SkinZoneKey, number>>;
  /** 毛玻璃 backdrop-filter 模糊半径 px（0 = 关）。 */
  blurPanel?: number;
  /** 动态特效。 */
  effect?: SkinEffect;
  /** 输入框氛围灯（Ambient Edge）。 */
  glow?: SkinInputGlowSettings;
  /** 状态指示染色（失败红点/未读蓝点/空闲灰点/完成对勾）。 */
  statusColors?: SkinStatusColorSettings;
}

export const skinSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  wallpaper: z.string().optional(),
  wallpaperBlur: z.number().min(0).max(60).optional(),
  videoSpeed: z.number().min(0.25).max(4).optional(),
  videoPaused: z.boolean().optional(),
  tint: z
    .string()
    .regex(/^\d{1,3},\d{1,3},\d{1,3}$/u, "tint must be \"r,g,b\"")
    .optional(),
  // partialRecord：enum 键各自可选（z.record 对 enum 键会要求全部键都出现，
  // 而 14 区允许只调其中几个）。
  opacities: z.partialRecord(z.enum(SKIN_ZONE_KEYS), z.number().min(0).max(1)).optional(),
  blurPanel: z.number().min(0).max(60).optional(),
  effect: z.enum(SKIN_EFFECTS).optional(),
  /** 输入框氛围灯（Ambient Edge）。 */
  glow: skinInputGlowSchema.optional(),
  /** 状态指示染色。 */
  statusColors: skinStatusColorSchema.optional(),
});

export const DEFAULT_SKIN_SETTINGS: Required<SkinSettings> = {
  enabled: false,
  wallpaper: "",
  wallpaperBlur: 0,
  videoSpeed: 1,
  videoPaused: false,
  tint: "22,22,22",
  opacities: {},
  blurPanel: 0,
  effect: "none",
  glow: DEFAULT_SKIN_GLOW_SETTINGS,
  statusColors: DEFAULT_SKIN_STATUS_COLORS,
};
