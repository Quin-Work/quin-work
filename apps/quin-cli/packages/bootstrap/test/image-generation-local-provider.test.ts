import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
  type SessionId,
  type ToolBinaryArtifactWriteRequest,
} from "@quin/contracts";
import type { Provider } from "@quin/provider";
import { createImageGenerationPort } from "../src/app/image-generation-port.js";
import type { ProviderRegistryModelSource } from "../src/app/provider-registry-model-runtime.js";
import { createComfyUiImageClient } from "@quin/adapters/image";
import {
  createLocalImageWorkflowReader,
  createLocalVideoWorkflowReader,
  isLocalProvider,
  readLocalImageWorkflow,
  resolveLocalImageWorkflowPath,
  resolveLocalVideoWorkflowPath,
} from "../src/app/local-image-workflow.js";

/**
 * 本地（ComfyUI）图像生成接进端口（PRD-Quin-Work.md FR-15.2）。
 *
 * 这组用例守三件事：
 *   ① **协议不能串**：本地 provider 必须走 `/prompt` 工作流协议，绝不能按云端那样 POST
 *      `/images/generations`（那会得到一次注定失败的上游调用）；
 *   ② **缺模板要给可执行引导**，且**允许降级**到云端备用 provider；
 *   ③ **本地成本记 0 而不是 unknown**（本地确实不花钱，"未知"会让用量面板看起来像漏账）。
 */

const SESSION_ID = "session-local-image-test" as SessionId;
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AARAAI/wH+r0QAAAAASUVORK5CYII=";

function providerOf(spec: {
  accessType?: string | null;
  baseUrl?: string;
  capabilities?: readonly string[];
  group?: string | null;
  providerId: string;
}): Provider {
  return {
    config: {
      access: spec.accessType === undefined ? null : { type: spec.accessType },
      api: { baseUrl: spec.baseUrl ?? "http://127.0.0.1:8188", headers: null, type: "openai-chat-completions" },
      capabilities: spec.capabilities ?? ["image"],
      group: spec.group ?? null,
    },
    models: [{ config: { enabled: true, pricing: null }, modelId: "local-model" }],
    providerId: spec.providerId,
  } as unknown as Provider;
}

function registryOf(providers: readonly Provider[]): ProviderRegistryModelSource {
  return {
    getModel: (providerId, modelId) =>
      providers.find((entry) => entry.providerId === providerId)?.models.find((model) => model.modelId === modelId),
    getProvider: (providerId) => providers.find((entry) => entry.providerId === providerId),
    getView: () => ({ providers, revision: 1 }),
    onDidChange: () => () => {},
    validateSelection: (() => ({ ok: true })) as ProviderRegistryModelSource["validateSelection"],
  };
}

