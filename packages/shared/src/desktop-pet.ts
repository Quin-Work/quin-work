import { z } from "zod";

/** 任务标识上限：主进程与渲染层双重校验。 */
export const PET_TASK_ID_MAX_CHARS = 128;
/** 任务标题上限：超出截断，避免气泡被恶意/异常长标题撑爆。 */
export const PET_TASK_TITLE_MAX_CHARS = 200;
export const PET_POPUP_MIN_WIDTH = 64;
export const PET_POPUP_MAX_WIDTH = 388;
export const PET_POPUP_MIN_HEIGHT = 48;
export const PET_POPUP_MAX_HEIGHT = 736;
/** 右键菜单窗口宽度：300 卡片 + 左右各 12px 透明槽（供阴影渲染）。 */
export const PET_MENU_WIDTH = 324;
/** 菜单窗口初始高度；渲染层用 ResizeObserver 测量后会立即纠正为内容实际高度。 */
export const PET_MENU_HEIGHT = 308;
/** 菜单尺寸上报的合法范围：挡异常输入，不影响正常内容增长。 */
export const PET_MENU_MIN_WIDTH = 200;
export const PET_MENU_MAX_WIDTH = 600;
export const PET_MENU_MIN_HEIGHT = 100;
export const PET_MENU_MAX_HEIGHT = 800;

/**
 * 右键菜单动作；菜单渲染层、preload 与主进程校验共用同一白名单。
 * 菜单共六项操作，按「窗口 / 勿扰 / 生命周期」三组展示。
 */
export const DESKTOP_PET_MENU_ACTIONS = [
  "open",
  "hide",
  "reset-position",
  "dnd",
  "settings",
  "disable",
] as const;
export type DesktopPetMenuAction = (typeof DESKTOP_PET_MENU_ACTIONS)[number];

/** 运行时校验菜单动作，主进程只接受白名单内的值。 */
export function isDesktopPetMenuAction(value: unknown): value is DesktopPetMenuAction {
  return (
    typeof value === "string" &&
    (DESKTOP_PET_MENU_ACTIONS as readonly string[]).includes(value)
  );
}

/** 菜单打开通知携带的即时状态：勿扰文案需要在每次打开时刷新，避免常驻页面过期。 */
export interface DesktopPetMenuOpenedPayload {
  dndActive: boolean;
}

