import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMX_POLICY_KEY,
  BOOLEAN_POLICY_KEYS,
  REGISTRY_VALUE_MAP,
  buildAdmxTemplate,
} from "@luan/adapters/config";

/**
 * 组策略模板的生成（PRD-Luan-Work.md FR-9.11）。
 *
 * 最要紧的一条：**模板与读取侧共用同一份映射**。两边各写一份的后果是"组策略里配了、
 * 程序读不到"，而管理员只会怀疑自己配错了——所以这里逐个值名核对模板确实含有它。
 */

test("模板覆盖读取侧认识的全部值名（映射只有一个来源）", () => {
  const template = buildAdmxTemplate();
  assert.deepEqual([...template.valueNames].sort(), Object.keys(REGISTRY_VALUE_MAP).sort());
  for (const valueName of template.valueNames) {
    assert.match(template.admx, new RegExp(`name="${valueName}"`, "u"), `ADMX 缺少 ${valueName}`);
    assert.match(template.admx, new RegExp(`valueName="${valueName}"`, "u"), `ADMX 的 valueName 缺少 ${valueName}`);
    assert.match(template.adml["en-US"], new RegExp(`id="${valueName}_explainText"`, "u"));
    assert.match(template.adml["zh-CN"], new RegExp(`id="${valueName}_explainText"`, "u"));
  }
});

test("布尔值走开关（enabled/disabled），字符串与列表走文本框", () => {
  const template = buildAdmxTemplate();
  const policies = template.admx.split("      <policy ");
  const blockOf = (valueName: string): string => policies.find((part) => part.startsWith(`name="${valueName}"`)) ?? "";
  for (const [valueName, policyKey] of Object.entries(REGISTRY_VALUE_MAP)) {
    const block = blockOf(valueName);
    assert.notEqual(block, "", `找不到 ${valueName} 的策略块`);
    if (BOOLEAN_POLICY_KEYS.has(policyKey)) {
      assert.match(block, /<enabledValue><decimal value="1"\/><\/enabledValue>/u, `${valueName} 应是开关`);
      assert.match(block, /<disabledValue><decimal value="0"\/><\/disabledValue>/u);
    } else {
      assert.match(block, /<text id="/u, `${valueName} 应是文本框`);
      assert.equal(block.includes("enabledValue"), false);
    }
  }
});

test("键路径相对机器根（不带 HKLM），与读取侧的注册表位置是同一处", () => {
  const template = buildAdmxTemplate();
  assert.equal(ADMX_POLICY_KEY, "Software" + String.fromCharCode(92) + "Policies" + String.fromCharCode(92) + "Luan");
  // 用字符串包含而不是正则：反斜杠在正则里要么被转义要么触发 Unicode 属性语法报错（踩过一次）。
  assert.equal(template.admx.includes(`key="${ADMX_POLICY_KEY}"`), true);
  assert.equal(template.admx.includes("HKLM"), false, "ADMX 的 key 属性本来就相对机器根");
});

test("两种语言各自完整：显示名、解释文本、分类与 supportedOn", () => {
  const template = buildAdmxTemplate();
  for (const language of ["en-US", "zh-CN"] as const) {
    const adml = template.adml[language];
    assert.match(adml, new RegExp(`xml:lang="${language}"`, "u"));
    assert.match(adml, /id="Category_Luan"/u);
    assert.match(adml, /id="SUPPORTED_Luan"/u);
  }
  // 中文解释文本确实换了语言（不是英文复制一份）。
  assert.match(template.adml["zh-CN"], /沙箱/u);
  assert.match(template.adml["en-US"], /sandbox/iu);
});

test("XML 形状：声明、命名空间、categories/supportedOn 都有（放进 GPMC 才认）", () => {
  const template = buildAdmxTemplate();
  assert.match(template.admx, /^<\?xml version="1\.0" encoding="utf-8"\?>/u);
  assert.match(template.admx, /<policyNamespaces>/u);
  assert.match(template.admx, /<categories>/u);
  assert.match(template.admx, /<supportedOn>/u);
  assert.match(template.admx, /<policies>/u);
  assert.match(template.admx, /<\/policyDefinitions>/u);
});
