import assert from "node:assert/strict";
import test from "node:test";
import {
  generateImageToolEntry,
  type ImageGenerationPort,
} from "../src/tool/handlers/generate-image.js";

/**
 * GenerateImage 工具（PRD-Quin-Work.md FR-15.5 / FR-15.7）。
 *
 * 工具层只做三件事：校验输入、把请求交给端口、把结果映射成模型能读的形状。
 * 这里断言的就是这三件——尤其**输出里不带图像字节**（字节在 artifact 里，
 * 回灌进上下文会一次吃掉整个窗口）。
 */

const CONTEXT = {} as never;

async function runHandler(input: unknown, port?: ImageGenerationPort) {
  return await generateImageToolEntry.handler(input, {
    ...(port ? { imageGenerationPort: port } : {}),
  } as never);
}

const okPort = (overrides: Partial<Awaited<ReturnType<ImageGenerationPort["generate"]>>> = {}) =>
  ({
    async generate(request) {
      void request;
      return {
        cost: { amount: 0.08 },
        images: [
          {
            artifactId: "artifact-1",
            byteSize: 2048,
            mimeType: "image/png",
            modelId: "flux-1",
            providerId: "img-1",
          },
        ],
        ok: true,
        ...overrides,
      } as never;
    },
  }) satisfies ImageGenerationPort;

test("成功：把端口结果映射成 artifact 引用 + 元数据，且不带图像字节", async () => {
  const result = (await runHandler({ prompt: "一只猫" }, okPort())) as {
    cost?: unknown;
    images?: Array<Record<string, unknown>>;
    result?: false;
  };

  assert.equal(result.result, undefined, "成功结果不带 result:false");
  assert.deepEqual(result.cost, { amount: 0.08 });
  assert.equal(result.images?.length, 1);
  assert.deepEqual(result.images?.[0], {
    artifact_id: "artifact-1",
    byte_size: 2048,
    mime_type: "image/png",
    model_id: "flux-1",
    provider_id: "img-1",
  });
  assert.equal(
    Object.hasOwn(result.images?.[0] ?? {}, "base64"),
    false,
    "字节进 artifact：输出里不许出现 base64",
  );
});

test("端口缺席：业务失败并指路，而不是抛异常", async () => {
  const result = (await runHandler({ prompt: "x" })) as {
    errorCode?: number;
    message?: string;
    result?: boolean;
  };

  assert.equal(result.result, false);
  assert.equal(result.errorCode, 2);
  assert.match(String(result.message), /not configured/i);
  assert.match(String(result.message), /图像生成/, "要告诉用户去勾哪个能力");
});

test("输入不合法：校验失败（errorCode 1），不会把请求发出去", async () => {
  let called = 0;
  const port = {
    async generate() {
      called += 1;
      return { images: [], ok: true } as never;
    },
  } satisfies ImageGenerationPort;

  const result = (await runHandler({ prompt: "   " }, port)) as {
    errorCode?: number;
    result?: boolean;
  };
  assert.equal(result.result, false);
  assert.equal(result.errorCode, 1);
  assert.equal(called, 0, "校验没过就不该触达端口");

  const tooMany = (await runHandler({ count: 99, prompt: "x" }, port)) as { errorCode?: number };
  assert.equal(tooMany.errorCode, 1);
  assert.equal(called, 0);
});

test("端口失败：原样带上上游消息（errorCode 3）", async () => {
  const port = {
    async generate() {
      return { message: "provider 返回里没有可用的图像数据", ok: false } as never;
    },
  } satisfies ImageGenerationPort;

  const result = (await runHandler({ prompt: "x" }, port)) as {
    errorCode?: number;
    message?: string;
    result?: boolean;
  };
  assert.equal(result.result, false);
  assert.equal(result.errorCode, 3);
  assert.match(String(result.message), /没有可用的图像数据/);
});

