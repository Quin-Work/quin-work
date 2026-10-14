import assert from "node:assert/strict";
import test from "node:test";

import {
  GENERATE_VIDEO_MAX_BYTES,
  GENERATE_VIDEO_MAX_SECONDS,
  GENERATE_VIDEO_MIN_SECONDS,
  GENERATE_VIDEO_SIZES,
  GENERATE_VIDEO_TOOL_LIMITS,
  GENERATE_VIDEO_TOOL_NAME,
  VIDEO_GENERATIONS_MIME_TYPE,
  VIDEO_GENERATIONS_PATH,
  VIDEO_GENERATIONS_RESPONSE_FORMAT,
  buildVideoGenerationStatusUrl,
  buildVideoGenerationsBody,
  buildVideoGenerationsUrl,
  generateVideoInputSchema,
  generateVideoOutputSchema,
  generatedVideoArtifactSchema,
  parseVideoGenerationsPayload,
  readVideoJobFailureMessage,
  readVideoJobId,
  readVideoJobState,
} from "../src/video-generation.js";

/**
 * `generate_video` 的可观察契约（FR-15.3 / FR-15.6）。
 *
 * 这里最值钱的一条是**状态判定以产物为准**：视频天生是长任务，两家 provider 的状态词表
 * 从来对不齐，把成功建立在「认全所有同义词」上，漏一个词就会一直轮询到超时。
 * 所以下面的断言固定两条方向相反的规则：有产物就是成功，自称成功但没产物反而是失败。
 */

/** 合法产物样本：负例都以它为基准改一个字段，避免「因为别的原因失败」而假通过。 */
const videoArtifact = {
  artifact_id: "artifact-1",
  byte_size: 1024,
  mime_type: "video/mp4",
  provider_id: "provider-a",
};

test("端点拼接：去掉 baseUrl 尾斜杠，不拼出双斜杠", () => {
  assert.equal(
    buildVideoGenerationsUrl("https://api.example.com/v1"),
    `https://api.example.com/v1${VIDEO_GENERATIONS_PATH}`,
  );
  assert.equal(
    buildVideoGenerationsUrl("https://api.example.com/v1/"),
    "https://api.example.com/v1/video/generations",
  );
  assert.equal(
    buildVideoGenerationsUrl("https://api.example.com/v1///"),
    "https://api.example.com/v1/video/generations",
  );
  // 边界：空 baseUrl 也不该得到 //video/generations
  assert.equal(buildVideoGenerationsUrl(""), VIDEO_GENERATIONS_PATH);
});

test("轮询地址：任务 id 被转义，不能改写路径结构", () => {
  assert.equal(
    buildVideoGenerationStatusUrl("https://api.example.com/v1", "job-1"),
    "https://api.example.com/v1/video/generations/job-1",
  );
  assert.equal(
    buildVideoGenerationStatusUrl("https://api.example.com/v1/", "a/b c?d=e"),
    "https://api.example.com/v1/video/generations/a%2Fb%20c%3Fd%3De",
  );
});

test("请求体：prompt 与 response_format 必带，其余有才带", () => {
  assert.deepEqual(buildVideoGenerationsBody({ prompt: "一段日出" }), {
    prompt: "一段日出",
    response_format: VIDEO_GENERATIONS_RESPONSE_FORMAT,
  });
  assert.deepEqual(
    buildVideoGenerationsBody({ modelId: "m1", prompt: "p", seconds: 5, size: "1280x720" }),
    { model: "m1", prompt: "p", response_format: "b64_json", seconds: 5, size: "1280x720" },
  );
  assert.equal(VIDEO_GENERATIONS_RESPONSE_FORMAT, "b64_json");
});

test("请求体边界：秒数为 0、模型与尺寸为空串时这几项都不出现", () => {
  assert.deepEqual(buildVideoGenerationsBody({ modelId: "", prompt: "p", seconds: 0, size: "" }), {
    prompt: "p",
    response_format: VIDEO_GENERATIONS_RESPONSE_FORMAT,
  });
});

