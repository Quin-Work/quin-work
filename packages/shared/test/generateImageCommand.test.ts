import assert from "node:assert/strict";
import test from "node:test";
import {
  GENERATE_IMAGE_COMMAND_MAX_COUNT,
  GENERATE_IMAGE_COMMAND_MAX_PROMPT_CHARS,
  v4GenerateImagePayloadSchema,
  v4GenerateImageResultSchema,
} from "@luan/shared/luan-protocol-v4";

/**
 * 「生成图像」命令的协议形状（FR-15 的 GUI 侧入口）。
 *
 * 边界都在这里，因为**协议是唯一一处能让坏输入在进端口之前就红掉的地方**：
 * 端口那边一次调用就是一次真实出网与计费，不能等它去拒绝空提示词或第 5 张图。
 */

test("载荷：提示词去空白，可选的尺寸/张数/供应商都在", () => {
  const parsed = v4GenerateImagePayloadSchema.parse({
    prompt: "  一只在画布上打盹的猫  ",
    count: 2,
    providerId: "openai",
    size: "1024x1024",
  });

  assert.deepEqual(parsed, {
    count: 2,
    prompt: "一只在画布上打盹的猫",
    providerId: "openai",
    size: "1024x1024",
  });
});

test("载荷：空提示词、超长提示词、超张数一律拒", () => {
  assert.equal(v4GenerateImagePayloadSchema.safeParse({ prompt: "   " }).success, false);
  assert.equal(
    v4GenerateImagePayloadSchema.safeParse({
      prompt: "x".repeat(GENERATE_IMAGE_COMMAND_MAX_PROMPT_CHARS + 1),
    }).success,
    false,
  );
  assert.equal(
    v4GenerateImagePayloadSchema.safeParse({
      count: GENERATE_IMAGE_COMMAND_MAX_COUNT + 1,
      prompt: "猫",
    }).success,
    false,
  );
});

test("载荷是严格对象：多带字段直接拒（避免悄悄接受拼错的键）", () => {
  assert.equal(
    v4GenerateImagePayloadSchema.safeParse({ prompt: "猫", widht: 1024 }).success,
    false,
  );
});

test("结果：至少一张图，成本要么给数要么明说未知", () => {
  const image = { artifactId: "a1", byteSize: 10, mimeType: "image/png", providerId: "p" };

  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      type: "generateImage",
      images: [],
      cost: { unknown: true },
    }).success,
    false,
  );
  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      type: "generateImage",
      images: [image],
      cost: { amount: -1 },
    }).success,
    false,
  );
  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      type: "generateImage",
      images: [image],
      cost: { unknown: true },
    }).success,
    true,
  );
});

test("结果里没有字节字段：内联图像会把一次点击变成几 MB 的 IPC", () => {
  const parsed = v4GenerateImageResultSchema.parse({
    type: "generateImage",
    images: [{ artifactId: "a1", byteSize: 10, mimeType: "image/png", providerId: "p" }],
    cost: { amount: 0.02 },
  });

  assert.equal("imageBase64" in parsed, false);
  assert.deepEqual(Object.keys(parsed).sort(), ["cost", "images", "type"]);
});

test("降级信息（FR-10.8）：可选字段，形状严格；旧 host 不带它也能过", () => {
  const base = {
    type: "generateImage" as const,
    images: [{ artifactId: "a1", byteSize: 10, mimeType: "image/png", providerId: "backup" }],
    cost: { unknown: true as const },
  };

  // 旧 host：没有 routing，仍然合法（界面按"没有降级信息"处理）。
  assert.equal(v4GenerateImageResultSchema.safeParse(base).success, true);
  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      ...base,
      routing: { attempted: ["primary", "backup"], downgraded: true, providerId: "backup" },
    }).success,
    true,
  );
  // 形状必须严格：少字段、写错类型、多带字段都拒——降级提示是给用户看的，不能半真半假。
  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      ...base,
      routing: { downgraded: true, providerId: "backup" },
    }).success,
    false,
  );
  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      ...base,
      routing: { attempted: ["primary"], downgraded: "yes", providerId: "backup" },
    }).success,
    false,
  );
  assert.equal(
    v4GenerateImageResultSchema.safeParse({
      ...base,
      routing: { attempted: ["primary"], downgraded: false, providerId: "primary", reason: "x" },
    }).success,
    false,
  );
});
