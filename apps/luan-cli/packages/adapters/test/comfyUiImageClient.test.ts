import assert from "node:assert/strict";
import test from "node:test";
import {
  buildComfyViewPath,
  buildComfyWorkflow,
  createComfyUiImageClient,
  guessImageMimeType,
  normalizeComfyBaseUrl,
  parseComfyHistoryEntry,
} from "../src/image/comfyui-client.js";

/**
 * 本地图像生成：ComfyUI 客户端（PRD-Luan-Work.md FR-15.2）。
 *
 * 这组用例的重心是**三段式协议里容易静默出错的地方**：工作流注入到哪个节点、轮询什么时候算
 * 结束、执行报错与"没图"必须分开、超时与取消不能互相吞掉。
 * 假 HTTP 完全离线，因此这些行为在任何机器上都能验证。
 */

/** 最小的工作流模板：两个文本节点（正/负）+ 采样器与潜空间节点。 */
function workflowTemplate(): Record<string, unknown> {
  return {
    "3": { class_type: "KSampler", inputs: { seed: 0, steps: 20 } },
    "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "sd_xl_base.safetensors" } },
    "5": { class_type: "EmptyLatentImage", inputs: { batch_size: 1, height: 1024, width: 1024 } },
    "6": { class_type: "CLIPTextEncode", inputs: { text: "positive placeholder" } },
    "7": { class_type: "CLIPTextEncode", inputs: { text: "negative placeholder" } },
    "9": { class_type: "SaveImage", inputs: { filename_prefix: "luan" } },
  };
}

interface StubCall {
  readonly body?: string;
  readonly method: string;
  readonly path: string;
}

/** 假 HttpClientPort：按路径返回构造好的响应，并记录调用顺序。 */
function stubHttp(
  handler: (call: StubCall) => { body?: string; bytes?: Uint8Array; status: number },
): { calls: StubCall[]; httpClient: { request: (request: { url: string; method?: string }, options?: { signal?: AbortSignal }) => Promise<unknown> } } {
  const calls: StubCall[] = [];
  return {
    calls,
    httpClient: {
      request: async (request, options) => {
        void options;
        const parsed = new URL(request.url);
        const call: StubCall = {
          // 记下**解码后的请求体**：断言"提示词真的进了提交体"要靠它（踩过一次：忘了记 body，
          // 结果断言永远为假，而失败原因看起来像"提示词没注入"）。
          ...(request.body === undefined ? {} : { body: new TextDecoder().decode(request.body as Uint8Array) }),
          ...(request.method === undefined ? {} : { method: request.method }),
          path: `${parsed.pathname}${parsed.search}`,
        };
        calls.push(call);
        const result = handler(call);
        return {
          body: result.bytes ?? new TextEncoder().encode(result.body ?? "{}"),
          bytes: (result.bytes ?? new TextEncoder().encode(result.body ?? "{}")).byteLength,
          durationMs: 1,
          headers: {},
          status: result.status,
          statusText: "",
          url: request.url,
        };
      },
    },
  };
}

test("地址与 MIME：只接受 http(s) 绝对地址；按扩展名给出图片类型", () => {
  assert.equal(normalizeComfyBaseUrl("http://127.0.0.1:8188///"), "http://127.0.0.1:8188");
  assert.throws(() => normalizeComfyBaseUrl("127.0.0.1:8188"), /http/u);
  assert.equal(guessImageMimeType("luan_00001_.png"), "image/png");
  assert.equal(guessImageMimeType("photo.JPEG"), "image/jpeg");
  assert.equal(guessImageMimeType("weird.bin"), "application/octet-stream");
  assert.equal(buildComfyViewPath({ filename: "a b.png", subfolder: "sub", type: "output" }), "/view?filename=a+b.png&subfolder=sub&type=output");
  assert.equal(buildComfyViewPath({ filename: "a.png" }), "/view?filename=a.png");
});

test("工作流注入：只改文本节点（第一个正向、第二个负向）与存在的 seed/batch_size", () => {
  const workflow = buildComfyWorkflow(workflowTemplate(), {
    batchSize: 4,
    negativePrompt: "blurry",
    prompt: "a red panda",
    seed: 12345,
  });
  const nodes = workflow as Record<string, { class_type: string; inputs: Record<string, unknown> }>;
  assert.equal(nodes["6"]?.inputs["text"], "a red panda");
  assert.equal(nodes["7"]?.inputs["text"], "blurry");
  assert.equal(nodes["3"]?.inputs["seed"], 12345);
  assert.equal(nodes["5"]?.inputs["batch_size"], 4);
  // 未提到的节点原样保留。
  assert.equal(nodes["4"]?.inputs["ckpt_name"], "sd_xl_base.safetensors");
});

test("工作流注入：没有文本节点要抛（模板与模型不匹配时早失败）", () => {
  assert.throws(() => buildComfyWorkflow({ "1": { class_type: "KSampler", inputs: {} } }, { prompt: "x" }), /文本节点/u);
  // 只有一个文本节点却给了负面提示词：**抛**而不是静默丢弃（丢了会让人查不出负面词为何不生效）。
  const single = { "1": { class_type: "CLIPTextEncode", inputs: { text: "" } } };
  assert.throws(() => buildComfyWorkflow(single, { negativePrompt: "no", prompt: "yes" }), /第二个文本节点/u);
});