test("回包解析：只认非空 b64_json，噪音条目跳过而不整体报错", () => {
  assert.deepEqual(parseVideoGenerationsPayload({ data: [{ b64_json: "AAA" }] }), [
    { base64: "AAA", mimeType: VIDEO_GENERATIONS_MIME_TYPE },
  ]);
  assert.equal(VIDEO_GENERATIONS_MIME_TYPE, "video/mp4");
  // provider 常在 data 里混入审核提示、usage 行；出现一条就该跳过而不是让本次出片变成报错
  assert.deepEqual(
    parseVideoGenerationsPayload({
      data: [{ b64_json: "AAA" }, { b64_json: "" }, { b64_json: 7 }, null, { note: "审核提示" }],
    }),
    [{ base64: "AAA", mimeType: "video/mp4" }],
  );
});

test("回包解析负例：data 不是数组或 payload 不是对象时返回空数组", () => {
  assert.deepEqual(parseVideoGenerationsPayload({ data: { b64_json: "AAA" } }), []);
  assert.deepEqual(parseVideoGenerationsPayload({}), []);
  assert.deepEqual(parseVideoGenerationsPayload(null), []);
  assert.deepEqual(parseVideoGenerationsPayload("data"), []);
});

test("任务 id：按 id → task_id → request_id 取第一个非空字符串", () => {
  assert.equal(readVideoJobId({ id: "j1", request_id: "r1", task_id: "t1" }), "j1");
  assert.equal(readVideoJobId({ request_id: "r1", task_id: "t1" }), "t1");
  assert.equal(readVideoJobId({ request_id: "r1" }), "r1");
  assert.equal(readVideoJobId({ id: "  j2  " }), "j2");
  // 空白串不算命中：继续往后找，而不是当场放弃
  assert.equal(readVideoJobId({ id: "   ", task_id: "t1" }), "t1");
  assert.equal(readVideoJobId({ id: 42, task_id: "t1" }), "t1");
});

test("任务 id 负例：没有任务字段说明这是同步回包，返回 undefined", () => {
  assert.equal(readVideoJobId({ status: "running" }), undefined);
  assert.equal(readVideoJobId({ id: 42 }), undefined);
  assert.equal(readVideoJobId({ data: { id: "nested" } }), undefined);
  assert.equal(readVideoJobId(null), undefined);
});

test("失败原因：error 字符串优先，其次 error.message，最后才是 message", () => {
  assert.equal(readVideoJobFailureMessage({ error: "boom", message: "outer" }), "boom");
  assert.equal(
    readVideoJobFailureMessage({ error: { message: " 内层 " }, message: "outer" }),
    "内层",
  );
  assert.equal(readVideoJobFailureMessage({ error: {}, message: "outer" }), "outer");
  assert.equal(readVideoJobFailureMessage({ error: 42, message: "outer" }), "outer");
});

test("失败原因负例：读不到失败信息时返回 undefined，不编造原因", () => {
  // 基准：同结构里带上 message 就能读到
  assert.equal(readVideoJobFailureMessage({ message: "outer" }), "outer");
  assert.equal(readVideoJobFailureMessage({ message: "   " }), undefined);
  assert.equal(readVideoJobFailureMessage({ status: "failed" }), undefined);
  assert.equal(readVideoJobFailureMessage(null), undefined);
});

test("任务状态：产物优先——即便 status 写着失败，有片子就是 succeeded", () => {
  assert.equal(readVideoJobState({ data: [{ b64_json: "AAA" }] }), "succeeded");
  assert.equal(readVideoJobState({ data: [{ b64_json: "AAA" }], status: "failed" }), "succeeded");
  assert.equal(readVideoJobState({ data: [{ b64_json: "AAA" }], error: "boom" }), "succeeded");
  assert.equal(
    readVideoJobState({ data: [{ b64_json: "AAA" }], status: "succeeded" }),
    "succeeded",
  );
});

test("任务状态：自称成功却没有产物判 failed，不能当成拿到了片子", () => {
  assert.equal(readVideoJobState({ status: "succeeded" }), "failed");
  assert.equal(readVideoJobState({ status: " SUCCEEDED " }), "failed");
  assert.equal(readVideoJobState({ status: "completed" }), "failed");
});

