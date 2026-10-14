import assert from "node:assert/strict";
import test from "node:test";
import {
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
} from "@luan/contracts";
import { createComfyUiImageClient } from "../src/image/comfyui-client.js";
import {
  buildComfyUploadBody,
  injectComfyImages,
  parseComfyUploadResponse,
} from "../src/image/comfyui-image-edit.js";

/**
 * 图生图 / 局部重绘的上传与注入（PRD-Luan-Work.md FR-15.8）。
 *
 * 两条最要紧的：
 *   ① 上传**先于**提交，且上传失败整体失败——没有底图的"重绘"出来的是一张新图；
 *   ② 模板里没有 LoadImage/LoadImageMask 时**报错**，而不是静默忽略用户给的图片。
 */

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AARAAI/wH+r0QAAAAASUVORK5CYII=";

function httpOf(handler: (request: HttpClientRequest) => { body?: unknown; status?: number }): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  return {
    http: {
      async request(request): Promise<HttpClientResponse> {
        requests.push(request);
        const result = handler(request);
        const body = new TextEncoder().encode(
          typeof result.body === "string" ? result.body : JSON.stringify(result.body ?? {}),
        );
        return {
          body,
          bytes: body.byteLength,
          durationMs: 1,
          headers: {},
          status: result.status ?? 200,
          statusText: "OK",
          url: request.url,
        };
      },
    },
    requests,
  };
}

test("上传体：真 multipart（边界、Content-Disposition、字节原样）", () => {
  const { body, contentType } = buildComfyUploadBody({ base64: PNG_BASE64, filename: "tool-1.png" });
  const text = Buffer.from(body).toString("latin1");
  assert.match(contentType, /^multipart\/form-data; boundary=/u);
  assert.match(text, /name="image"; filename="tool-1\.png"/u);
  assert.match(text, /name="overwrite"\r\n\r\ntrue/u);
  assert.equal(text.endsWith("--\r\n"), true, "必须以结束边界收尾");
  // 图片字节原样在体里（不能被当成文本处理过）。
  assert.equal(Buffer.from(body).includes(Buffer.from(PNG_BASE64, "base64")), true);
  assert.throws(() => buildComfyUploadBody({ base64: "", filename: "x.png" }), /空的/u);
});

test("注入：第一个 LoadImage 收底图、第一个 LoadImageMask 收蒙版；缺节点要报错", () => {
  const workflow = {
    "1": { class_type: "LoadImage", inputs: { image: "old.png" } },
    "2": { class_type: "LoadImageMask", inputs: { image: "old-mask.png" } },
    "6": { class_type: "CLIPTextEncode", inputs: { text: "" } },
  } as Record<string, unknown>;
  injectComfyImages(workflow, { initImageName: "up-1.png", maskImageName: "up-mask.png" });
  const nodes = workflow as Record<string, { inputs: Record<string, unknown> }>;
  assert.equal(nodes["1"]?.inputs["image"], "up-1.png");
  assert.equal(nodes["2"]?.inputs["image"], "up-mask.png");

  // 没有注入项时原样返回（不该为了"没要图生图"而要求模板必须有 LoadImage）。
  assert.deepEqual(injectComfyImages({ a: 1 }, {}), { a: 1 });

  assert.throws(
    () => injectComfyImages({ "6": { class_type: "CLIPTextEncode", inputs: {} } }, { initImageName: "x.png" }),
    /LoadImage/u,
  );
  assert.throws(
    () => injectComfyImages({ "1": { class_type: "LoadImage", inputs: {} } }, { maskImageName: "m.png" }),
    /LoadImageMask/u,
  );
});

test("上传响应：只认带 name 的对象（缺 name 一律不可用）", () => {
  assert.deepEqual(parseComfyUploadResponse({ name: "a.png" }), { name: "a.png" });
  assert.equal("reason" in parseComfyUploadResponse({}), true);
  assert.equal("reason" in parseComfyUploadResponse("nope"), true);
  assert.equal("reason" in parseComfyUploadResponse({ name: "  " }), true);
});

test("端到端：先 /upload/image（multipart）→ 再 /prompt（工作流里是上传后的文件名）", async () => {
  const { http, requests } = httpOf((request) => {
    const path = new URL(request.url).pathname;
    if (path === "/upload/image") return { body: { name: "uploaded-1.png" } };
    if (path === "/prompt") return { body: { prompt_id: "edit-1" } };
    if (path.startsWith("/history/")) {
      return {
        body: JSON.stringify({
          "edit-1": { outputs: { "9": { images: [{ filename: "out.png", type: "output" }] } } },
        }),
      };
    }
    return { body: "{}" };
  });
  const client = createComfyUiImageClient({ httpClient: http, pollIntervalMs: 0, sleep: async () => {} });
  const result = await client.generate({
    baseUrl: "http://127.0.0.1:8188",
    initImage: { base64: PNG_BASE64, filename: "tool-1.png" },
    maskImage: { base64: PNG_BASE64, filename: "tool-1-mask.png" },
    prompt: "让它戴一顶帽子",
    workflowTemplate: {
      "1": { class_type: "LoadImage", inputs: { image: "" } },
      "2": { class_type: "LoadImageMask", inputs: { image: "" } },
      "6": { class_type: "CLIPTextEncode", inputs: { text: "" } },
      "7": { class_type: "CLIPTextEncode", inputs: { text: "" } },
      "9": { class_type: "SaveImage", inputs: {} },
    },
  });
  assert.equal(result.ok, true);
  const paths = requests.map((request) => new URL(request.url).pathname);
  // 顺序：两次上传都在提交之前。
  assert.deepEqual(paths.slice(0, 3), ["/upload/image", "/upload/image", "/prompt"]);
  const submit = requests.find((request) => new URL(request.url).pathname === "/prompt");
  const submitted = new TextDecoder().decode(submit?.body as Uint8Array);
  assert.equal(submitted.includes("uploaded-1.png"), true, "提交体里必须是上传后的文件名");
  assert.equal(submitted.includes("tool-1-mask.png"), false, "本地文件名不该出现在提交体里");
});

test("上传失败：整体失败，且不会提交任何工作流（没有底图的重绘等于出了一张新图）", async () => {
  const { http, requests } = httpOf((request) =>
    new URL(request.url).pathname === "/upload/image" ? { body: "boom", status: 500 } : { body: {} },
  );
  const client = createComfyUiImageClient({ httpClient: http, pollIntervalMs: 0, sleep: async () => {} });
  const result = await client.generate({
    baseUrl: "http://127.0.0.1:8188",
    initImage: { base64: PNG_BASE64, filename: "tool-1.png" },
    prompt: "x",
    workflowTemplate: {
      "1": { class_type: "LoadImage", inputs: { image: "" } },
      "6": { class_type: "CLIPTextEncode", inputs: { text: "" } },
    },
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.message, /上传底图失败/u);
  assert.equal(requests.some((request) => new URL(request.url).pathname === "/prompt"), false);
});
