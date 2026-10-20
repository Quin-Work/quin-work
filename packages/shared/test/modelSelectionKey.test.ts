import assert from "node:assert/strict";
import test from "node:test";
import {
  CUSTOM_SUPPLIER_KEY_PREFIX,
  GHOST_SUPPLIER_KEY_PREFIX,
  NATIVE_SUPPLIER_KEY_PREFIX,
  buildCustomSupplierKey,
  buildGhostSupplierIdentity,
  buildGhostSupplierKey,
  buildNativeSupplierKey,
  normalizeSupplierBaseUrl,
  resolveSupplierKeyFromModelDisplayValue,
} from "../src/model-selection-key.js";

/**
 * 供应商 key 构造与 ghost identity 归一化的数据合同。
 *
 * 这里的字符串会直接写进持久化状态（`selectedSupplierKey`）与日志，并与历史状态下发对比，
 * 因此「拼出来的字面值」本身就是契约：键序、分隔符、前缀都不能随意改。
 *
 * 三类可观察契约：
 * 1. native / custom / ghost 三种 key 的前缀与拼接规则，custom 的 providerId 先 trim；
 * 2. ghost identity 先 trim、再 URI 编码，**长度上限作用在编码后的长度上**（160），超长退化成稳定摘要；
 * 3. 显示值解析只在 `custom:` 前缀且 providerId 非空时走 custom，其余（含布尔值、未知前缀、空 providerId）回落 native。
 */

test("原生供应商 key 是「native:」前缀加 provider", () => {
  assert.equal(NATIVE_SUPPLIER_KEY_PREFIX, "native:");
  assert.equal(buildNativeSupplierKey("glm"), "native:glm");
  assert.equal(buildNativeSupplierKey("glm"), `${NATIVE_SUPPLIER_KEY_PREFIX}glm`);
});

test("自定义供应商 key 是「custom:」前缀加 trim 后的 providerId", () => {
  assert.equal(CUSTOM_SUPPLIER_KEY_PREFIX, "custom:");
  assert.equal(buildCustomSupplierKey("p-1"), "custom:p-1");
  assert.equal(buildCustomSupplierKey("  p-1  "), "custom:p-1");
  assert.equal(buildCustomSupplierKey(""), "custom:");
  assert.equal(buildCustomSupplierKey("   "), "custom:");
  assert.equal(buildCustomSupplierKey("p 1"), "custom:p 1");
});

test("供应商 baseUrl 归一化去掉两侧空白与尾部斜杠", () => {
  assert.equal(normalizeSupplierBaseUrl("https://api.example.com"), "https://api.example.com");
  assert.equal(normalizeSupplierBaseUrl("https://api.example.com//"), "https://api.example.com");
  assert.equal(
    normalizeSupplierBaseUrl("  https://api.example.com/v1/  "),
    "https://api.example.com/v1",
  );
  assert.equal(normalizeSupplierBaseUrl("a b/c/"), "a b/c");

  assert.equal(normalizeSupplierBaseUrl(""), "");
  assert.equal(normalizeSupplierBaseUrl("   "), "");
  assert.equal(normalizeSupplierBaseUrl("///"), "");

  const alreadyNormalized = normalizeSupplierBaseUrl("https://api.example.com//");
  assert.equal(normalizeSupplierBaseUrl(alreadyNormalized), alreadyNormalized);
});

test("ghost key 是「ghost:」前缀加 provider、reason 与 identity", () => {
  assert.equal(GHOST_SUPPLIER_KEY_PREFIX, "ghost:");
  assert.equal(
    buildGhostSupplierKey("glm", "mismatch", "https://api.example.com"),
    "ghost:glm:mismatch:https%3A%2F%2Fapi.example.com",
  );
  assert.equal(
    buildGhostSupplierKey("glm", "no-preference", ""),
    "ghost:glm:no-preference:unknown",
  );
  assert.equal(
    buildGhostSupplierKey("glm", "providers-not-ready", "  x  "),
    "ghost:glm:providers-not-ready:x",
  );
  assert.equal(
    buildGhostSupplierKey("glm", "unresolved-config", "y"),
    "ghost:glm:unresolved-config:y",
  );

  assert.ok(buildGhostSupplierKey("glm", "mismatch", "z").startsWith(GHOST_SUPPLIER_KEY_PREFIX));
});

test("ghost identity 先 trim 再 URI 编码", () => {
  assert.equal(buildGhostSupplierIdentity("abc"), "abc");
  assert.equal(buildGhostSupplierIdentity("  abc  "), "abc");
  assert.equal(buildGhostSupplierIdentity("\t\n 小囊 \n"), "%E5%B0%8F%E5%9B%8A");
  assert.equal(buildGhostSupplierIdentity("a/b c"), "a%2Fb%20c");
});

test("ghost identity 为空或纯空白时退化为 unknown", () => {
  assert.equal(buildGhostSupplierIdentity(""), "unknown");
  assert.equal(buildGhostSupplierIdentity("   "), "unknown");
  assert.equal(buildGhostSupplierIdentity("\n\t"), "unknown");
  assert.equal(buildGhostSupplierKey("glm", "no-preference", "   ").endsWith(":unknown"), true);
});