test("任务状态：失败词表与 error 字段都判 failed，error 优先于运行中的 status", () => {
  assert.equal(readVideoJobState({ status: "cancelled" }), "failed");
  assert.equal(readVideoJobState({ status: "Failed" }), "failed");
  assert.equal(readVideoJobState({ status: "expired" }), "failed");
  assert.equal(readVideoJobState({ error: { message: "上游 500" }, status: "running" }), "failed");
});

test("任务状态：运行词表（含大小写与首尾空白）判 running", () => {
  assert.equal(readVideoJobState({ status: "running" }), "running");
  assert.equal(readVideoJobState({ status: "  RUNNING  " }), "running");
  assert.equal(readVideoJobState({ status: "in_progress" }), "running");
  assert.equal(readVideoJobState({ status: "queued" }), "running");
});

test("任务状态：没见过的状态一律 running，看不懂绝不当成成功", () => {
  assert.equal(readVideoJobState({ status: "weird_state" }), "running");
  assert.equal(readVideoJobState({ status: "" }), "running");
  assert.equal(readVideoJobState({ status: 200 }), "running");
  assert.equal(readVideoJobState({ status: { state: "done" } }), "running");
});

test("任务状态负例：空载荷与只有空产物的回包都还在跑", () => {
  // 基准：同形状里 b64_json 非空就成功
  assert.equal(readVideoJobState({ data: [{ b64_json: "A" }] }), "succeeded");
  assert.equal(readVideoJobState({ data: [{ b64_json: "" }] }), "running");
  assert.equal(readVideoJobState({}), "running");
  assert.equal(readVideoJobState(null), "running");
});

test("入参 schema：合法形状通过，提示词与供应商去首尾空白", () => {
  assert.deepEqual(generateVideoInputSchema.parse({ prompt: "  一段日出  " }), {
    prompt: "一段日出",
  });
  assert.deepEqual(
    generateVideoInputSchema.parse({
      prompt: "p",
      provider_id: " provider-a ",
      seconds: 5,
      size: "1280x720",
    }),
    { prompt: "p", provider_id: "provider-a", seconds: 5, size: "1280x720" },
  );
  // 时长边界是闭区间
  assert.deepEqual(
    generateVideoInputSchema.parse({ prompt: "p", seconds: GENERATE_VIDEO_MIN_SECONDS }),
    { prompt: "p", seconds: 1 },
  );
  assert.equal(
    generateVideoInputSchema.safeParse({ prompt: "p", seconds: GENERATE_VIDEO_MAX_SECONDS })
      .success,
    true,
  );
  assert.equal(generateVideoInputSchema.safeParse({ prompt: "p", size: "720x1280" }).success, true);
});

test("入参 schema 负例：空白提示词、越界与小数时长、表外尺寸、未知字段都拒", () => {
  assert.equal(generateVideoInputSchema.safeParse({ prompt: "" }).success, false);
  assert.equal(generateVideoInputSchema.safeParse({ prompt: "  " }).success, false);
  assert.equal(generateVideoInputSchema.safeParse({ prompt: 1 }).success, false);
  assert.equal(
    generateVideoInputSchema.safeParse({ prompt: "p", seconds: GENERATE_VIDEO_MIN_SECONDS - 1 })
      .success,
    false,
  );
  assert.equal(
    generateVideoInputSchema.safeParse({ prompt: "p", seconds: GENERATE_VIDEO_MAX_SECONDS + 1 })
      .success,
    false,
  );
  assert.equal(generateVideoInputSchema.safeParse({ prompt: "p", seconds: 2.5 }).success, false);
  assert.equal(
    generateVideoInputSchema.safeParse({ prompt: "p", size: "1024x1024" }).success,
    false,
  );
  // 入参用 provider_id（下划线），拼成驼峰的 providerId 属于未知字段，必须拒
  assert.equal(generateVideoInputSchema.safeParse({ prompt: "p", providerId: "a" }).success, false);
  assert.deepEqual(GENERATE_VIDEO_SIZES, ["1280x720", "720x1280"]);
});