test("历史解析：执行报错与「没有图」必须分开，图片引用按输出节点顺序收集", () => {
  assert.deepEqual(parseComfyHistoryEntry({ status: { status_str: "error" } }), {
    reason: "ComfyUI 执行报错（status_str=error）",
  });
  const parsed = parseComfyHistoryEntry({
    outputs: {
      "9": { images: [{ filename: "a.png", subfolder: "", type: "output" }, { filename: "b.png", type: "output" }] },
      "10": { images: [{ nope: 1 }] },
    },
    status: { status_str: "success" },
  });
  assert.equal("images" in parsed, true);
  if ("images" in parsed) {
    assert.deepEqual(parsed.images.map((image) => image.filename), ["a.png", "b.png"]);
  }
  assert.equal(parseComfyHistoryEntry("not-an-object").reason !== undefined, true);
});

test("生成：提交 → 轮询（先空后有）→ 取图，最终返回 base64 形状与云端一致", async () => {
  let historyCalls = 0;
  const http = stubHttp((call) => {
    if (call.path === "/prompt") return { body: JSON.stringify({ prompt_id: "pid-1" }), status: 200 };
    if (call.path.startsWith("/history/")) {
      historyCalls += 1;
      // 第一轮还没完成（历史里没有这个 id），第二轮出现。
      return historyCalls === 1
        ? { body: "{}", status: 200 }
        : {
            body: JSON.stringify({
              "pid-1": { outputs: { "9": { images: [{ filename: "out.png", type: "output" }] } }, status: { status_str: "success" } },
            }),
            status: 200,
          };
    }
    if (call.path.startsWith("/view?")) return { bytes: new Uint8Array([1, 2, 3]), status: 200 };
    return { body: "{}", status: 404 };
  });

  const client = createComfyUiImageClient({ httpClient: http.httpClient as never, pollIntervalMs: 0, sleep: async () => {} });
  const result = await client.generate({
    baseUrl: "http://127.0.0.1:8188",
    prompt: "a cat",
    workflowTemplate: workflowTemplate(),
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.promptId, "pid-1");
    assert.equal(result.images.length, 1);
    assert.equal(result.images[0]?.mimeType, "image/png");
    assert.equal(result.images[0]?.base64, Buffer.from([1, 2, 3]).toString("base64"));
  }
  // 提交体里带着注入后的提示词（否则就是"跑了个空工作流"）。
  const submit = http.calls.find((call) => call.path === "/prompt");
  assert.equal((submit?.body ?? "").includes("a cat"), true);
});

test("生成：提交被拒 / 执行报错 / 没有图 / 超时 四类结果各自如实报告", async () => {
  const make = (
    handler: (call: StubCall) => { body?: string; bytes?: Uint8Array; status: number },
    extra: { generationTimeoutMs?: number; now?: () => number } = {},
  ) => {
    const http = stubHttp(handler);
    return {
      calls: http.calls,
      client: createComfyUiImageClient({
        httpClient: http.httpClient as never,
        pollIntervalMs: 0,
        sleep: async () => {},
        ...extra,
      }),
    };
  };
  const run = (built: ReturnType<typeof make>, prompt = "x") =>
    built.client.generate({ baseUrl: "http://127.0.0.1:8188", prompt, workflowTemplate: workflowTemplate() });

  const rejected = await run(make(() => ({ body: JSON.stringify({ error: "invalid workflow" }), status: 400 })));
  assert.equal(rejected.ok, false);
  if (!rejected.ok) assert.equal(rejected.reason, "submit-rejected");

  const errored = await run(
    make((call) =>
      call.path === "/prompt"
        ? { body: JSON.stringify({ prompt_id: "p" }), status: 200 }
        : { body: JSON.stringify({ p: { status: { status_str: "error" } } }), status: 200 },
    ),
  );
  assert.equal(errored.ok, false);
  if (!errored.ok) assert.equal(errored.reason, "execution-error");

  const empty = await run(
    make((call) =>
      call.path === "/prompt"
        ? { body: JSON.stringify({ prompt_id: "p" }), status: 200 }
        : { body: JSON.stringify({ p: { outputs: {}, status: { status_str: "success" } } }), status: 200 },
    ),
  );
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.reason, "no-images");

  // 超时：时钟推过 deadline，必须**报错**而不是永远等（取消才有意义）。
  let now = 0;
  const timedOut = await run(
    make(
      (call) => (call.path === "/prompt" ? { body: JSON.stringify({ prompt_id: "p" }), status: 200 } : { body: "{}", status: 200 }),
      { generationTimeoutMs: 15_000, now: () => (now += 10_000) },
    ),
  );
  assert.equal(timedOut.ok, false);
  if (!timedOut.ok) assert.equal(timedOut.reason, "timeout");
});

test("取消：signal 已中止时立刻返回失败，不再继续轮询", async () => {
  const http = stubHttp((call) =>
    call.path === "/prompt" ? { body: JSON.stringify({ prompt_id: "p" }), status: 200 } : { body: "{}", status: 200 },
  );
  const controller = new AbortController();
  controller.abort();
  const client = createComfyUiImageClient({ httpClient: http.httpClient as never, pollIntervalMs: 0, sleep: async () => {} });
  const result = await client.generate({
    baseUrl: "http://127.0.0.1:8188",
    prompt: "x",
    signal: controller.signal,
    workflowTemplate: workflowTemplate(),
  });
  assert.equal(result.ok, false);
  // 只提交过，没有轮询：取消之后不该继续向 ComfyUI 施加负载。
  assert.equal(http.calls.filter((call) => call.path.startsWith("/history/")).length, 0);
});