test("ghost identity 的 160 上限作用在编码后长度：恰好 160 保留原样，161 起退化为摘要", () => {
  const ascii160 = "a".repeat(160);
  const ascii161 = "a".repeat(161);
  assert.equal(buildGhostSupplierIdentity(ascii160), ascii160);
  assert.equal(buildGhostSupplierIdentity(ascii161), "hash=d65c9e8c8881");

  // 中文编码后每字 9 字节：17 字 + 7 个 ASCII 恰好编码为 160，再加 1 个字符就越界。
  const encoded160 = "小".repeat(17) + "abc1234";
  const encoded161 = "小".repeat(17) + "abc12345";
  assert.equal(encodeURIComponent(encoded160).length, 160);
  assert.equal(buildGhostSupplierIdentity(encoded160), encodeURIComponent(encoded160));
  assert.match(buildGhostSupplierIdentity(encoded161), /^hash=[0-9a-f]{12}$/);
});

test("ghost identity 摘要稳定、定长十二位十六进制，且不随输入长度变化", () => {
  const digestOf = (value: string) => buildGhostSupplierIdentity(value);
  assert.equal(digestOf("a".repeat(161)), "hash=d65c9e8c8881");
  assert.equal(digestOf("a".repeat(161)), digestOf("a".repeat(161)));
  assert.equal(digestOf("https://api.example.com/" + "x".repeat(200)), "hash=57c5f572474b");
  assert.equal(
    digestOf("https://api.example.com/" + "x".repeat(5000)),
    digestOf("https://api.example.com/" + "x".repeat(5000)),
  );
  assert.match(digestOf("小囊".repeat(40)), /^hash=[0-9a-f]{12}$/);
});

test("超长 ghost identity 不会把原始串带进 key", () => {
  const hugeUrl = "https://api.example.com/" + "x".repeat(5000);
  const key = buildGhostSupplierKey("glm", "unresolved-config", hugeUrl);
  assert.equal(key, "ghost:glm:unresolved-config:hash=ba15fd72b124");
  assert.equal(key.length, "ghost:glm:unresolved-config:".length + "hash=".length + 12);
  assert.equal(key.includes("x".repeat(64)), false);
  assert.equal(key.includes(hugeUrl), false);
});

test("显示值解析：非自定义值一律回落到原生 key", () => {
  for (const value of [
    undefined,
    "",
    "glm",
    "true",
    "false",
    "custom",
    "CUSTOM:p-1",
    "custom-model",
  ] as const) {
    assert.equal(
      resolveSupplierKeyFromModelDisplayValue("glm", value),
      "native:glm",
      `value=${JSON.stringify(value)}`,
    );
  }

  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", false), "native:glm");
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", true), "native:glm");
});

test("显示值解析：合法自定义值解析为 custom: key 并丢弃 modelName", () => {
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:p-1"), "custom:p-1");
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:p-1:model-a"), "custom:p-1");
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:%20p-1%20"), "custom:p-1");
  assert.equal(
    resolveSupplierKeyFromModelDisplayValue("glm", "custom:builtin%3Aanthropic"),
    "custom:builtin:anthropic",
  );
  assert.equal(
    resolveSupplierKeyFromModelDisplayValue("glm", "custom:builtin:anthropic:claude-3"),
    "custom:builtin:anthropic",
  );
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:p%3A1:m"), "custom:p:1");
});

test("显示值解析：前缀存在但 providerId 为空时回落到原生 key", () => {
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:p-1"), "custom:p-1");

  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:"), "native:glm");
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom::model-a"), "native:glm");
});

test("显示值解析：providerId 只含空白会得到空的 custom key，不回落原生", () => {
  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:p-1"), "custom:p-1");

  assert.equal(resolveSupplierKeyFromModelDisplayValue("glm", "custom:%20"), "custom:");
  assert.notEqual(
    resolveSupplierKeyFromModelDisplayValue("glm", "custom:%20"),
    resolveSupplierKeyFromModelDisplayValue("glm", "custom:"),
  );
});

test("显示值解析结果永远带 native 或 custom 前缀，不会产出 ghost key", () => {
  const values = [
    undefined,
    "",
    "glm",
    "custom:",
    "custom:%20",
    "custom:p-1",
    "custom:ghost:glm:mismatch:x",
    "custom:no%3Apref",
  ] as const;
  for (const value of values) {
    const key = resolveSupplierKeyFromModelDisplayValue("glm", value);
    assert.ok(
      key.startsWith(NATIVE_SUPPLIER_KEY_PREFIX) || key.startsWith(CUSTOM_SUPPLIER_KEY_PREFIX),
      `value=${JSON.stringify(value)} key=${key}`,
    );
    assert.equal(key.startsWith(GHOST_SUPPLIER_KEY_PREFIX), false);
  }

  assert.equal(
    resolveSupplierKeyFromModelDisplayValue("glm", "custom:ghost:glm:mismatch:x"),
    "custom:ghost",
  );
});
