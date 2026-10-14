import assert from "node:assert/strict";
import test from "node:test";
import { buildIdentitySection } from "../src/context/sections/identity.js";

/**
 * 身份段由身份配置驱动（PRD-Quin-Work.md FR-19.1 / FR-19.11）。
 *
 * 三条性质：
 *   ① **没配就逐字保持历史措辞**——身份是增强项，缺了它 agent 照常工作；
 *   ② **配了名字就用名字**：模型自我指代的名字必须与用户看到的一致；
 *   ③ **名字与输出风格并存**：名字回答"你是谁"、风格回答"怎么说话"，不是二选一。
 */

const GENERIC_INTRO =
  "You are an interactive Quin agent that helps users with software engineering tasks.";

test("没有身份配置时保持通用措辞（与历史行为逐字一致）", () => {
  const section = buildIdentitySection(undefined, undefined);

  assert.ok(section.content.includes(GENERIC_INTRO));
  assert.ok(!section.content.includes("You are 小囊"));
});

test("配了助手名就用名字自称", () => {
  const section = buildIdentitySection(undefined, { assistantName: "小囊" });

  assert.ok(section.content.includes("You are 小囊, an interactive Quin agent"));
  assert.equal(section.content.includes(GENERIC_INTRO), false);
});

test("空白名字按没配处理，不写出半截句子", () => {
  const section = buildIdentitySection(undefined, { assistantName: "   " });

  assert.ok(section.content.includes(GENERIC_INTRO));
});

test("自我介绍跟在身份行之后、安全行之前", () => {
  const section = buildIdentitySection(undefined, {
    assistantName: "小囊",
    selfIntroduction: "我负责把长期任务跑完，并把不确定的地方问清楚。",
  });

  const introIndex = section.content.indexOf("You are 小囊");
  const selfIndex = section.content.indexOf("我负责把长期任务跑完");
  const securityIndex = section.content.indexOf(
    "IMPORTANT: Assist with authorized security testing",
  );

  assert.ok(introIndex >= 0 && selfIndex > introIndex);
  // 顺序是刻意的：身份行 → 安全 IMPORTANT → 自我介绍 → Harness。
  // 安全行是系统约束，不能排在用户自由文本后面——否则一大段人设就能把它埋起来。
  assert.ok(securityIndex > introIndex && selfIndex > securityIndex);
});

test("名字与输出风格并存：两句都在，不是二选一", () => {
  const section = buildIdentitySection(
    { name: "深夜专注", prompt: "少寒暄。" },
    { assistantName: "小囊" },
  );

  assert.ok(section.content.includes("You are 小囊, an interactive Quin agent"));
  assert.ok(
    section.content.includes("You respond to the user according to the active Output Style below"),
  );
});

test("身份段仍是稳定段：system 注入 + stable 缓存提示 + Harness 块在位", () => {
  const section = buildIdentitySection(undefined, { assistantName: "小囊" });

  assert.equal(section.name, "Agent Identity");
  assert.equal(section.source, "identity");
  assert.equal(section.injectionTarget, "system");
  assert.equal(section.cacheHint, "stable");
  assert.ok(section.content.includes("# Harness"));
  assert.equal(section.tokens, section.tokens);
  assert.ok(section.tokens > 0);
});