export const DesktopPetChannels = {
  // 主体宠物窗口
  State: "quin:desktop-pet-state",
  /** 渲染层上报当前图集单元（row/col），主进程据此查该单元格热区。 */
  FrameHitTest: "quin:desktop-pet-frame-hit-test",
  /** 渲染层切换动画/刷新帧后请求主进程强制重绘，清除透明窗口的合成残影。 */
  RequestRedraw: "quin:desktop-pet-request-redraw",
  IntroStarted: "quin:desktop-pet-intro-started",
  CompleteIntro: "quin:desktop-pet-complete-intro",
  WalkStarted: "quin:desktop-pet-walk-started",
  WalkEnded: "quin:desktop-pet-walk-ended",
  /** 主进程 → 宠物页：平移中碰到工作区边界反向，渲染层据此切换行走行。 */
  WalkDirectionChanged: "quin:desktop-pet-walk-direction-changed",
  /** 主进程 → 宠物页：本次走动被拒绝（设置关闭）或中途终止，渲染层回到站立。 */
  WalkRejected: "quin:desktop-pet-walk-rejected",
  Drag: "quin:desktop-pet-drag",
  /** 宠物页右键：通知主进程打开自绘右键菜单窗口。 */
  OpenMenu: "quin:desktop-pet-open-menu",
  /** 菜单页 Esc / 点击外部请求关闭；主进程仍会做失焦防护校验。 */
  DismissMenu: "quin:desktop-pet-dismiss-menu",
  /** 菜单项点击：携带六项动作之一。 */
  MenuAction: "quin:desktop-pet-menu-action",
  /** 菜单渲染层测量内容尺寸后上报；主进程据此调整窗口并重新定位。 */
  MenuResize: "quin:desktop-pet-menu-resize",
  /** 主进程 → 菜单页：每次打开时刷新勿扰文案与主题。 */
  MenuOpened: "quin:desktop-pet-menu-opened",
  SleepPhase: "quin:desktop-pet-sleep-phase",
  SleepEnded: "quin:desktop-pet-sleep-ended",
  /** 宠物页上报「用户与宠物发生了交互」，主进程据此重置系统级空闲基线。 */
  ReportActivity: "quin:desktop-pet-report-activity",
  /** 主进程 → 宠物页：系统级空闲达到阈值，请求走动或睡眠。 */
  IdleTrigger: "quin:desktop-pet-idle-trigger",
  AssetError: "quin:desktop-pet-asset-error",
  /** 主进程下发视线格（{row, col} | null）；null 表示死区/窗口外，回落到正面。 */
  LookDirection: "quin:desktop-pet-look-direction",
  // 任务气泡
  TaskPopupState: "quin:desktop-pet-task-popup-state",
  TaskPopupResize: "quin:desktop-pet-task-popup-resize",
  TaskPopupDismiss: "quin:desktop-pet-task-popup-dismiss",
  TaskPopupOpenMain: "quin:desktop-pet-task-popup-open-main",
  TaskPopupAction: "quin:desktop-pet-task-popup-action",
  TaskPopupActionResult: "quin:desktop-pet-task-popup-action-result",
  // 主窗口桥
  SyncTaskSnapshot: "quin:desktop-pet-sync-task-snapshot",
  TaskAction: "quin:desktop-pet-task-action",
  TaskActionResult: "quin:desktop-pet-task-action-result",
  GetState: "quin:desktop-pet-get-state",
  GetBootState: "quin:desktop-pet-get-boot-state",
  StateChanged: "quin:desktop-pet-state-changed",
  // 气泡主题
  SyncTheme: "quin:desktop-pet-sync-theme",
  ThemeChanged: "quin:desktop-pet-theme-changed",
  GetTheme: "quin:desktop-pet-get-theme",
} as const;

/** 气泡跟随主应用的 Zai 皮肤；旧版 light/dark 仍可作为输入，读取时归一。 */
export type DesktopPetTheme = "light" | "dark" | "zai-light" | "zai-dark";

/** 实际生效的皮肤名：旧值 light/dark 分别归一为 zai-light/zai-dark。 */
export type DesktopPetThemeSkin = "zai-light" | "zai-dark";

/** 判断外部输入是否为合法的桌宠主题值。 */
export function isDesktopPetTheme(value: unknown): value is DesktopPetTheme {
  return (
    value === "light" || value === "dark" || value === "zai-light" || value === "zai-dark"
  );
}

/** 把旧值 light/dark 归一为当前皮肤名；未知输入回落到深色皮肤。 */
export function normalizeDesktopPetTheme(theme: unknown): DesktopPetThemeSkin {
  if (theme === "zai-light" || theme === "light") return "zai-light";
  return "zai-dark";
}

export const petTaskStatusSchema = z.enum(["running", "completed", "error", "attention"]);
export type PetTaskStatus = z.infer<typeof petTaskStatusSchema>;

const permissionOptionSchema = z.object({
  optionId: z.string().min(1).max(128),
  label: z.string().min(1).max(120),
  variant: z.enum(["allow", "deny", "neutral"]),
});

const interactionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("permission"),
    interactionId: z.string().min(1).max(128),
    summary: z.string().max(2_000),
    freeText: z.boolean(),
    options: z.array(permissionOptionSchema).max(8),
  }),
  z.object({
    kind: z.literal("userInput"),
    interactionId: z.string().min(1).max(128),
    prompt: z.string().max(2_000),
    freeText: z.boolean(),
    questions: z
      .array(
        z.object({
          question: z.string().max(2_000),
          header: z.string().max(200),
          multiSelect: z.boolean(),
          options: z
            .array(
              z.object({
                value: z.string().max(512),
                label: z.string().max(200),
                description: z.string().max(512).optional(),
              }),
            )
            .max(20),
        }),
      )
      .max(20),
  }),
]);

