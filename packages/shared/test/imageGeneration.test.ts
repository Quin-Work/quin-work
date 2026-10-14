import assert from "node:assert/strict";
import test from "node:test";
import {
  buildImagesGenerationsBody,
  buildImagesGenerationsUrl,
  generatedImageArtifactSchema,
  generateImageInputSchema,
  generateImageOutputSchema,
  GENERATE_IMAGE_MAX_BYTES_PER_IMAGE,
  GENERATE_IMAGE_MAX_COUNT,
  GENERATE_IMAGE_MAX_TOTAL_BYTES,
  GENERATE_IMAGE_SIZES,
  GENERATE_IMAGE_TOOL_DESCRIPTION,
  GENERATE_IMAGE_TOOL_LIMITS,
  GENERATE_IMAGE_TOOL_NAME,
  IMAGES_GENERATIONS_EMPTY_MESSAGE,
  IMAGES_GENERATIONS_MIME_TYPE,
  IMAGES_GENERATIONS_PATH,
  IMAGES_GENERATIONS_RESPONSE_FORMAT,
  parseImagesGenerationsPayload,
} from "../src/image-generation.js";

/**
 * `generate_image` 的接口契约与 provider 载荷映射（FR-15.5）。
 *
 * 这一层有三个互不相同的消费方（模型读 schema、执行器读字节上限、权限系统读 riskLevel），
 * 所以断言分两处：**声明里的数字**（改动就等于改契约）与**解析的容错口径**
 * （provider 回包里混入无关条目时只能跳过那一条，整体失败会把一次可用产物变成报错）。
 */

const SAMPLE_ARTIFACT = {
  artifact_id: "artifact-1",
  byte_size: 1024,
  mime_type: "image/png",
  provider_id: "openai",
};

const SAMPLE_OUTPUT = { cost: { amount: 0.04 }, images: [SAMPLE_ARTIFACT] };

