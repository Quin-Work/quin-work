import assert from "node:assert/strict";
import test from "node:test";
import {
  generateVideoToolEntry,
  type VideoGenerationPort,
} from "../src/tool/handlers/generate-video.js";
import { validateJsonSchemaValue } from "../src/tool/json-schema.js";

/**
 * GenerateVideo 工具（PRD-Luan-Work.md FR-15.3 / FR-15.6）。
 *
 * 与图像工具同构，所以断言也同构：校验输入、把请求交给端口（含取消信号与 toolCallId）、
 * 把结果映射成**不带字节**的引用与元数据。视频这一侧多两条：一次调用可能要等几分钟，
 * 所以（a）宿主接了后台面就只交句柄，（b）同步路径上取消必须真的传下去。
 */

async function runHandler(input: unknown, port?: VideoGenerationPort) {
  return await generateVideoToolEntry.handler(input, {
    abortSignal: new AbortController().signal,
    toolCallId: "call-9",
    ...(port ? { videoGenerationPort: port } : {}),
  } as never);
}

/** 后台形态的端口：句柄立刻可用，出片过程由测试自己控制。 */
const backgroundPort = (overrides: Record<string, unknown> = {}) =>
  ({
    async generate() {
      throw new Error("宿主接了后台面，不该走同步路径");
    },
    async startBackground() {
      return { ok: true, taskId: "video_abc" } as never;
    },
    async getTask() {
      return undefined;
    },
    async waitForTask() {
      return undefined;
    },
    async cancelTask() {
      return undefined;
    },
    ...overrides,
  }) satisfies VideoGenerationPort;

const okPort = (overrides: Record<string, unknown> = {}) =>
  ({
    async generate() {
      return {
        cost: { amount: 0.6 },
        ok: true,
        videos: [
          {
            artifactId: "artifact-v1",
            byteSize: 4_194_304,
            mimeType: "video/mp4",
            modelId: "vid-1",
            providerId: "video-1",
            seconds: 5,
          },
        ],
        ...overrides,
      } as never;
    },
  }) satisfies VideoGenerationPort;

test("成功：映射成 artifact 引用 + 元数据，且不带视频字节", async () => {
  const result = (await runHandler({ prompt: "一只猫在跑", seconds: 5 }, okPort())) as {
    cost?: unknown;
    result?: false;
    videos?: Array<Record<string, unknown>>;
  };

  assert.equal(result.result, undefined, "成功结果不带 result:false");
  assert.deepEqual(result.cost, { amount: 0.6 });
  assert.deepEqual(result.videos?.[0], {
    artifact_id: "artifact-v1",
    byte_size: 4_194_304,
    mime_type: "video/mp4",
    model_id: "vid-1",
    provider_id: "video-1",
    seconds: 5,
  });
  assert.equal(
    Object.hasOwn(result.videos?.[0] ?? {}, "base64"),
    false,
    "字节进 artifact：输出里不许出现 base64",
  );
});

test("端口缺席：业务失败并指路（勾「视频生成」），而不是抛异常", async () => {
  const result = (await runHandler({ prompt: "x" })) as {
    errorCode?: number;
    message?: string;
    result?: boolean;
  };

  assert.equal(result.result, false);
  assert.equal(result.errorCode, 2);
  assert.match(String(result.message), /not configured/i);
  assert.match(String(result.message), /视频生成/, "要告诉用户去勾哪个能力");
});

test("输入不合法：校验失败（errorCode 1），不会把请求发出去", async () => {
  let called = 0;
  const port = {
    async generate() {
      called += 1;
      return { ok: true, videos: [] } as never;
    },
  } satisfies VideoGenerationPort;

  const blank = (await runHandler({ prompt: "   " }, port)) as { errorCode?: number };
  assert.equal(blank.errorCode, 1);

  const tooLong = (await runHandler({ prompt: "x", seconds: 600 }, port)) as {
    errorCode?: number;
  };
  assert.equal(tooLong.errorCode, 1);
  assert.equal(called, 0, "校验没过就不该触达端口");
});

test("请求把取消信号与 toolCallId 一起交给端口（否则取消不了长任务、产物也认不了亲）", async () => {
  let seen: { signal?: AbortSignal; toolCallId?: string } = {};
  const port = {
    async generate(request) {
      seen = { signal: request.signal, toolCallId: request.toolCallId };
      return { cost: { unknown: true }, ok: true, videos: [] } as never;
    },
  } satisfies VideoGenerationPort;

  await runHandler({ prompt: "x" }, port);

  assert.equal(seen.toolCallId, "call-9");
  assert.ok(seen.signal, "取消信号必须传下去");
});

test("端口失败与未知成本：都原样传给模型", async () => {
  const port = {
    async generate() {
      return { message: "视频任务 job-1 失败。", ok: false } as never;
    },
  } satisfies VideoGenerationPort;

  const failed = (await runHandler({ prompt: "x" }, port)) as {
    errorCode?: number;
    message?: string;
  };
  assert.equal(failed.errorCode, 3);
  assert.match(String(failed.message), /job-1/);

  const unknown = (await runHandler({ prompt: "x" }, okPort({ cost: { unknown: true } }))) as {
    cost?: unknown;
  };
  assert.deepEqual(unknown.cost, { unknown: true });
});