test("成本两态：unknown 与 amount 都原样传给模型", async () => {
  const unknown = (await runHandler(
    { prompt: "x" },
    okPort({ cost: { unknown: true } as never }),
  )) as { cost?: unknown };
  assert.deepEqual(unknown.cost, { unknown: true });
});

test("降级路径：只在真降级时带上 routing，模型才能对用户说「走的是备用 provider」（FR-10.8）", async () => {
  const downgraded = await runHandler(
    { prompt: "一只猫" },
    okPort({
      routing: { attempted: ["primary", "backup"], downgraded: true, providerId: "backup" },
    }),
  );

  assert.deepEqual((downgraded as { routing?: unknown }).routing, {
    attempted: ["primary", "backup"],
    downgraded: true,
    provider_id: "backup",
  });

  // 没降级时输出形状与历史逐字一致：不凭空多一个字段让模型以为"发生了切换"。
  const plain = await runHandler({ prompt: "一只猫" }, okPort());
  assert.equal(Object.hasOwn(plain as object, "routing"), false);
});

/**
 * 图生图 / 局部重绘的入参（PRD-Quin-Work.md FR-15.8）。
 *
 * 工具层负责**把文件读成字节**（它有 FileSystemPort 与工作区边界），端口只收字节。
 * 这里要钉住：相对路径按工作目录解析、非图片文件明确失败、只给蒙版被 schema 拒绝、
 * 以及**字节真的传到了端口**（否则就是"看起来做了局部重绘、其实是新图"）。
 */
test("FR-15.8：init_image 与 mask_image 被读成字节后交给端口", async () => {
  const calls: Array<Record<string, unknown>> = [];
  const port = {
    async generate(request: Record<string, unknown>) {
      calls.push(request);
      return {
        cost: { amount: 0 },
        images: [{ artifactId: "a1", byteSize: 4, mimeType: "image/png", providerId: "comfy" }],
        ok: true,
      } as never;
    },
  } as unknown as ImageGenerationPort;

  const fileSystemPort = {
    async readBinaryFile(request: { path: string }) {
      return { bytesRead: 4, content: new Uint8Array([1, 2, 3, 4]), path: request.path, sizeBytes: 4 };
    },
  };

  const result = (await generateImageToolEntry.handler(
    { init_image: "assets/base.png", mask_image: "assets/base-mask.png", prompt: "戴帽子" },
    {
      fileSystemPort,
      imageGenerationPort: port,
      workingDirectory: process.cwd(),
      workspaceRoot: process.cwd(),
    } as never,
  )) as { result?: false };

  assert.equal(result.result, undefined);
  assert.equal(calls.length, 1);
  const call = calls[0] as { initImage?: { base64: string; filename: string; mimeType: string }; maskImage?: { filename: string } };
  assert.equal(call.initImage?.filename, "base.png");
  assert.equal(call.initImage?.mimeType, "image/png");
  assert.equal(Buffer.from(call.initImage?.base64 ?? "", "base64").toString("hex"), "01020304");
  assert.equal(call.maskImage?.filename, "base-mask.png");
});

test("FR-15.8：非图片文件明确失败（不把任意文件当底图发出去）", async () => {
  const result = (await generateImageToolEntry.handler(
    { init_image: "notes.txt", prompt: "改一下" },
    {
      fileSystemPort: { async readBinaryFile() { return {}; } },
      imageGenerationPort: okPort(),
      workingDirectory: process.cwd(),
      workspaceRoot: process.cwd(),
    } as never,
  )) as { message?: string; result?: false };
  assert.equal(result.result, false);
  assert.match(result.message ?? "", /不是可识别的图片文件/u);
});

test("FR-15.8：只给蒙版被 schema 拒绝（没有底图的“重绘”没有意义）", async () => {
  const result = (await generateImageToolEntry.handler(
    { mask_image: "m.png", prompt: "改一下" },
    { imageGenerationPort: okPort() } as never,
  )) as { message?: string; result?: false };
  assert.equal(result.result, false);
  assert.match(result.message ?? "", /init_image|蒙版/u);
});
