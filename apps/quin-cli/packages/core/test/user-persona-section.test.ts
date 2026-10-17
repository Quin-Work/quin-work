import assert from "node:assert/strict";
import test from "node:test";
import { buildUserPersonaContent, type UserPersona } from "@quin/shared";
import { buildUserPersonaSection } from "../src/context/sections/user-persona.js";

/**
 * 称呼与身份（PRD-Quin-Work.md N7 / FR-19.1 / FR-19.2）。
 *
 * 三条性质：
 *   ① **助手名有默认值、用户称呼没有**——这个不对称是刻意的（见下面第一条用例）；
 *   ② **名字原样保留**（内容不翻译），脚手架用英文（指令遵循更稳）；
 *   ③ **人设能改变行为策略**：`autonomy` 必须落成"何时先问"这类可执行规则，
 *      而不是"请更主动一些"这种没法验收的形容词。
 */

test("两个名字的默认值刻意不对称：助手名有默认「Quin」，用户称呼绝不凭空编", () => {
  // FR-19.1：助手名默认 "Quin"（packages/shared/src/persona.ts 的 DEFAULT_ASSISTANT_NAME，
  // 品牌迁移轮次 2：「小囊」为 Luan 时代旧名，已随迁移统一为 "Quin"）——所以**即使一个字段
  // 都没配**，段落里也有名字行。
  const blank = buildUserPersonaContent(undefined);
  assert.match(blank, /Introduce yourself as "Quin"/);

  // FR-19.2：未配置时**不得**出现任何对用户的称呼（"不擅自编造称呼"）。
  for (const persona of [undefined, {}, { userName: "   " }, { userName: "" }] as const) {
    const content = buildUserPersonaContent(persona);
    assert.equal(
      content.includes("Address the user as"),
      false,
      `不该凭空给用户编称呼：${JSON.stringify(persona)}`,
    );
  }
});

test("助手名可配置：显式值覆盖默认，空白值回落到默认", () => {
  assert.match(buildUserPersonaContent({ assistantName: "Quin Work" }), /"Quin Work"/);
  // 只写空白等于没写——回落默认，而不是注入一个空名字。
  assert.match(buildUserPersonaContent({ assistantName: "   " }), /"Quin"/);
});

test("段落恒存在：默认名字让这一段的注入不再依赖「用户配没配」", () => {
  assert.notEqual(buildUserPersonaSection(undefined), null);
  assert.notEqual(buildUserPersonaSection({}), null);
  // 仍然只带名字行，不因为"有段落了"就顺手补上用户称呼。
  assert.equal(buildUserPersonaSection({ userName: "   " })?.content.includes("Address the user"), false);
});

test("称呼：用户的中文名原样保留，脚手架是英文指令", () => {
  const content = buildUserPersonaContent({ assistantName: "Quin Work", userName: "老板" });

  assert.match(content, /Introduce yourself as "Quin Work"/);
  assert.match(content, /Address the user as "老板"/);
  assert.match(content, /^# Addressing and working style/);
  assert.ok(content.startsWith("# Addressing"), "标题要在最前面");
});

test("行为策略落成可执行规则：三种自主度各自说清何时先问", () => {
  const lines = (autonomy: UserPersona["autonomy"]) => buildUserPersonaContent({ autonomy });

  assert.match(lines("ask-first"), /wait for confirmation before taking actions with side effects/);
  assert.match(lines("act-first"), /Only stop to ask when an action is destructive, irreversible/);
  assert.match(lines("balanced"), /confirm before destructive or irreversible actions/);

  // 三者在文本上必须彼此不同，否则"策略"就只是个装饰字段。
  assert.notEqual(lines("ask-first"), lines("balanced"));
  assert.notEqual(lines("balanced"), lines("act-first"));
});

test("语气：五种语气各自成句；简洁与正式不是同一句话", () => {
  const concise = buildUserPersonaContent({ tone: "concise" });
  const formal = buildUserPersonaContent({ tone: "formal" });

  assert.match(concise, /Skip pleasantries/);
  assert.match(formal, /respectful, professional register/);
  assert.notEqual(concise, formal);

  // 温和语气也不能要求"报喜不报忧"：失败仍然要如实说。
  assert.match(buildUserPersonaContent({ tone: "warm" }), /never soften a factual failure/);
});

test("段落元数据：作为稳定 system 段注入（语气与行为策略不该被当成动态上下文丢掉）", () => {
  const section = buildUserPersonaSection({ userName: "老板", tone: "concise" });

  assert.ok(section, "配了字段就该有段落");
  assert.equal(section?.source, "user_persona");
  assert.equal(section?.injectionTarget, "system");
  assert.equal(section?.cacheHint, "stable");
  assert.ok(section?.content.startsWith(section.preview ?? ""), "preview 必须是正文前缀");
  assert.ok((section?.tokens ?? 0) > 0);
});
