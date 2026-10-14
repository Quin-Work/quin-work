import assert from "node:assert/strict";
import test from "node:test";
import {
  GENERATE_IMAGE_MAX_COUNT,
  GENERATE_IMAGE_SIZES,
  GENERATE_IMAGE_TOOL_LIMITS,
  GENERATE_IMAGE_TOOL_NAME,
  generateImageInputSchema,
  generateImageOutputSchema,
} from "../src/generation/imageGenerationContract.js";

/**
 * `generate_image` 的工具契约（PRD-Luan-Work.md FR-15.5 / FR-15.7）。
 *
 * 契约的三个消费方（模型 / 执行器 / 权限）都读这一份，所以断言的重点是**边界**：
 * 张数上限、尺寸白名单、以及"输出里不带图像字节"这条（它决定了上下文不会被一张图打爆）。
 */

test("工具名与声明里的边界值自洽（执行器与权限读同一份）", () => {
  assert.equal(GENERATE_IMAGE_TOOL_NAME, "generate_image");
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.maxCount, GENERATE_IMAGE_MAX_COUNT);
  assert.ok(
    GENERATE_IMAGE_TOOL_LIMITS.maxOutputBytes >= GENERATE_IMAGE_TOOL_LIMITS.maxPerImageBytes,
  );
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.needsApproval, true, "要花钱的外部调用值得一次审批");
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.sideEffectScope, "network");
  assert.ok(GENERATE_IMAGE_TOOL_LIMITS.timeoutMs >= 10_000, "出图不该 10 秒就放弃");
});

test("输入：prompt 必填且去空白；张数与尺寸都受约束", () => {
  assert.equal(generateImageInputSchema.safeParse({ prompt: "  " }).success, false);
  assert.equal(generateImageInputSchema.safeParse({}).success, false);
  assert.deepEqual(generateImageInputSchema.parse({ prompt: "  a cat  " }), { prompt: "a cat" });

  assert.equal(generateImageInputSchema.safeParse({ count: 0, prompt: "x" }).success, false);
  assert.equal(
    generateImageInputSchema.safeParse({ count: GENERATE_IMAGE_MAX_COUNT + 1, prompt: "x" })
      .success,
    false,
    "超过上限要拒，而不是由 provider 去截",
  );
  assert.equal(
    generateImageInputSchema.safeParse({ prompt: "x", size: "1024x1024" }).success,
    true,
  );
  assert.equal(generateImageInputSchema.safeParse({ prompt: "x", size: "64x64" }).success, false);
  assert.deepEqual(GENERATE_IMAGE_SIZES.length > 0, true);
});

test("输出：不带图像字节，只带 artifact 引用与元数据", () => {
  const parsed = generateImageOutputSchema.parse({
    cost: { amount: 0.08 },
    images: [
      {
        artifact_id: "artifact-1",
        byte_size: 12345,
        mime_type: "image/png",
        model_id: "flux-1",
        provider_id: "img-1",
      },
    ],
  });
  assert.equal(parsed.images.length, 1);
  assert.equal(
    Object.hasOwn(parsed.images[0] as object, "base64"),
    false,
    "字节进 artifact：把它塞回上下文会一次吃掉整个窗口",
  );

  // 多带一个 base64 会被 strict 拒掉——这正是契约要守住的东西。
  assert.equal(
    generateImageOutputSchema.safeParse({
      cost: { amount: 0 },
      images: [
        {
          artifact_id: "a",
          base64: "AAAA",
          byte_size: 1,
          mime_type: "image/png",
          provider_id: "p",
        },
      ],
    }).success,
    false,
  );
});

test("成本：没配价格时是 unknown，不是 0", () => {
  const unknown = generateImageOutputSchema.parse({
    cost: { unknown: true },
    images: [{ artifact_id: "a", byte_size: 1, mime_type: "image/png", provider_id: "p" }],
  });
  assert.deepEqual(unknown.cost, { unknown: true });

  // 显式给 amount: 0 是允许的：那表示"确实免费"（例如本地模型）。
  const free = generateImageOutputSchema.parse({
    cost: { amount: 0 },
    images: [{ artifact_id: "a", byte_size: 1, mime_type: "image/png", provider_id: "p" }],
  });
  assert.deepEqual(free.cost, { amount: 0 });
});

test("输出必须至少有张图：空数组不算成功", () => {
  assert.equal(
    generateImageOutputSchema.safeParse({ cost: { unknown: true }, images: [] }).success,
    false,
  );
});
