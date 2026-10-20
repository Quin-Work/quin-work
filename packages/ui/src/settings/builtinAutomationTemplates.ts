import type { ScheduledAutomationTemplate } from "@/settings/automationTemplateCatalog.js";

/**
 * 内置定时任务模板（本地优先）。
 *
 * 为什么必须有这一份：定时模板目录原本只来自远端 Client Scenes 接口
 * （`QUIN_CLIENT_SCENES_URL`），自托管 / 离线 / 内网环境拿不到任何模板，
 * 页面就只剩"无可用模板"——那是本地优先产品最不该出现的空态。
 *
 * 与远端目录**合并**而不是二选一：内置模板永远在（每天可用），
 * 远端同 id 覆盖文案与调度，便于以后用服务端配置调整推荐位。
 *
 * 调度表达式必须是 5 段且能被自动化编辑器无损可视化（`canVisualizeCronInAutomationEditor`），
 * 否则用户点开模板后、还没编辑就会被静默改写——用例里钉住了这一条。
 *
 * 2026-10-20：按产品提供的模板清单补齐 12 条生活 / 效率类模板，
 * 与原有 3 条工作类模板一起构成默认模板墙。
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
  {
    id: "builtin-daily-ai-news",
    icon: "newspaper",
    cronExpr: "0 8 * * *",
    title: { cn: "每日 AI 新闻推送", en: "Daily AI news digest" },
    description: {
      cn: "关注当天 AI 领域的重要动态，筛选值得读的新闻与进展。",
      en: "Catch up on the day's important AI news, releases, and breakthroughs.",
    },
    prompt: {
      cn: "帮我汇总今天 AI 领域的重要动态，挑出最值得关注的新闻、模型发布和行业进展，并简要说明它们的影响。",
      en: "Summarize today's most important AI news, model releases, and industry updates, and briefly explain why they matter.",
    },
  },
  {
    id: "builtin-daily-english-words",
    icon: "languages",
    cronExpr: "0 9 * * *",
    title: { cn: "每日 5 个英语单词", en: "5 English words a day" },
    description: {
      cn: "每天推荐 5 个高频实用英语单词，附例句与记忆提示。",
      en: "Learn five high-frequency English words with examples and memory tips.",
    },
    prompt: {
      cn: "每天推荐 5 个高频实用的英语单词，给出音标、中文释义、例句和一个记忆提示。",
      en: "Recommend five high-frequency, practical English words with pronunciation, meaning, example sentences, and a memory tip.",
    },
  },
  {
    id: "builtin-bedtime-story",
    icon: "moon",
    cronExpr: "0 20 * * *",
    title: { cn: "每日儿童睡前故事", en: "Bedtime story every day" },
    description: {
      cn: "生成 3-5 分钟可读的温和睡前故事，适合亲子共读。",
      en: "Get a gentle 3–5 minute bedtime story for parent-child reading.",
    },
    prompt: {
      cn: "讲一个适合儿童睡前听的温和故事，长度 3-5 分钟，语言简单温暖，结尾让人安心入睡。",
      en: "Tell a gentle bedtime story for children, 3–5 minutes long, with simple warm language and a calming ending.",
    },
  },
  {
    id: "builtin-weekly-work-report",
    icon: "file",
    cronExpr: "0 17 * * 5",
    title: { cn: "每周工作周报", en: "Weekly work report" },
    description: {
      cn: "每周五汇总仓库 PR 与 Issue 进展，起草一份工作周报。",
      en: "Every Friday, summarize PR and issue progress and draft a weekly report.",
    },
    prompt: {
      cn: "汇总本周仓库的 PR、Issue 和提交进展，整理已完成事项、进行中的工作和风险，并起草一份简洁的工作周报。",
      en: "Summarize this week's pull requests, issues, and commits, then draft a concise weekly work report covering completed work, ongoing items, and risks.",
    },
  },
  {
    id: "builtin-classic-movie",
    icon: "film",
    cronExpr: "0 20 * * 6",
    title: { cn: "经典电影推荐", en: "Classic movie pick" },
    description: {
      cn: "推荐一部高分经典电影，简要介绍剧情与看点。",
      en: "Get a highly rated classic film with a short plot and highlight summary.",
    },
    prompt: {
      cn: "推荐一部高分经典电影，简要介绍剧情、主创和值得观看的亮点，并说明适合什么样的心情观看。",
      en: "Recommend a highly rated classic film, briefly covering its plot, key creators, highlights, and what mood it suits.",
    },
  },
  {
    id: "builtin-today-in-history",
    icon: "landmark",
    cronExpr: "0 7 * * *",
    title: { cn: "历史上的今天", en: "Today in history" },
    description: {
      cn: "从科技、电影、音乐等领域挑选今天发生的重要事件。",
      en: "Discover notable events that happened today in tech, film, music, and more.",
    },
    prompt: {
      cn: "介绍历史上的今天在科技、电影、音乐等领域发生的重要事件，挑选 3-5 条并说明它们的影响。",
      en: "Share 3–5 notable events that happened on today's date in technology, film, music, and other fields, and explain their impact.",
    },
  },
  {
    id: "builtin-daily-why",
    icon: "lightbulb",
    cronExpr: "0 10 * * *",
    title: { cn: "每日一个为什么", en: "A question a day" },
    description: {
      cn: "每天抛出一个有趣问题，先提问再给出通俗解答。",
      en: "Get one intriguing question each day, followed by a clear explanation.",
    },
    prompt: {
      cn: "每天提出一个有趣的“为什么”问题，先不要给答案，等我回应后再用通俗易懂的方式解释。",
      en: 'Ask one interesting "why" question each day. Don\'t reveal the answer until I respond, then explain it clearly.',
    },
  },
  {
    id: "builtin-parents-call",
    icon: "alarm",
    cronExpr: "0 10 * * 0",
    title: { cn: "父母联系提醒", en: "Call your parents" },
    description: {
      cn: "每周日 10:00 提醒你给家人打电话，聊聊近况。",
      en: "A Sunday 10:00 reminder to call your family and catch up.",
    },
    prompt: {
      cn: "每周日上午 10 点提醒我给父母打电话，并给我几个可以聊的话题，比如近况、健康和最近的生活。",
      en: "Remind me every Sunday at 10 AM to call my parents, and suggest a few conversation starters about health, life, and recent news.",
    },
  },
  {
    id: "builtin-health-checkup",
    icon: "calendar-check",
    // 固定日期的一次性提醒无法在编辑器里无损回显（月/日 cron 存在年度重复歧义），
    // 因此模板使用“每月 21 日”的可持续提醒。
    cronExpr: "0 7 21 * *",
    title: { cn: "体检预约提醒", en: "Health checkup reminder" },
    description: {
      cn: "每月 21 日提醒你确认体检预约与需要准备的材料。",
      en: "A monthly reminder to confirm your checkup appointment and prepare.",
    },
    prompt: {
      cn: "提醒我确认体检预约的时间和地点，并列出需要准备的材料和注意事项。",
      en: "Remind me to confirm my health checkup appointment time and location, and list what I need to prepare and keep in mind.",
    },
  },
  {
    id: "builtin-interview-prep",
    icon: "message",
    cronExpr: "0 */2 * * *",
    title: { cn: "面试准备提醒", en: "Interview prep reminder" },
    description: {
      cn: "每 2 小时提醒你复习题型、项目经历和知识点。",
      en: "Every two hours, review interview questions, projects, and key concepts.",
    },
    prompt: {
      cn: "每 2 小时提醒我准备面试，帮我复习常见的面试题型、梳理项目经历，并抽查一个我可能被问到的知识点。",
      en: "Every two hours, remind me to prepare for interviews by reviewing common question types, refining my project stories, and quizzing me on a likely question.",
    },
  },
  {
    id: "builtin-meeting-prep",
    icon: "list-checks",
    cronExpr: "0 9 * * 1-5",
    title: { cn: "会议前准备", en: "Meeting prep" },
    description: {
      cn: "每个工作日早上提醒你整理当天的会议议题和材料。",
      en: "A weekday morning reminder to organize today's meeting topics and materials.",
    },
    prompt: {
      cn: "每个工作日早上提醒我整理当天的会议议题、需要准备的材料和想确认的问题，帮我快速列出待办。",
      en: "Each weekday morning, remind me to organize the day's meeting topics, materials, and questions, and help me list quick action items.",
    },
  },
  {
    id: "builtin-pet-wallpaper",
    icon: "image",
    cronExpr: "0 8 * * *",
    title: { cn: "可爱萌宠手机壁纸", en: "Cute pet phone wallpaper" },
    description: {
      cn: "随机从 7 种不同风格中挑选一种，生成萌宠壁纸。",
      en: "Generate a cute pet wallpaper from one of seven randomly picked styles.",
    },
    prompt: {
      cn: "随机从 7 种不同的插画风格中挑选一种，生成一张可爱萌宠主题的手机壁纸，并说明这次的风格特点。",
      en: "Pick one of seven illustration styles at random and generate a cute pet-themed phone wallpaper, then describe the style you chose.",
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
