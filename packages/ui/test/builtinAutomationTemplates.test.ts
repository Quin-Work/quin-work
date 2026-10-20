import assert from "node:assert/strict";
import test from "node:test";
import { isValidCronExpr } from "@quin/services";
import { canVisualizeCronInAutomationEditor } from "../src/settings/automationFormat.js";
import {
  BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES,
  mergeScheduledAutomationTemplates,
} from "../src/settings/builtinAutomationTemplates.js";
import type { ScheduledAutomationTemplate } from "../src/settings/automationTemplateCatalog.js";

/**
 * 内置定时任务模板（本地优先）。
 *
 * 挡的是两个真会出事的问题：
 *   ① **空模板区**：模板原本只来自远端 Client Scenes，自托管 / 离线环境一条都拿不到，
 *      页面就剩「无可用模板」——本地优先产品最不该出现的空态；
 *   ② **点了模板却被静默改写**：调度表达式不是 5 段、或编辑器可视化不了时，
 *      用户点开新建页还没动手，cron 就已经不是模板里那条了。
 */

function remoteTemplate(id: string): ScheduledAutomationTemplate {
  return {
    id,
    icon: "file",
    cronExpr: "0 9 * * *",
    title: { cn: `远端 ${id}`, en: `Remote ${id}` },
    description: { cn: "远端描述", en: "Remote description" },
    prompt: { cn: "远端提示词", en: "Remote prompt" },
  };
}

test("内置模板：十五条都在，且带完整中英文案与编辑得动的 5 段调度", () => {
  assert.equal(BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.length, 15);

  for (const template of BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES) {
    assert.ok(template.title.cn?.trim(), `${template.id} 缺中文标题`);
    assert.ok(template.title.en?.trim(), `${template.id} 缺英文标题`);
    assert.ok(template.description.cn?.trim(), `${template.id} 缺中文描述`);
    assert.ok(template.description.en?.trim(), `${template.id} 缺英文描述`);
    assert.ok(template.prompt.cn?.trim(), `${template.id} 缺中文提示词`);
    assert.ok(template.prompt.en?.trim(), `${template.id} 缺英文提示词`);

    assert.equal(isValidCronExpr(template.cronExpr), true, `${template.id} 的 cron 非法`);
    assert.equal(
      canVisualizeCronInAutomationEditor(template.cronExpr),
      true,
      `${template.id} 的 cron 不能被编辑器无损可视化：${template.cronExpr}`,
    );
  }

  const ids = BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.map((template) => template.id);
  assert.equal(new Set(ids).size, ids.length, "内置模板 id 必须唯一");
});

test("内置模板：保留原有三条工作模板", () => {
  const byTitle = new Map(
    BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.map((template) => [template.title.cn, template]),
  );

  assert.equal(
    byTitle.get("每日简报")?.prompt.cn,
    "给我一份晨间简报，包含我的日程安排、重要未读邮件，以及今天需要我关注的事项。",
  );
  assert.equal(byTitle.get("每周回顾")?.prompt.cn, "回顾我本周的工作，并起草一份简短的状态更新。");
  assert.equal(
    byTitle.get("跟进监控")?.prompt.cn,
    "查看最近的电子邮箱和日历活动，突出重要变化，并标记任何需要我关注的事项。",
  );
});

test("内置模板：包含产品清单中的 12 条生活 / 效率模板", () => {
  const titles = BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.map((template) => template.title.cn);

  for (const expected of [
    "每日 AI 新闻推送",
    "每日 5 个英语单词",
    "每日儿童睡前故事",
    "每周工作周报",
    "经典电影推荐",
    "历史上的今天",
    "每日一个为什么",
    "父母联系提醒",
    "体检预约提醒",
    "面试准备提醒",
    "会议前准备",
    "可爱萌宠手机壁纸",
  ]) {
    assert.ok(titles.includes(expected), `缺少内置模板：${expected}`);
  }
});

test("合并：远端为空时模板区不为空（十五条内置），远端同 id 被内置覆盖", () => {
  const onlyBuiltin = mergeScheduledAutomationTemplates([]);
  assert.deepEqual(
    onlyBuiltin.map((template) => template.id),
    BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.map((template) => template.id),
  );

  const withRemote = mergeScheduledAutomationTemplates([
    remoteTemplate("builtin-daily-briefing"),
    remoteTemplate("remote-only"),
  ]);
  assert.deepEqual(
    withRemote.map((template) => template.id),
    [...BUILTIN_SCHEDULED_AUTOMATION_TEMPLATES.map((template) => template.id), "remote-only"],
    "内置模板必须排在最前，远端同 id 不重复出现",
  );
  assert.equal(
    withRemote[0]?.title.cn,
    "每日简报",
    "同 id 冲突时保留内置文案，不能被远端覆盖成空条目",
  );
});