// ============================================================
// 后台形态（PRD-Luan-Work.md FR-15.6）
// ============================================================
// 工具层的新契约只有三条：**提交后立刻回句柄**、**失败与同步路径同形**、**声明容得下句柄**。
// 生成过程本身（进度 / 结果 / 取消）属于端口与后台追踪器，在
// test/generate-video-background.test.ts 与 bootstrap 的端口测试里断言。

test("宿主接了后台面：提交后立刻返回任务句柄，不等出片完成", async () => {
  let generated = 0;
  let handled = 0;
  const port = backgroundPort({
    async generate() {
      generated += 1;
      return { ok: true, videos: [] } as never;
    },
    async startBackground() {
      handled += 1;
      return { ok: true, taskId: "video_abc" } as never;
    },
  });

  const startedAt = Date.now();
  const result = (await runHandler({ prompt: "一只猫在跑", seconds: 5 }, port)) as {
    backgroundTaskId?: string;
    response?: string;
    result?: false;
    status?: string;
  };
  const elapsedMs = Date.now() - startedAt;

  assert.equal(result.status, "backgrounded");
  assert.equal(result.backgroundTaskId, "video_abc");
  assert.equal(result.result, undefined, "拿到句柄是成功，不是业务失败");
  assert.match(String(result.response), /background/);
  assert.match(String(result.response), /video_abc/, "文案里必须给出 id，模型才知道拿什么去查");
  assert.equal(handled, 1);
  assert.equal(generated, 0, "后台可用时不该再走同步那条路");
  assert.ok(elapsedMs < 1_000, "句柄必须立刻返回——一次生成几分钟，工具调用不能等它");
});

test("后台路径同样把取消信号与 toolCallId 交给端口（句柄交出前那一段仍可被中断）", async () => {
  let seen: { signal?: AbortSignal; toolCallId?: string } = {};
  const port = backgroundPort({
    async startBackground(request: { signal?: AbortSignal; toolCallId?: string }) {
      seen = { signal: request.signal, toolCallId: request.toolCallId };
      return { ok: true, taskId: "video_abc" } as never;
    },
  });

  await runHandler({ prompt: "x" }, port);

  assert.equal(seen.toolCallId, "call-9");
  assert.ok(seen.signal, "取消信号必须继续交给端口");
});

test("端口预检判定这次一定成不了：与同步路径同形的业务失败（errorCode 3）", async () => {
  const port = backgroundPort({
    async startBackground() {
      return {
        message:
          "没有可用于「视频生成」的 provider。请在设置里添加一个视频 provider，并在它的能力里勾选「视频生成」。",
        ok: false,
      } as never;
    },
  });

  const result = (await runHandler({ prompt: "一只猫在跑" }, port)) as {
    errorCode?: number;
    message?: string;
    result?: boolean;
  };

  assert.equal(result.result, false);
  assert.equal(result.errorCode, 3);
  assert.match(String(result.message), /视频生成/u);
});

test("工具声明容得下两种成功形状：句柄与产物都必须能过 outputSchema 校验", () => {
  const schema = generateVideoToolEntry.outputSchema;
  const backgrounded = {
    backgroundTaskId: "video_abc",
    response: "The video generation started in the background with ID: video_abc.",
    status: "backgrounded",
  };
  const completed = {
    cost: { amount: 0.5 },
    videos: [
      {
        artifact_id: "artifact-v1",
        byte_size: 4_194_304,
        mime_type: "video/mp4",
        provider_id: "video-1",
        seconds: 5,
      },
    ],
  };

  // 校验器就是执行器用来判"输出合法"的那一个（validateOutput → validateJsonSchemaValue）：
  // 声明少写一个字段，成功的后台结果会被判成非法输出。
  assert.equal(validateJsonSchemaValue(backgrounded, schema).valid, true);
  assert.equal(validateJsonSchemaValue(completed, schema).valid, true);
  assert.equal(
    validateJsonSchemaValue({ ...backgrounded, task_id: "video_abc" }, schema).valid,
    false,
    "声明是 additionalProperties:false 的闭合形状，不该放过没声明的字段",
  );
});

test("模型面内容：后台形态只说那段话（不是一坨 JSON），同步形态保持 JSON 形状", () => {
  const backgrounded = generateVideoToolEntry.formatModelContent?.({
    backgroundTaskId: "video_abc",
    response: "The video generation started in the background with ID: video_abc.",
    status: "backgrounded",
  });
  assert.equal(backgrounded, "The video generation started in the background with ID: video_abc.");

  const sync = generateVideoToolEntry.formatModelContent?.({ cost: { amount: 0.5 }, videos: [] });
  assert.match(String(sync), /"cost"/, "同步路径输出带 cost / videos，转散文会丢字段");
});
