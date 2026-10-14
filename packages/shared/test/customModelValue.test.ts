import assert from "node:assert/strict";
import test from "node:test";
import {
  CUSTOM_MODEL_VALUE_PREFIX,
  decodeCustomModelValue,
  encodeCustomModelValue,
} from "../src/custom-model-value.js";

/**
 * 自定义模型选择值的编解码（选择器的持久化格式）。
 *
 * 这个格式要同时满足两件事：**往返稳定**（存下去再读回来必须等价），
 * 以及**认识历史格式**（`custom:builtin:<provider>:<model>` 是旧写法，
 * 已经存进用户设置里了，不能因为换了新编码就当成"未知 provider"）。
 */

test("主路径：往返稳定（provider + model）", () => {
  const value = encodeCustomModelValue("my-provider", "gpt-x");
  assert.equal(value, `${CUSTOM_MODEL_VALUE_PREFIX}my-provider:gpt-x`);
  assert.deepEqual(decodeCustomModelValue(value), {
    modelName: "gpt-x",
    providerId: "my-provider",
  });
});

test("主路径：只有 provider 时是单段，解码后没有 modelName 键", () => {
  const value = encodeCustomModelValue("my-provider");
  assert.equal(value, `${CUSTOM_MODEL_VALUE_PREFIX}my-provider`);
  const decoded = decodeCustomModelValue(value);
  assert.equal(decoded?.providerId, "my-provider");
  assert.equal(decoded !== null && "modelName" in decoded, false);
});

test("特殊字符被编码：冒号不会把 provider 与 model 切开", () => {
  const value = encodeCustomModelValue("prov:with:colons", "model/with/slash");
  assert.equal(value.includes("prov%3Awith%3Acolons"), true);
  assert.deepEqual(decodeCustomModelValue(value), {
    modelName: "model/with/slash",
    providerId: "prov:with:colons",
  });
});

test("中文与 emoji 往返无损（编码后再解码回到原串）", () => {
  const value = encodeCustomModelValue("供应商", "模型🚀");
  assert.deepEqual(decodeCustomModelValue(value), { modelName: "模型🚀", providerId: "供应商" });
});

test("负例：没有 custom: 前缀一律返回 null（不会把普通值当自定义模型）", () => {
  for (const value of ["", "glm", "builtin:zai", "Custom:x", "custom"]) {
    assert.equal(decodeCustomModelValue(value), null, value);
  }
});

test("历史格式：custom:builtin:<provider>:<model> 仍要能解出 provider 与 model", () => {
  assert.deepEqual(decodeCustomModelValue("custom:builtin:zai:glm-4"), {
    modelName: "glm-4",
    providerId: "builtin:zai",
  });
  // model 里再出现冒号时，剩下的整段都归 model（从右侧合并，而不是只取第 4 段）。
  assert.deepEqual(decodeCustomModelValue("custom:builtin:zai:a:b"), {
    modelName: "a:b",
    providerId: "builtin:zai",
  });
});

test("边界：空 body 与只有冒号时给出空串而不是抛错", () => {
  assert.deepEqual(decodeCustomModelValue(`${CUSTOM_MODEL_VALUE_PREFIX}`), { providerId: "" });
  assert.deepEqual(decodeCustomModelValue(`${CUSTOM_MODEL_VALUE_PREFIX}:`), {
    modelName: "",
    providerId: "",
  });
});

test("边界：坏百分号编码不抛错（退回原串而不是让整个选择器崩掉）", () => {
  // `%E4%B8` 是不完整的多字节序列，decodeURIComponent 会抛 —— 必须被 safeDecode 兜住。
  const decoded = decodeCustomModelValue(`${CUSTOM_MODEL_VALUE_PREFIX}%E4%B8:x`);
  assert.equal(decoded?.providerId, "%E4%B8");
  assert.equal(decoded?.modelName, "x");
});

test("不变量：编码结果永远以固定前缀开头（解码器据此识别）", () => {
  for (const [provider, model] of [
    ["a", undefined],
    ["b", "c"],
    ["中文", "中文"],
  ] as const) {
    assert.equal(
      encodeCustomModelValue(provider, model).startsWith(CUSTOM_MODEL_VALUE_PREFIX),
      true,
    );
  }
  assert.equal(CUSTOM_MODEL_VALUE_PREFIX, "custom:");
});
