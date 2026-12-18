import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import {
  createHttpClientError,
  type FileSystemPort,
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
} from "@quin/contracts";
import type { Provider, ProviderCapability } from "@quin/provider";
import { createTranscriptionPort } from "../src/app/transcription-port.js";
import type { ProviderRegistryModelSource } from "../src/app/provider-registry-model-runtime.js";

/**
 * 语音转写端口的宿主装配（PRD-Quin-Work.md FR-14.1 / FR-14.3）。
 *
 * 四个生成类端口里唯一**读本地文件**的那个，所以这里的断言重心是**边界**：
 * 越界路径必须被拒（且不能读、不能出网）、扩展名白名单必须生效、
 * 体积上限交给文件系统端口在执行前判。另外还要盯住"成本不猜"这条：
 * 按分钟计费而时长未知时，成本是 unknown，不是 0、也不是拿文件大小估的数。
 */

const WORKDIR = "/workspace/project";
const ROOT = "/workspace";
const STT_URL = "https://stt.example.com/v1/audio/transcriptions";

interface ProviderSpec {
  capabilities?: readonly ProviderCapability[];
  models?: readonly { enabled?: boolean; modelId: string; perMinute?: number }[];
  providerId: string;
}

function providerOf(spec: ProviderSpec): Provider {
  return {
    config: {
      api: {
        baseUrl: `https://${spec.providerId}.example.com/v1`,
        headers: null,
        type: "openai-chat-completions",
      },
      capabilities: spec.capabilities ?? null,
    },
    models: (spec.models ?? []).map((model) => ({
      config: {
        enabled: model.enabled ?? true,
        pricing: model.perMinute === undefined ? null : { stt: { perMinute: model.perMinute } },
      },
      modelId: model.modelId,
    })),
    providerId: spec.providerId,
  } as unknown as Provider;
}

function registryOf(providers: readonly Provider[]): ProviderRegistryModelSource {
  return {
    getModel: (providerId, modelId) =>
      providers
        .find((entry) => entry.providerId === providerId)
        ?.models.find((model) => model.modelId === modelId),
    getProvider: (providerId) => providers.find((entry) => entry.providerId === providerId),
    getView: () => ({ providers, revision: 1 }),
    onDidChange: () => () => {},
    validateSelection: (() => ({ ok: true })) as ProviderRegistryModelSource["validateSelection"],
  };
}

/** 记账版文件系统：只实现端口用到的那一个方法。 */
function fileSystemOf(spec?: { bytes?: Uint8Array; fail?: Error }): {
  reads: string[];
  port: Pick<FileSystemPort, "readBinaryFile">;
} {
  const reads: string[] = [];
  const bytes = spec?.bytes ?? new TextEncoder().encode("AUDIO-BYTES");
  return {
    reads,
    port: {
      async readBinaryFile(request) {
        reads.push(request.path);
        if (spec?.fail) throw spec.fail;
        return {
          bytesRead: bytes.byteLength,
          content: bytes,
          path: request.path,
          sizeBytes: bytes.byteLength,
        };
      },
    },
  };
}

function transcriptHttp(spec: { body?: unknown; status?: number }): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  const bytes = new TextEncoder().encode(
    typeof spec.body === "string" ? spec.body : JSON.stringify(spec.body ?? { text: "你好" }),
  );
  return {
    http: {
      async request(request): Promise<HttpClientResponse> {
        requests.push(request);
        return {
          body: bytes,
          bytes: bytes.byteLength,
          durationMs: 1,
          headers: {},
          status: spec.status ?? 200,
          statusText: "OK",
          url: request.url,
        };
      },
    },
    requests,
  };
}

function portOf(spec: {
  fileSystem: Pick<FileSystemPort, "readBinaryFile">;
  http: HttpClientPort;
  maxBytes?: number;
  providers: readonly Provider[];
}) {
  return createTranscriptionPort({
    currentSelection: () => undefined,
    fileSystem: spec.fileSystem,
    httpClient: spec.http,
    ...(spec.maxBytes === undefined ? {} : { maxBytes: spec.maxBytes }),
    registry: registryOf(spec.providers),
  });
}

const sttProvider = (perMinute?: number) =>
  providerOf({
    capabilities: ["stt"],
    models: [{ modelId: "whisper-1", ...(perMinute === undefined ? {} : { perMinute }) }],
    providerId: "stt",
  });

const baseRequest = { path: "meeting.mp3", workingDirectory: WORKDIR, workspaceRoot: ROOT };