export type PetPermissionInteraction = Extract<
  z.infer<typeof interactionSchema>,
  { kind: "permission" }
>;
export type PetUserInputInteraction = Extract<
  z.infer<typeof interactionSchema>,
  { kind: "userInput" }
>;
export type PetInteraction = PetPermissionInteraction | PetUserInputInteraction;

export const desktopPetTaskSchema = z.object({
  threadId: z.string().min(1),
  title: z.string(),
  status: petTaskStatusSchema,
  attentionCount: z.number().int().min(0).max(999).optional(),
  interaction: interactionSchema.nullable().optional(),
});

export interface PetTask {
  threadId: string;
  title: string;
  status: PetTaskStatus;
  attentionCount?: number;
  interaction?: PetInteraction | null;
}

/** 主进程/气泡共用的宽松清洗：超长截断，非法 status 或交互直接拒绝整条任务。 */
export function sanitizePetTask(input: unknown): PetTask | null {
  const parsed = desktopPetTaskSchema.safeParse(input);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    threadId: parsed.data.threadId.slice(0, PET_TASK_ID_MAX_CHARS),
    title: parsed.data.title.slice(0, PET_TASK_TITLE_MAX_CHARS),
  };
}

export interface DesktopPetBounds {
  displayId: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DesktopPetState {
  generation: number;
  baseMode: "loading" | "intro" | "idle";
  /** 真正处于 running 的任务数（不含 attention/error/completed）。 */
  taskRunningCount: number;
  taskCompletionToken: number;
  /** 需要用户处理的会话数（权限/提问），大于 0 时渲染层循环 waiting。 */
  attentionCount?: number;
  /** 错误边沿 token：仅在错误任务数从 0 变为 >0 时递增，渲染层据此播放一次 failed。 */
  taskErrorToken?: number;
  introCompleted: boolean;
  /** 勿扰是否生效；为真时渲染层不触发走动与睡眠。 */
  dndActive: boolean;
}

/** 桌宠走动方向；主进程平移与渲染层行走行共用。 */
export type DesktopPetWalkDirection = "left" | "right";

/** 系统级空闲触发的动作：走动或入睡。 */
export type DesktopPetIdleAction = "walk" | "sleep";

/** 主进程空闲触发载荷：走动时附带方向，睡眠时 direction 缺省。 */
export interface DesktopPetIdleTrigger {
  action: DesktopPetIdleAction;
  direction?: DesktopPetWalkDirection;
}

/** 边界反向通知载荷：只携带新方向，走动时长仍由状态机掌控。 */
export interface DesktopPetWalkDirectionPayload {
  direction: DesktopPetWalkDirection;
}

/** 气泡尾巴朝向：left 指尾巴在卡片左侧（气泡位于宠物右侧），none 表示不显示。 */
export type DesktopPetPopupTailSide = "left" | "right" | "none";

/** 气泡指向宠物的小尾巴几何；offset 为尾巴尖端中心到气泡窗口顶部的距离（px）。 */
export interface DesktopPetPopupTail {
  side: DesktopPetPopupTailSide;
  offset: number;
}

/** 气泡的展开态由气泡页本地管理，主进程只负责任务事实与尾巴几何。 */
export interface DesktopPetTaskPopupState {
  tasks: PetTask[];
  /** 指向宠物的小尾巴；缺省视为不显示（兼容旧广播/旧渲染页）。 */
  tail?: DesktopPetPopupTail;
}

export type DesktopPetActionResult = {
  requestId: string;
  status: "success" | "handled" | "failed";
  message?: string;
};

export interface DesktopPetAvailability {
  supported: boolean;
  enabled: boolean;
  sessionDisabled: boolean;
}

export interface DesktopPetBootState {
  introCompleted: boolean;
}
