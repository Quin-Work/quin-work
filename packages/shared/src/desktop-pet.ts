import { z } from "zod";

/** 任务标识上限：主进程与渲染层双重校验。 */
export const PET_TASK_ID_MAX_CHARS = 128;
/** 任务标题上限：超出截断，避免气泡被恶意/异常长标题撑爆。 */
export const PET_TASK_TITLE_MAX_CHARS = 200;
export const PET_POPUP_MIN_WIDTH = 64;
export const PET_POPUP_MAX_WIDTH = 388;
export const PET_POPUP_MIN_HEIGHT = 48;
export const PET_POPUP_MAX_HEIGHT = 736;
export const PET_MENU_WIDTH = 324;
export const PET_MENU_HEIGHT = 169;

export const DesktopPetChannels = {
  // 主体宠物窗口
  State: "quin:desktop-pet-state",
  FrameHitTest: "quin:desktop-pet-frame-hit-test",
  /** 渲染层切换动画/刷新帧后请求主进程强制重绘，清除透明窗口的合成残影。 */
  RequestRedraw: "quin:desktop-pet-request-redraw",
  IntroStarted: "quin:desktop-pet-intro-started",
  CompleteIntro: "quin:desktop-pet-complete-intro",
  WalkStarted: "quin:desktop-pet-walk-started",
  WalkEnded: "quin:desktop-pet-walk-ended",
  Drag: "quin:desktop-pet-drag",
  OpenMenu: "quin:desktop-pet-open-menu",
  MenuAction: "quin:desktop-pet-menu-action",
  SleepPhase: "quin:desktop-pet-sleep-phase",
  SleepEnded: "quin:desktop-pet-sleep-ended",
  AssetError: "quin:desktop-pet-asset-error",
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
  // 气泡/菜单主题
  SyncTheme: "quin:desktop-pet-sync-theme",
  ThemeChanged: "quin:desktop-pet-theme-changed",
  GetTheme: "quin:desktop-pet-get-theme",
} as const;

/** 气泡与菜单跟随主应用的两套主题。 */
export type DesktopPetTheme = "light" | "dark";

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
  taskRunningCount: number;
  taskCompletionToken: number;
  introCompleted: boolean;
}

/** 气泡的展开态由气泡页本地管理，主进程只负责任务事实。 */
export interface DesktopPetTaskPopupState {
  tasks: PetTask[];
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
