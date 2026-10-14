import type { ScheduledAutomationTemplate } from "@/settings/automationTemplateCatalog.js";

/**
 * 内置定时任务模板（本地优先）。
 *
 * 为什么必须有这一份：定时模板目录原本只来自远端 Client Scenes 接口
 * （`QUIN_CLIENT_SCENES_URL`），自托管 / 离线 / 内网环境拿不到任何模板，
 * 页面就只剩"无可用模板"——那是本地优先产品最不该出现的空态。
 *
 * 与远端目录**合并**而不是二选一：内置的三条永远在（每天可用），
 * 远端同 id 覆盖文案与调度，便于以后用服务端配置调整推荐位。
 *
 * 调度表达式必须是 5 段且能被自动化编辑器无损可视化（`canVisualizeCronInAutomationEditor`），
 * 否则用户点开模板后、还没编辑就会被静默改写——用例里钉住了这一条。
 */
export const BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES: readonly ScheduledAutomationTemplate[] = [
  {
    id: "builtin-daily-briefing",
    icon: "target",
    // 每天早上 8:00（工作日与周末都需要晨间简报，所以是每天）。
    cronExpr: "0 8 * * *",
    title: { cn: "每日简报", en: "Daily briefing" },
    description: {
      cn: "每天早上 8 点汇总日程、重要未读邮件，以及今天需要你关注的事项。",
      en: "Every day at 8am: your schedule, important unread mail, and what needs your attention today.",
    },
    prompt: {
      cn: "给我一份晨间简报，包含我的日程安排、重要未读邮件，以及今天需要我关注的事项。",
      en: "Give me a morning briefing with my schedule, the important unread email, and anything I should watch today.",
    },
  },
  {
    id: "builtin-weekly-review",
    icon: "list",
    // 周五 17:00：赶在下班前把一周收口，状态更新可以直接发出去。
    cronExpr: "0 17 * * 5",
    title: { cn: "每周回顾", en: "Weekly review" },
    description: {
      cn: "每周五 17 点回顾本周工作，并起草一份简短的状态更新。",
      en: "Every Friday at 5pm: review the week and draft a short status update.",
    },
    prompt: {
      cn: "回顾我本周的工作，并起草一份简短的状态更新。",
      en: "Review my week and draft a short status update.",
    },
  },
  {
    id: "builtin-follow-up-monitor",
    icon: "activity",
    // 每天 18:00：一天结束时检查邮件与日历，把变化与待跟进项捞出来。
    cronExpr: "0 18 * * *",
    title: { cn: "跟进监控", en: "Follow-up monitor" },
    description: {
      cn: "每天 18 点检查最近的邮件与日历活动，突出重要变化并标出待跟进事项。",
      en: "Every day at 6pm: check recent email and calendar activity, flag important changes and follow-ups.",
    },
    prompt: {
      cn: "查看最近的电子邮箱和日历活动，突出重要变化，并标记任何需要我关注的事项。",
      en: "Look at my recent email and calendar activity, highlight important changes, and flag anything that needs my attention.",
    },
  },
];

/** 内置模板优先；远端目录里同 id 的条目被内置覆盖，其余按原顺序追加。 */
export function mergeScheduledAutomationTemplates(
  remoteTemplates: readonly ScheduledAutomationTemplate[],
): ScheduledAutomationTemplate[] {
  const builtinIds = new Set(BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.map((template) => template.id));
  return [
    ...BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES,
    ...remoteTemplates.filter((template) => !builtinIds.has(template.id)),
  ];
}
