import type { ConversationSharePreview } from "@luan/shared";

/**
 * 分享落地页共享的两个类型（从 `ConversationShareLandingPage.tsx` 抽出来）。
 *
 * 页面、状态页与文案表都要用它们：放在任一个组件文件里都会让另外两方反向 import，
 * 那会形成组件之间的循环依赖（架构门禁 forbidCycles 会红）。
 */

export type ConversationShareLandingLocale = "zh-CN" | "en-US";

export type ConversationShareLandingState =
  | { kind: "loading" }
  | { kind: "login_required" }
  | { kind: "ready"; preview: ConversationSharePreview }
  | { kind: "error"; error: string };