test("没有可用的 STT provider：给的是可执行引导，不是崩溃", async () => {
  const files = fileSystemOf();
  const outcome = await portOf({
    fileSystem: files.port,
    http: transcriptHttp({}).http,
    providers: [providerOf({ capabilities: ["text"], providerId: "text-only" })],
  }).transcribe(baseRequest);

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /语音识别/u);
  assert.equal(files.reads.length, 0, "没有 provider 就不该读文件");
});

test("越界路径：拒读、拒传，且不触达文件系统与网络", async () => {
  const files = fileSystemOf();
  const { http, requests } = transcriptHttp({});
  const port = portOf({ fileSystem: files.port, http, providers: [sttProvider()] });

  // 两种越界：相对路径往上跳出工作区，以及绝对路径直接指到工作区外。
  const relativeEscape = await port.transcribe({ ...baseRequest, path: "../../secret.mp3" });
  const absoluteEscape = await port.transcribe({
    ...baseRequest,
    path: resolve(ROOT, "..", "secret.mp3"),
  });

  for (const outcome of [relativeEscape, absoluteEscape]) {
    assert.equal(outcome.ok, false);
    assert.match(outcome.ok === false ? outcome.message : "", /工作区之外/u);
  }
  assert.equal(files.reads.length, 0);
  assert.equal(requests.length, 0);
});

test("工作区内但不在工作目录下：允许（工作区是边界，工作目录只是解析起点）", async () => {
  const files = fileSystemOf();
  const outcome = await portOf({
    fileSystem: files.port,
    http: transcriptHttp({ body: { text: "hi" } }).http,
    providers: [sttProvider()],
  }).transcribe({ ...baseRequest, path: resolve(ROOT, "other", "audio.mp3") });

  assert.equal(outcome.ok, true);
  assert.deepEqual(files.reads, [resolve(ROOT, "other", "audio.mp3")]);
});

test("扩展名不在白名单：拒绝，且不读文件（不猜格式）", async () => {
  const files = fileSystemOf();
  const { http, requests } = transcriptHttp({});
  const outcome = await portOf({
    fileSystem: files.port,
    http,
    providers: [sttProvider()],
  }).transcribe({ ...baseRequest, path: "notes.txt" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /不支持的音频扩展名/u);
  assert.equal(files.reads.length, 0);
  assert.equal(requests.length, 0);
});

test("成功：读到的字节走 multipart 上传，回包出文字与源文件大小", async () => {
  const files = fileSystemOf({ bytes: new TextEncoder().encode("HELLO-AUDIO") });
  const { http, requests } = transcriptHttp({ body: { text: "你好，世界" } });
  const outcome = await portOf({
    fileSystem: files.port,
    http,
    providers: [sttProvider()],
  }).transcribe({ ...baseRequest, language: "zh", prompt: "Quin Work" });

  assert.equal(outcome.ok, true);
  assert.deepEqual(files.reads, [resolve(WORKDIR, "meeting.mp3")], "相对路径按工作目录解析");
  assert.equal(requests[0]?.url, STT_URL);

  const body = new TextDecoder().decode(requests[0]?.body ?? new Uint8Array());
  assert.match(body, /name="language"/);
  assert.match(body, /\r\nzh\r\n/);
  assert.match(body, /Quin Work/, "提示词也要进表单");
  assert.match(body, /HELLO-AUDIO/, "文件字节必须在正文里");
  assert.match(body, /filename="meeting\.mp3"/);

  assert.equal(outcome.ok ? outcome.transcription.text : "", "你好，世界");
  assert.equal(outcome.ok ? outcome.transcription.sourceBytes : 0, 11);
  assert.equal(outcome.ok ? outcome.transcription.modelId : "", "whisper-1");
});

test("成本不猜：按分钟计费但时长未知 → unknown（即便配了价格）", async () => {
  const files = fileSystemOf();
  const outcome = await portOf({
    fileSystem: files.port,
    http: transcriptHttp({ body: { text: "hi" } }).http,
    providers: [sttProvider(6)],
  }).transcribe(baseRequest);

  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { unknown: true });
});

test("体积上限：判在读取那一刻（文件系统端口收到 maxBytes），不是读完再看", async () => {
  let seenMaxBytes: number | undefined;
  const { http } = transcriptHttp({ body: { text: "hi" } });
  await portOf({
    fileSystem: {
      async readBinaryFile(request) {
        seenMaxBytes = request.maxBytes;
        return {
          bytesRead: 1,
          content: new Uint8Array([1]),
          path: request.path,
          sizeBytes: 1,
        };
      },
    },
    http,
    maxBytes: 1024,
    providers: [sttProvider()],
  }).transcribe(baseRequest);

  assert.equal(seenMaxBytes, 1024);
});

