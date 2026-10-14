import assert from "node:assert/strict";
import test from "node:test";
import { buildRequestUserContextSection } from "../src/context/sections/request-user-context.js";
import { buildSubagentIdentityInheritance } from "../src/subagent/context-builder.js";

/**
 * USER.md 进 meta_user 段（PRD-Quin-Work.md FR-19.11 / 19.12）与子代理继承（FR-19.14）。
 *
 * 两条性质：
 *   ① **USER.md 的权威性要写在 prompt 里**：它是用户显式声明，记忆是系统推断的；
 *      模型只能从文字里知道这件事，光把两段并排放上去等于让它自己猜；
 *   ② **不装样子**：没配就什么都不注入，而不是注入一个空标题。
 */

test("USER.md 正文进 meta_user 段，且写明它优先于推断出来的记忆", () => {
  const section = buildRequestUserContextSection({
    userProfile: "习惯先看结论；不要在我没要求时重构。",
    userProfilePath: "/home/u/.quin/identity/USER.md",
  });

  assert.ok(section);
  assert.equal(section.injectionTarget, "meta_user");
  assert.ok(section.content.includes("/home/u/.quin/identity/USER.md"));
  assert.ok(section.content.includes("习惯先看结论"));
  assert.match(section.content, /authoritative over anything inferred from memory/);
});

test("没配 USER.md 时与历史行为一致：什么都不多注入", () => {
  for (const profile of [undefined, "", "   "]) {
    assert.equal(buildRequestUserContextSection({ userProfile: profile }), null);
  }
});

test("USER.md 与记忆索引并列时各占一段，顺序是记忆在前、画像在后", () => {
  const section = buildRequestUserContextSection({
    memoryIndexContent: "- [部署流程](deploy.md) — 蓝绿发布",
    memoryRoot: "/data/memories",
    userProfile: "我在意的是结论。",
  });

  assert.ok(section);
  const memoryIndex = section.content.indexOf("MEMORY.md");
  const profileIndex = section.content.indexOf("我在意的是结论");
  assert.ok(memoryIndex >= 0 && profileIndex > memoryIndex);
});

test("子代理继承助手名与称呼；没配名字就不注入（不编造）", () => {
  const withAddress = buildSubagentIdentityInheritance({
    assistantName: "小囊",
    userAddress: "老板",
  });
  assert.ok(withAddress);
  assert.match(withAddress, /You work as 小囊/);
  assert.match(withAddress, /「老板」/);

  const nameOnly = buildSubagentIdentityInheritance({ assistantName: "小囊" });
  assert.ok(nameOnly);
  assert.match(nameOnly, /You work as 小囊/);
  // 称呼没配就不提，绝不编一个出来。
  assert.equal(nameOnly.includes("Address the user as"), false);

  assert.equal(buildSubagentIdentityInheritance(undefined), null);
  assert.equal(buildSubagentIdentityInheritance({ assistantName: "   " }), null);
});