/** 按脚本回的 HTTP stub：ComfyUI 的三段式协议需要不同路径回不同内容。 */
function scriptedHttp(
  handler: (request: HttpClientRequest) => { body?: string; bytes?: Uint8Array; status?: number },
): { http: HttpClientPort; requests: HttpClientRequest[] } {
  const requests: HttpClientRequest[] = [];
  return {
    http: {
      async request(request): Promise<HttpClientResponse> {
        requests.push(request);
        const result = handler(request);
        const body = result.bytes ?? new TextEncoder().encode(result.body ?? "{}");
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

function artifactStoreOf() {
  const requests: ToolBinaryArtifactWriteRequest[] = [];
  return {
    requests,
    async writeToolResultBinaryArtifact(request: ToolBinaryArtifactWriteRequest) {
      requests.push(request);
      return {
        bytes: request.content.byteLength,
        contentType: request.contentType,
        createdAt: new Date(0),
        id: `artifact-${requests.length}`,
        uri: `quin-artifact://artifact-${requests.length}`,
      };
    },
  };
}

/** 一份最小的 ComfyUI 工作流（API 格式）。 */
const WORKFLOW = {
  "3": { class_type: "KSampler", inputs: { seed: 1 } },
  "5": { class_type: "EmptyLatentImage", inputs: { batch_size: 1 } },
  "6": { class_type: "CLIPTextEncode", inputs: { text: "placeholder" } },
  "7": { class_type: "CLIPTextEncode", inputs: { text: "placeholder" } },
  "9": { class_type: "SaveImage", inputs: {} },
};

test("provider 判别：access.type=local 与 group=local 都算本地；其余不算", () => {
  assert.equal(isLocalProvider({ access: { type: "local" } }), true);
  assert.equal(isLocalProvider({ group: "local" }), true);
  assert.equal(isLocalProvider({ access: { type: "api-key" }, group: "cloud" }), false);
  assert.equal(isLocalProvider({}), false);
});

test("工作流模板：路径按存储根推导；缺失/坏 JSON/非对象三种失败各自给可执行引导", () => {
  assert.equal(
    resolveLocalImageWorkflowPath("C:\\data").endsWith(join("cli", "comfyui", "workflow.json")),
    true,
  );

  const missing = readLocalImageWorkflow({ path: "C:\\nope\\workflow.json" }, () => {
    throw new Error("ENOENT");
  });
  assert.equal(missing.ok, false);
  if (!missing.ok) {
    assert.match(missing.message, /Save \(API Format\)/u);
    assert.match(missing.message, /workflow\.json/u);
  }

  const badJson = readLocalImageWorkflow({ path: "x" }, () => "{ not json");
  assert.equal(badJson.ok, false);
  if (!badJson.ok) assert.match(badJson.message, /不是合法 JSON/u);

  const notObject = readLocalImageWorkflow({ path: "x" }, () => "[1,2,3]");
  assert.equal(notObject.ok, false);
  if (!notObject.ok) assert.match(notObject.message, /节点图/u);

  const ok = readLocalImageWorkflow({ path: "x" }, () => JSON.stringify(WORKFLOW));
  assert.equal(ok.ok, true);
});

test("本地 provider：走 ComfyUI 工作流协议（不是 /images/generations），成本记 0", async () => {
  let historyCalls = 0;
  const http = scriptedHttp((request) => {
    const path = new URL(request.url).pathname;
    if (path === "/prompt") return { body: JSON.stringify({ prompt_id: "pid-local" }) };
    if (path.startsWith("/history/")) {
      historyCalls += 1;
      return historyCalls === 1
        ? { body: "{}" }
        : {
            body: JSON.stringify({
              "pid-local": {
                outputs: { "9": { images: [{ filename: "out.png", type: "output" }] } },
                status: { status_str: "success" },
              },
            }),
          };
    }
    if (path === "/view") return { bytes: Buffer.from(PNG_BASE64, "base64") };
    return { status: 404 };
  });
  const artifacts = artifactStoreOf();
  const port = createImageGenerationPort({
    artifactStore: artifacts as never,
    currentSelection: () => undefined,
    httpClient: http.http,
    registry: registryOf([providerOf({ accessType: "local", providerId: "comfy-local" })]),
    resolveComfyWorkflow: () => ({ ok: true, path: "test", template: WORKFLOW }),
    sessionId: SESSION_ID,
  } as never);

  const outcome = await port.generate({ count: 1, prompt: "a red panda" });
  assert.equal(outcome.ok, true);
  if (outcome.ok) {
    assert.equal(outcome.images.length, 1);
    assert.equal(outcome.images[0]?.providerId, "comfy-local");
    // 本地不花钱：0 而不是 unknown（否则用量面板会显示成"这笔没算钱"）。
    assert.deepEqual(outcome.cost, { amount: 0 });
  }
  // 协议断言：一次都没碰云端的图像端点。
  const paths = http.requests.map((request) => new URL(request.url).pathname);
  assert.equal(paths.includes("/prompt"), true);
  assert.equal(paths.some((path) => path.includes("images/generations")), false);
  // 提交体里带着注入后的提示词。
  const submit = http.requests.find((request) => new URL(request.url).pathname === "/prompt");
  assert.equal(new TextDecoder().decode(submit?.body ?? new Uint8Array()).includes("a red panda"), true);
  // 图片落盘走 artifact（不进上下文）。
  assert.equal(artifacts.requests.length, 1);
});

test("本地 provider 缺模板：给出可执行引导，并允许降级到云端备用 provider", async () => {
  const cloudHttp = scriptedHttp((request) =>
    new URL(request.url).pathname.includes("images/generations")
      ? { body: JSON.stringify({ data: [{ b64_json: PNG_BASE64 }] }) }
      : { status: 404 },
  );
  const port = createImageGenerationPort({
    artifactStore: artifactStoreOf() as never,
    currentSelection: () => undefined,
    httpClient: cloudHttp.http,
    registry: registryOf([
      providerOf({ accessType: "local", providerId: "comfy-local" }),
      providerOf({
        baseUrl: "https://cloud.example.com/v1",
        capabilities: ["image"],
        providerId: "cloud-image",
      }),
    ]),
    // 模板缺失：本地这一路必须失败，但**不能**阻止降级到云端。
    resolveComfyWorkflow: () => ({ message: "缺少工作流模板：请放到 …/workflow.json", ok: false }),
    sessionId: SESSION_ID,
  } as never);

  const outcome = await port.generate({ count: 1, prompt: "cat" });
  assert.equal(outcome.ok, true);
  if (outcome.ok) {
    assert.equal(outcome.routing?.providerId, "cloud-image");
    assert.equal(outcome.routing?.downgraded, true, "降级必须被标注");
    // 云端没有价格配置 → 成本仍然是 unknown（与本地记 0 的区别正在这里）。
    assert.deepEqual(outcome.cost, { unknown: true });
  }
});

test("没有接工作流读取时，本地 provider 失败但文案可执行（不是空白错误）", async () => {
  const http = scriptedHttp(() => ({ status: 404 }));
  const port = createImageGenerationPort({
    artifactStore: artifactStoreOf() as never,
    currentSelection: () => undefined,
    httpClient: http.http,
    registry: registryOf([providerOf({ accessType: "local", providerId: "comfy-local" })]),
    sessionId: SESSION_ID,
  } as never);

  const outcome = await port.generate({ prompt: "cat" });
  assert.equal(outcome.ok, false);
  if (!outcome.ok) assert.match(outcome.message, /工作流模板|存储根/u);
});

test("存储根可用时，装配层给出的读取函数按约定路径找模板（放进文件即可生效，无需重启）", () => {
  const directory = mkdtempSync(join(tmpdir(), "quin-local-image-"));
  try {
    const reader = createLocalImageWorkflowReader(directory);
    assert.ok(reader);
    // 还没放模板：给出可执行引导。
    const missing = reader();
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.match(missing.message, /Save \(API Format\)/u);

    // 放进去之后再读一次：立刻生效（这正是不缓存的原因）。
    const path = resolveLocalImageWorkflowPath(directory);
    mkdirSync(join(directory, "cli", "comfyui"), { recursive: true });
    writeFileSync(path, JSON.stringify(WORKFLOW), "utf8");
    const loaded = reader();
    assert.equal(loaded.ok, true);
    if (loaded.ok) assert.equal(Object.keys(loaded.template).length, Object.keys(WORKFLOW).length);

    // 没有存储根时不接本地路径（由调用方决定降级或报错）。
    assert.equal(createLocalImageWorkflowReader(undefined), undefined);

    // 视频工作流是**另一份文件**：图像模板存在不该让视频那一路看起来"已就绪"。
    assert.equal(resolveLocalVideoWorkflowPath(directory).endsWith("video-workflow.json"), true);
    const videoReader = createLocalVideoWorkflowReader(directory);
    assert.ok(videoReader);
    const videoMissing = videoReader();
    assert.equal(videoMissing.ok, false);
    if (!videoMissing.ok) assert.match(videoMissing.message, /video-workflow\.json/u);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("内容过滤（FR-15.10）：开关关闭=不判定；开启无分类器=拒绝出图（fail-closed）", async () => {
  const http = scriptedHttp((request) => {
    const path = new URL(request.url).pathname;
    if (path === "/prompt") return { body: JSON.stringify({ prompt_id: "pid-safety" }) };
    if (path.startsWith("/history/")) {
      return {
        body: JSON.stringify({
          "pid-safety": {
            outputs: { "9": { images: [{ filename: "out.png", type: "output" }] } },
            status: { status_str: "success" },
          },
        }),
      };
    }
    return { bytes: Buffer.from(PNG_BASE64, "base64") };
  });

  const build = (safety: { classify?: unknown; enabled: boolean } | undefined) => {
    const artifacts = artifactStoreOf();
    return {
      artifacts,
      port: createImageGenerationPort({
        artifactStore: artifacts as never,
        currentSelection: () => undefined,
        httpClient: http.http,
        ...(safety === undefined ? {} : { imageSafety: safety as never }),
        registry: registryOf([providerOf({ accessType: "local", providerId: "comfy-local" })]),
        resolveComfyWorkflow: () => ({ ok: true, path: "test", template: WORKFLOW }),
        sessionId: SESSION_ID,
      } as never),
    };
  };

  // 关（默认）：不调用分类器，正常出图。
  const off = build({ enabled: false });
  const offOutcome = await off.port.generate({ prompt: "x" });
  assert.equal(offOutcome.ok, true);
  assert.equal(off.artifacts.requests.length, 1);

  // 开但没有分类器：拒绝，并且**一个 artifact 都不写**。
  const unconfigured = build({ enabled: true });
  const unconfiguredOutcome = await unconfigured.port.generate({ prompt: "x" });
  assert.equal(unconfiguredOutcome.ok, false);
  if (!unconfiguredOutcome.ok) assert.match(unconfiguredOutcome.message, /没有配置分类器/u);
  assert.equal(unconfigured.artifacts.requests.length, 0);

  // 开且分类器报错：同样拒绝（判不了就不出图）。
  const broken = build({
    classify: { classify: async () => ({ message: "分类服务超时", ok: false }) },
    enabled: true,
  });
  const brokenOutcome = await broken.port.generate({ prompt: "x" });
  assert.equal(brokenOutcome.ok, false);
  if (!brokenOutcome.ok) assert.match(brokenOutcome.message, /分类器不可用|超时/u);
  assert.equal(broken.artifacts.requests.length, 0);

  // 开且判为拦截：拒绝，且不写 artifact。
  const blocked = build({
    classify: { classify: async () => ({ ok: true, verdict: { blocked: true, reason: "命中策略" } }) },
    enabled: true,
  });
  const blockedOutcome = await blocked.port.generate({ prompt: "x" });
  assert.equal(blockedOutcome.ok, false);
  if (!blockedOutcome.ok) assert.match(blockedOutcome.message, /内容过滤拦截/u);
  assert.equal(blocked.artifacts.requests.length, 0);

  // 开且放行：正常出图（分类器被真的调用过）。
  let classifyCalls = 0;
  const allowed = build({
    classify: {
      classify: async () => {
        classifyCalls += 1;
        return { ok: true, verdict: { blocked: false, score: 0.1 } };
      },
    },
    enabled: true,
  });
  const allowedOutcome = await allowed.port.generate({ prompt: "x" });
  assert.equal(allowedOutcome.ok, true);
  assert.equal(classifyCalls, 1);
  assert.equal(allowed.artifacts.requests.length, 1);
});

/**
 * 本地视频（FR-15.4，实验性）。
 *
 * 与本地图像**共用同一个 ComfyUI 客户端**（协议完全相同），差别只有产物类型与工作流文件。
 * 这条用例要钉住的是"视频节点把结果放在别的输出键里也能取到"——VHS 这类节点用 `gifs`/`videos`，
 * 按节点名硬编码的解码方式在真实工作流上会拿不到文件。
 */
test("本地视频：走同一个 ComfyUI 客户端，产物从 gifs/videos 这类输出键里取回", async () => {
  const http = scriptedHttp((request) => {
    const path = new URL(request.url).pathname;
    if (path === "/prompt") return { body: JSON.stringify({ prompt_id: "vid-1" }) };
    if (path.startsWith("/history/")) {
      return {
        body: JSON.stringify({
          "vid-1": {
            // 视频节点的输出键名由节点决定：这里故意用 `gifs`（VHS 的常见形状）。
            outputs: { "42": { gifs: [{ filename: "clip.mp4", subfolder: "video", type: "output" }] } },
            status: { status_str: "success" },
          },
        }),
      };
    }
    return { bytes: new Uint8Array([0, 1, 2, 3]) };
  });

  const client = createComfyUiImageClient({
    httpClient: http.http,
    now: () => 0,
    pollIntervalMs: 0,
    sleep: async () => {},
  });
  const result = await client.generate({
    baseUrl: "http://127.0.0.1:8188",
    outputKind: "video",
    prompt: "a walking cat",
    workflowTemplate: {
      "3": { class_type: "KSampler", inputs: { seed: 1 } },
      "6": { class_type: "CLIPTextEncode", inputs: { text: "" } },
      "7": { class_type: "CLIPTextEncode", inputs: { text: "" } },
      "42": { class_type: "VHS_VideoCombine", inputs: {} },
    },
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.images.length, 1);
    // 扩展名决定 MIME：mp4 → video/mp4（本地视频产物要能被 UI 当视频处理）。
    assert.equal(result.images[0]?.mimeType, "video/mp4");
  }
  const view = http.requests.find((request) => new URL(request.url).pathname === "/view");
  assert.equal(new URL(view?.url as string).searchParams.get("subfolder"), "video");
});