test("产物 schema：byte_size 可以为 0，负数、小数、非正时长、内联字节都拒", () => {
  assert.equal(generatedVideoArtifactSchema.safeParse(videoArtifact).success, true);
  assert.equal(
    generatedVideoArtifactSchema.safeParse({ ...videoArtifact, byte_size: 0 }).success,
    true,
  );
  assert.equal(
    generatedVideoArtifactSchema.safeParse({ ...videoArtifact, seconds: 3 }).success,
    true,
  );
  assert.equal(
    generatedVideoArtifactSchema.safeParse({ ...videoArtifact, byte_size: -1 }).success,
    false,
  );
  assert.equal(
    generatedVideoArtifactSchema.safeParse({ ...videoArtifact, byte_size: 1.5 }).success,
    false,
  );
  assert.equal(
    generatedVideoArtifactSchema.safeParse({ ...videoArtifact, seconds: 0 }).success,
    false,
  );
  assert.equal(
    generatedVideoArtifactSchema.safeParse({
      ...videoArtifact,
      seconds: Number.POSITIVE_INFINITY,
    }).success,
    false,
  );
  // 产物里只带引用与元数据：多传一份字节（b64_json）会被严格对象拒掉
  assert.equal(
    generatedVideoArtifactSchema.safeParse({ ...videoArtifact, b64_json: "AAA" }).success,
    false,
  );
});

test("输出 schema：videos 至少一条，cost 要么给金额要么明说未知", () => {
  assert.equal(
    generateVideoOutputSchema.safeParse({ cost: { amount: 0 }, videos: [videoArtifact] }).success,
    true,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({ cost: { unknown: true }, videos: [videoArtifact] })
      .success,
    true,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({ cost: { amount: 0.02 }, videos: [] }).success,
    false,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({ cost: { amount: -1 }, videos: [videoArtifact] }).success,
    false,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({
      cost: { amount: Number.POSITIVE_INFINITY },
      videos: [videoArtifact],
    }).success,
    false,
  );
  // 两种成本写法不能同时出现，也不能写 unknown: false
  assert.equal(
    generateVideoOutputSchema.safeParse({
      cost: { amount: 1, unknown: true },
      videos: [videoArtifact],
    }).success,
    false,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({ cost: { unknown: false }, videos: [videoArtifact] })
      .success,
    false,
  );
});

test("输出 schema：usage 可缺席（时长未知就用缺席表达），形状不对则拒", () => {
  const base = { cost: { unknown: true }, videos: [videoArtifact] };
  assert.equal("usage" in generateVideoOutputSchema.parse(base), false);
  assert.deepEqual(
    generateVideoOutputSchema.parse({
      ...base,
      usage: { capability: "video", quantity: 3, unit: "second" },
    }).usage,
    { capability: "video", quantity: 3, unit: "second" },
  );
  // unit 是必填的：让写入方自己挑单位，同一能力会出现两种记法
  assert.equal(
    generateVideoOutputSchema.safeParse({ ...base, usage: { capability: "video", quantity: 3 } })
      .success,
    false,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({
      ...base,
      usage: { capability: "video", quantity: 3, unit: "second", extra: 1 },
    }).success,
    false,
  );
  assert.equal(
    generateVideoOutputSchema.safeParse({
      ...base,
      usage: { capability: "video", quantity: -1, unit: "second" },
    }).success,
    false,
  );
});

test("工具限制：等待上限早于工具超时，轮询间隔小于等待上限", () => {
  assert.equal(GENERATE_VIDEO_TOOL_NAME, "generate_video");
  assert.equal(GENERATE_VIDEO_TOOL_LIMITS.minSeconds, GENERATE_VIDEO_MIN_SECONDS);
  assert.equal(GENERATE_VIDEO_TOOL_LIMITS.maxSeconds, GENERATE_VIDEO_MAX_SECONDS);
  assert.equal(GENERATE_VIDEO_TOOL_LIMITS.maxBytes, GENERATE_VIDEO_MAX_BYTES);
  assert.equal(GENERATE_VIDEO_TOOL_LIMITS.maxBytes, 64 * 1024 * 1024);
  assert.equal(GENERATE_VIDEO_TOOL_LIMITS.needsApproval, true);
  assert.ok(GENERATE_VIDEO_TOOL_LIMITS.maxWaitMs < GENERATE_VIDEO_TOOL_LIMITS.timeoutMs);
  assert.ok(GENERATE_VIDEO_TOOL_LIMITS.pollIntervalMs < GENERATE_VIDEO_TOOL_LIMITS.maxWaitMs);
});