test("读文件失败与上游失败：都把原因带回来", async () => {
  const readFail = await portOf({
    fileSystem: fileSystemOf({ fail: new Error("EACCES: permission denied") }).port,
    http: transcriptHttp({}).http,
    providers: [sttProvider()],
  }).transcribe(baseRequest);
  assert.equal(readFail.ok, false);
  assert.match(readFail.ok === false ? readFail.message : "", /permission denied/u);

  const upstream = await portOf({
    fileSystem: fileSystemOf().port,
    http: transcriptHttp({ body: { error: { message: "file too large" } }, status: 413 }).http,
    providers: [sttProvider()],
  }).transcribe(baseRequest);
  assert.equal(upstream.ok, false);
  assert.equal(upstream.ok === false ? upstream.message : "", "file too large");
});

test("出网失败：带上 code", async () => {
  const failing: HttpClientPort = {
    async request(request) {
      throw createHttpClientError({
        code: "egress_blocked",
        message: "出网被拒",
        url: request.url,
      });
    },
  };
  const outcome = await portOf({
    fileSystem: fileSystemOf().port,
    http: failing,
    providers: [sttProvider()],
  }).transcribe(baseRequest);

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /egress_blocked/u);
});

test("远程 ASR DeepSeek：不需要配置 provider，请求官方 /v1/tools/asr 且只发 file", async () => {
  const files = fileSystemOf();
  const { http, requests } = transcriptHttp({
    body: { request_id: "req_1", text: "DeepSeek 识别结果", duration_ms: 1200 },
  });
  const outcome = await portOf({
    fileSystem: files.port,
    http,
    providers: [],
  }).transcribe({
    ...baseRequest,
    path: "meeting.wav",
    remote: {
      protocol: "deepseek",
      baseUrl: "https://api.deepseek.com",
      apiKey: "sk-deepseek-key",
      model: "ignored-by-deepseek",
      language: "zh",
    },
  });

  assert.equal(outcome.ok, true);
  assert.equal(requests[0]?.url, "https://api.deepseek.com/v1/tools/asr");
  assert.equal(requests[0]?.headers?.["authorization"], "Bearer sk-deepseek-key");
  const body = new TextDecoder().decode(requests[0]?.body ?? new Uint8Array());
  assert.match(body, /name="file"; filename="meeting\.wav"/);
  assert.doesNotMatch(body, /name="(?:model|language|response_format)"/);
  assert.equal(outcome.ok ? outcome.transcription.text : "", "DeepSeek 识别结果");
  assert.equal(outcome.ok ? outcome.transcription.providerId : "", "remote-asr");
});

test("远程 ASR DeepSeek：非 WAV / Ogg Opus 文件在本地直接拒绝，不读盘不出网", async () => {
  const files = fileSystemOf();
  const { http, requests } = transcriptHttp({});
  const outcome = await portOf({
    fileSystem: files.port,
    http,
    providers: [],
  }).transcribe({
    ...baseRequest,
    path: "meeting.mp3",
    remote: { protocol: "deepseek", baseUrl: "https://api.deepseek.com", apiKey: "sk-test" },
  });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /DeepSeek ASR 仅支持/u);
  assert.equal(files.reads.length, 0);
  assert.equal(requests.length, 0);
});

test("链首失败：自动降级到备用 STT provider，且音频只读一次（FR-10.8）", async () => {
  const files = fileSystemOf();
  const urls: string[] = [];
  const payload = new TextEncoder().encode(JSON.stringify({ text: "备用转写结果" }));
  const http: HttpClientPort = {
    async request(request): Promise<HttpClientResponse> {
      urls.push(request.url);
      if (request.url.includes("primary.example.com")) {
        throw createHttpClientError({ code: "timeout", message: "请求超时", url: request.url });
      }
      return {
        body: payload,
        bytes: payload.byteLength,
        durationMs: 1,
        headers: {},
        status: 200,
        statusText: "OK",
        url: request.url,
      };
    },
  };
  const outcome = await portOf({
    fileSystem: files.port,
    http,
    providers: [
      providerOf({
        capabilities: ["stt"],
        models: [{ modelId: "whisper-1" }],
        providerId: "primary",
      }),
      providerOf({
        capabilities: ["stt"],
        models: [{ modelId: "whisper-1" }],
        providerId: "backup",
      }),
    ],
  }).transcribe(baseRequest);

  assert.equal(outcome.ok, true);
  assert.equal(urls.length, 2, "两个 provider 各调用一次");
  assert.deepEqual(outcome.ok ? outcome.routing : undefined, {
    attempted: ["primary", "backup"],
    downgraded: true,
    providerId: "backup",
  });
  assert.equal(outcome.ok ? outcome.transcription.providerId : "", "backup");
  assert.equal(files.reads.length, 1, "换 provider 不该重读一次音频");
});