test("端点拼接：尾斜杠被清掉，不拼出双斜杠", () => {
  assert.equal(
    buildImagesGenerationsUrl("https://api.openai.com/v1"),
    "https://api.openai.com/v1/images/generations",
  );
  assert.equal(
    buildImagesGenerationsUrl("https://api.openai.com/v1/"),
    "https://api.openai.com/v1/images/generations",
  );
  assert.equal(
    buildImagesGenerationsUrl("https://api.openai.com/v1///"),
    "https://api.openai.com/v1/images/generations",
  );

  for (const baseUrl of [
    "https://api.openai.com/v1",
    "https://api.openai.com/v1/",
    "/local/proxy/",
  ]) {
    const url = buildImagesGenerationsUrl(baseUrl);
    assert.ok(url.endsWith(IMAGES_GENERATIONS_PATH), `${baseUrl} 应带上共用的端点路径`);
    const withoutScheme = url.replace(/^https?:\/\//u, "");
    assert.equal(withoutScheme.includes("//"), false, `${baseUrl} 不该拼出双斜杠`);
  }
});

test("请求体：必填三项恒在，model 与 size 有才带，本层不裁剪张数", () => {
  assert.deepEqual(buildImagesGenerationsBody({ count: 1, prompt: "一只猫" }), {
    n: 1,
    prompt: "一只猫",
    response_format: "b64_json",
  });
  assert.deepEqual(
    buildImagesGenerationsBody({
      count: 2,
      modelId: "gpt-image-1",
      prompt: "一只猫",
      size: "1024x1024",
    }),
    {
      n: 2,
      model: "gpt-image-1",
      prompt: "一只猫",
      response_format: "b64_json",
      size: "1024x1024",
    },
  );

  // 空串是「没指定」，不是「指定成空模型」——带上去会让 provider 拒掉整个请求。
  const blank = buildImagesGenerationsBody({ count: 1, modelId: "", prompt: "一只猫", size: "" });
  assert.equal("model" in blank, false);
  assert.equal("size" in blank, false);
  assert.equal(blank.response_format, IMAGES_GENERATIONS_RESPONSE_FORMAT);

  // 上限判断在 schema 里（见下），这一层只做形状映射，不静默改数。
  assert.equal(buildImagesGenerationsBody({ count: 99, prompt: "一只猫" }).n, 99);
});

test("解析回包：合法回包逐条取 base64，媒体类型缺省是 image/png", () => {
  const parsed = parseImagesGenerationsPayload({
    data: [{ b64_json: "QUFB" }, { b64_json: "QkJC" }],
  });

  assert.deepEqual(parsed, [
    { base64: "QUFB", mimeType: IMAGES_GENERATIONS_MIME_TYPE },
    { base64: "QkJC", mimeType: IMAGES_GENERATIONS_MIME_TYPE },
  ]);
  // 已经去掉 `data:` 前缀，调用方不用再剥一层。
  assert.equal(parsed[0]?.base64.startsWith("data:"), false);
});

test("解析回包：混入无关条目只跳过那一条，其余照收", () => {
  const allValid = parseImagesGenerationsPayload({
    data: [{ b64_json: "A" }, { b64_json: "B" }, { b64_json: "C" }, { b64_json: "D" }],
  });
  assert.equal(allValid.length, 4, "基准样本必须整体通过，否则下面的负例是假通过");

  const mixed = parseImagesGenerationsPayload({
    data: [
      { b64_json: "QUFB" },
      null,
      { url: "https://example.com/1.png" },
      { b64_json: "" },
      { b64_json: 42 },
      {},
      { b64_json: "QkJC" },
    ],
  });

  assert.deepEqual(
    mixed.map((entry) => entry.base64),
    ["QUFB", "QkJC"],
  );
  assert.equal(
    mixed.every((entry) => entry.mimeType === IMAGES_GENERATIONS_MIME_TYPE),
    true,
  );
});

test("解析回包：没有 data 数组时给空数组，不抛错（URL 回包也算没有）", () => {
  assert.equal(parseImagesGenerationsPayload({ data: [{ b64_json: "QUFB" }] }).length, 1);

  for (const payload of [
    {},
    { data: [] },
    { data: "not-an-array" },
    { data: [{ url: "https://example.com/1.png" }] },
    null,
    undefined,
    "oops",
  ]) {
    let result: ReturnType<typeof parseImagesGenerationsPayload> | undefined;
    assert.doesNotThrow(() => {
      result = parseImagesGenerationsPayload(payload);
    });
    assert.deepEqual(result, [], `${JSON.stringify(payload)} 应是空数组`);
  }

  // 空文案必须与解析口径一致：说的就是 `data[].b64_json`，调用方按同一句话搜索。
  assert.equal(IMAGES_GENERATIONS_EMPTY_MESSAGE.includes("data[].b64_json"), true);
});

test("输入 schema：合法输入通过，提示词与 provider_id 两端空白被去掉", () => {
  assert.deepEqual(
    generateImageInputSchema.parse({
      provider_id: " openai ",
      prompt: "  一只在画布上打盹的猫  ",
      count: 2,
      size: "1024x1024",
    }),
    {
      count: 2,
      prompt: "一只在画布上打盹的猫",
      provider_id: "openai",
      size: "1024x1024",
    },
  );

  // 可选键缺席是合法输入（默认 1 张、provider 自选）。
  assert.equal(generateImageInputSchema.safeParse({ prompt: "猫" }).success, true);
});

test("输入 schema：空白提示词、张数越界、尺寸不在清单里一律拒", () => {
  assert.equal(generateImageInputSchema.safeParse({ prompt: "猫" }).success, true, "基准样本");

  assert.equal(generateImageInputSchema.safeParse({ prompt: "   " }).success, false);
  assert.equal(generateImageInputSchema.safeParse({ prompt: "猫", count: 0 }).success, false);
  assert.equal(generateImageInputSchema.safeParse({ prompt: "猫", count: 1.5 }).success, false);
  assert.equal(
    generateImageInputSchema.safeParse({ prompt: "猫", count: GENERATE_IMAGE_MAX_COUNT }).success,
    true,
    "上限本身是合法值，只有超过才拒",
  );
  assert.equal(
    generateImageInputSchema.safeParse({ prompt: "猫", count: GENERATE_IMAGE_MAX_COUNT + 1 })
      .success,
    false,
  );
  assert.equal(
    generateImageInputSchema.safeParse({ prompt: "猫", provider_id: "   " }).success,
    false,
  );
  // enum 不 trim：带空格的尺寸不是清单里的值。
  assert.equal(
    generateImageInputSchema.safeParse({ prompt: "猫", size: " 512x512 " }).success,
    false,
  );
  assert.equal(generateImageInputSchema.safeParse({ prompt: "猫", size: "512" }).success, false);
});

test("输入 schema：未知字段直接拒（拼错的键不该静默通过）", () => {
  assert.equal(
    generateImageInputSchema.safeParse({ prompt: "猫", size: "512x512" }).success,
    true,
    "基准样本",
  );

  assert.equal(generateImageInputSchema.safeParse({ prompt: "猫", widht: 1024 }).success, false);
});

test("尺寸清单：全是 宽x高 形式且无重复，每个值都能过 schema", () => {
  assert.equal(new Set(GENERATE_IMAGE_SIZES).size, GENERATE_IMAGE_SIZES.length);

  for (const size of GENERATE_IMAGE_SIZES) {
    assert.match(size, /^\d+x\d+$/u, `${size} 应是 宽x高`);
    assert.equal(generateImageInputSchema.safeParse({ prompt: "猫", size }).success, true);
  }
});

test("输出 schema：成本要么给数要么明说未知，两张表不能混", () => {
  assert.deepEqual(generateImageOutputSchema.parse(SAMPLE_OUTPUT), SAMPLE_OUTPUT);
  assert.equal(
    generateImageOutputSchema.safeParse({ ...SAMPLE_OUTPUT, cost: { amount: 0 } }).success,
    true,
    "0 是「免费」，与「没算过」不是一回事",
  );
  assert.equal(
    generateImageOutputSchema.safeParse({ ...SAMPLE_OUTPUT, cost: { unknown: true } }).success,
    true,
  );

  for (const cost of [
    {},
    null,
    { amount: 1, unknown: true },
    { unknown: false },
    { amount: -1 },
    { amount: Number.POSITIVE_INFINITY },
    { amount: "0.04" },
  ]) {
    assert.equal(
      generateImageOutputSchema.safeParse({ ...SAMPLE_OUTPUT, cost }).success,
      false,
      `${JSON.stringify(cost)} 不该被当成合法成本`,
    );
  }
});

test("输出 schema：至少一张图，图像条目里不许内联字节", () => {
  const parsed = generateImageOutputSchema.parse(SAMPLE_OUTPUT);
  assert.deepEqual(Object.keys(parsed.images[0] ?? {}).sort(), [
    "artifact_id",
    "byte_size",
    "mime_type",
    "provider_id",
  ]);
  assert.deepEqual(parsed.images[0], SAMPLE_ARTIFACT);

  assert.equal(
    generateImageOutputSchema.safeParse({ ...SAMPLE_OUTPUT, images: [] }).success,
    false,
  );
  assert.equal(
    generateImageOutputSchema.safeParse({
      ...SAMPLE_OUTPUT,
      images: [{ ...SAMPLE_ARTIFACT, base64: "QUFB" }],
    }).success,
    false,
    "字节要进 artifact，回灌进上下文会把窗口吃掉",
  );
  assert.equal(
    generateImageOutputSchema.safeParse({
      ...SAMPLE_OUTPUT,
      images: [{ ...SAMPLE_ARTIFACT, byte_size: 0 }],
    }).success,
    true,
    "0 字节是合法值（空产物），不是缺失",
  );
  assert.equal(
    generateImageOutputSchema.safeParse({
      ...SAMPLE_OUTPUT,
      images: [{ ...SAMPLE_ARTIFACT, byte_size: -1 }],
    }).success,
    false,
  );
  assert.equal(
    generateImageOutputSchema.safeParse({
      ...SAMPLE_OUTPUT,
      images: [{ ...SAMPLE_ARTIFACT, byte_size: 1.5 }],
    }).success,
    false,
  );

  const { artifact_id: _artifactId, ...withoutArtifactId } = SAMPLE_ARTIFACT;
  assert.equal(generatedImageArtifactSchema.safeParse(withoutArtifactId).success, false);
  const { provider_id: _providerId, ...withoutProvider } = SAMPLE_ARTIFACT;
  assert.equal(generatedImageArtifactSchema.safeParse(withoutProvider).success, false);

  // model_id 是唯一可选的条目字段：缺席通过，给了也通过。
  assert.equal(generatedImageArtifactSchema.safeParse(SAMPLE_ARTIFACT).success, true);
  assert.equal(
    generatedImageArtifactSchema.safeParse({ ...SAMPLE_ARTIFACT, model_id: "gpt-image-1" }).success,
    true,
  );
});

test("输出 schema：用量可选，单位必须在枚举内", () => {
  assert.equal(
    generateImageOutputSchema.safeParse({ ...SAMPLE_OUTPUT, usage: undefined }).success,
    true,
    "缺席表示未知，不是非法",
  );

  const withUsage = {
    ...SAMPLE_OUTPUT,
    usage: { capability: "image", quantity: 2, unit: "image" },
  };
  assert.deepEqual(generateImageOutputSchema.parse(withUsage), withUsage);

  for (const usage of [
    { capability: "image", quantity: 2, unit: "furlong" },
    { capability: "image", quantity: -1, unit: "image" },
    { capability: "image", quantity: 2, unit: "image", extra: 1 },
  ]) {
    assert.equal(
      generateImageOutputSchema.safeParse({ ...SAMPLE_OUTPUT, usage }).success,
      false,
      `${JSON.stringify(usage)} 不该被当成合法用量`,
    );
  }
});

test("工具声明：上限、审批与风险等级就是执行器和权限系统读的那几个数", () => {
  assert.equal(GENERATE_IMAGE_MAX_COUNT, 4);
  assert.equal(GENERATE_IMAGE_MAX_BYTES_PER_IMAGE, 8 * 1024 * 1024);
  assert.equal(GENERATE_IMAGE_MAX_TOTAL_BYTES, 24 * 1024 * 1024);

  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.maxCount, GENERATE_IMAGE_MAX_COUNT);
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.maxPerImageBytes, GENERATE_IMAGE_MAX_BYTES_PER_IMAGE);
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.maxOutputBytes, GENERATE_IMAGE_MAX_TOTAL_BYTES);

  // 总上限小于单张上限就意味着第 1 张就会被截断。
  assert.ok(
    GENERATE_IMAGE_TOOL_LIMITS.maxOutputBytes >= GENERATE_IMAGE_TOOL_LIMITS.maxPerImageBytes,
  );

  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.needsApproval, true);
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.riskLevel, "medium");
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.sideEffectScope, "network");
  assert.equal(GENERATE_IMAGE_TOOL_LIMITS.timeoutMs, 120_000);
});

test("工具名与说明：名字是 generate_image，说明是给模型看的单行文本", () => {
  assert.equal(GENERATE_IMAGE_TOOL_NAME, "generate_image");
  assert.equal(GENERATE_IMAGE_TOOL_DESCRIPTION.trim(), GENERATE_IMAGE_TOOL_DESCRIPTION);
  assert.equal(GENERATE_IMAGE_TOOL_DESCRIPTION.includes("\n"), false);
  // 模型必须被明确告知结果以 artifact 形式返回，否则会去猜结果里的字节。
  assert.equal(GENERATE_IMAGE_TOOL_DESCRIPTION.includes("artifacts"), true);
});
