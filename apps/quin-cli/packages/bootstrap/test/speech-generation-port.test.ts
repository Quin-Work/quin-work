import assert from "node:assert/strict";
import test from "node:test";
import {
  createHttpClientError,
  type HttpClientPort,
  type HttpClientRequest,
  type HttpClientResponse,
  type SessionId,
  type ToolBinaryArtifactWriteRequest,
} from "@quin/contracts";
import type { Provider, ProviderCapability } from "@quin/provider";
import { createSpeechGenerationPort } from "../src/app/speech-generation-port.js";
import type { ProviderRegistryModelSource } from "../src/app/provider-registry-model-runtime.js";

/**
 * 语音合成端口的宿主装配（PRD-Quin-Work.md FR-14.5 / FR-14.7）。
 *
 * 图像/视频那一套的三条重点在这里同样成立（可执行引导、字节进 artifact、没价格 = unknown），
 * 外加语音独有的一条：**计费依据是实际送进去的字符数**，不是回包字节数——
 * 同一个字符数换成 wav 会让字节数翻十倍，但账单不一样。
 */

const SESSION_ID = "session-speech-test" as SessionId;
const SPEECH_URL = "https://tts.example.com/v1/audio/speech";

interface ProviderSpec {
  capabilities?: readonly ProviderCapability[];
  models?: readonly {
    enabled?: boolean;
    modelId: string;
    perMinute?: number;
    perThousandChars?: number;
  }[];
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
        pricing:
          model.perThousandChars === undefined && model.perMinute === undefined
            ? null
            : {
                tts: {
                  ...(model.perMinute === undefined ? {} : { perMinute: model.perMinute }),
                  ...(model.perThousandChars === undefined
                    ? {}
                    : { perThousandChars: model.perThousandChars }),
                },
              },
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

function audioHttp(spec: { bytes?: Uint8Array; contentType?: string; status?: number }): {
  http: HttpClientPort;
  requests: HttpClientRequest[];
} {
  const requests: HttpClientRequest[] = [];
  const body = spec.bytes ?? new TextEncoder().encode("MP3-BYTES");
  return {
    http: {
      async request(request): Promise<HttpClientResponse> {
        requests.push(request);
        return {
          body,
          bytes: body.byteLength,
          durationMs: 1,
          headers: spec.contentType ? { "content-type": spec.contentType } : {},
          status: spec.status ?? 200,
          statusText: "OK",
          url: request.url,
        };
      },
    },
    requests,
  };
}

function artifactStoreOf(): {
  requests: ToolBinaryArtifactWriteRequest[];
  writeToolResultBinaryArtifact(request: ToolBinaryArtifactWriteRequest): Promise<{
    bytes: number;
    contentType: string;
    createdAt: Date;
    id: string;
    uri: string;
  }>;
} {
  const requests: ToolBinaryArtifactWriteRequest[] = [];
  return {
    requests,
    async writeToolResultBinaryArtifact(request: ToolBinaryArtifactWriteRequest) {
      requests.push(request);
      const index = requests.length;
      return {
        bytes: request.content.byteLength,
        contentType: request.contentType,
        createdAt: new Date(0),
        id: `artifact-a${index}`,
        uri: `quin-artifact://${encodeURIComponent(request.sessionId)}/artifact-a${index}`,
      };
    },
  };
}

function portOf(spec: {
  artifactStore?: object;
  http: HttpClientPort;
  maxBytes?: number;
  providers: readonly Provider[];
}) {
  return createSpeechGenerationPort({
    artifactStore: (spec.artifactStore ?? artifactStoreOf()) as never,
    currentSelection: () => undefined,
    httpClient: spec.http,
    ...(spec.maxBytes === undefined ? {} : { maxBytes: spec.maxBytes }),
    registry: registryOf(spec.providers),
    sessionId: SESSION_ID,
  });
}

const ttsProvider = (perThousandChars?: number) =>
  providerOf({
    capabilities: ["tts"],
    models: [{ modelId: "tts-1", ...(perThousandChars === undefined ? {} : { perThousandChars }) }],
    providerId: "tts",
  });

test("没有可用的语音 provider：给的是可执行引导，不是崩溃", async () => {
  const outcome = await portOf({
    http: audioHttp({}).http,
    providers: [providerOf({ capabilities: ["text"], providerId: "text-only" })],
  }).synthesize({ text: "你好" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /语音合成/u);
});

test("点名了没有 TTS 能力的 provider：说清是能力没勾，也不出网", async () => {
  const { http, requests } = audioHttp({});
  const outcome = await portOf({
    http,
    providers: [providerOf({ capabilities: ["stt"], providerId: "stt-only" })],
  }).synthesize({ text: "你好", providerId: "stt-only" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /没有声明语音合成能力/u);
  assert.equal(requests.length, 0);
});

test("成功：请求带音色与格式，字节进 artifact，按字符数计费", async () => {
  const artifacts = artifactStoreOf();
  const { http, requests } = audioHttp({ contentType: "audio/mpeg" });
  const outcome = await portOf({
    artifactStore: artifacts,
    http,
    providers: [ttsProvider(2)],
  }).synthesize({ text: "你好，世界", toolCallId: "call-tts-1", voice: "nova" });

  assert.equal(outcome.ok, true);
  assert.equal(requests[0]?.url, SPEECH_URL);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(requests[0]?.body ?? new Uint8Array())), {
    input: "你好，世界",
    model: "tts-1",
    response_format: "mp3",
    voice: "nova",
  });
  assert.equal(artifacts.requests.length, 1);
  assert.equal(artifacts.requests[0]?.contentType, "audio/mpeg");
  assert.equal(artifacts.requests[0]?.toolCallId, "call-tts-1");

  assert.equal(outcome.ok ? outcome.audio.artifactId : "", "artifact-a1");
  assert.equal(outcome.ok ? outcome.audio.chars : 0, 5, "计费依据是字符数（5 个字）");
  assert.equal(outcome.ok ? outcome.audio.voice : "", "nova");
  // 2 元 / 千字符 × 5 字 = 0.01
  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { amount: 0.01 });
});

test("没配价格：成本是 unknown，不是 0", async () => {
  const outcome = await portOf({ http: audioHttp({}).http, providers: [ttsProvider()] }).synthesize(
    {
      text: "你好",
    },
  );

  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.ok ? outcome.cost : undefined, { unknown: true });
});

test("超过体积上限：拒绝且不落盘", async () => {
  const artifacts = artifactStoreOf();
  const outcome = await portOf({
    artifactStore: artifacts,
    http: audioHttp({}).http,
    maxBytes: 4,
    providers: [ttsProvider()],
  }).synthesize({ text: "你好" });

  assert.equal(outcome.ok, false);
  assert.match(outcome.ok === false ? outcome.message : "", /超过上限/u);
  assert.equal(artifacts.requests.length, 0);
});

test("上游失败与出网失败：都带原因回来", async () => {
  const upstream = await portOf({
    http: audioHttp({
      bytes: new TextEncoder().encode(JSON.stringify({ error: { message: "voice not found" } })),
      status: 400,
    }).http,
    providers: [ttsProvider()],
  }).synthesize({ text: "你好" });
  assert.equal(upstream.ok, false);
  assert.equal(upstream.ok === false ? upstream.message : "", "voice not found");

  const failing: HttpClientPort = {
    async request(request) {
      throw createHttpClientError({
        code: "proxy_error",
        message: "代理拒绝连接",
        url: request.url,
      });
    },
  };
  const network = await portOf({ http: failing, providers: [ttsProvider()] }).synthesize({
    text: "你好",
  });
  assert.equal(network.ok, false);
  assert.match(network.ok === false ? network.message : "", /proxy_error/u);
});

test("链首失败：自动降级到备用 TTS provider，且只落盘成功那一次（FR-10.8）", async () => {
  const artifacts = artifactStoreOf();
  const urls: string[] = [];
  const bytes = new TextEncoder().encode("MP3-BYTES");
  const http: HttpClientPort = {
    async request(request): Promise<HttpClientResponse> {
      urls.push(request.url);
      if (request.url.includes("primary.example.com")) {
        throw createHttpClientError({ code: "timeout", message: "请求超时", url: request.url });
      }
      return {
        body: bytes,
        bytes: bytes.byteLength,
        durationMs: 1,
        headers: {},
        status: 200,
        statusText: "OK",
        url: request.url,
      };
    },
  };
  const outcome = await portOf({
    artifactStore: artifacts,
    http,
    providers: [
      providerOf({ capabilities: ["tts"], models: [{ modelId: "tts-1" }], providerId: "primary" }),
      providerOf({ capabilities: ["tts"], models: [{ modelId: "tts-1" }], providerId: "backup" }),
    ],
  }).synthesize({ text: "你好" });

  assert.equal(outcome.ok, true);
  assert.equal(urls.length, 2, "两个 provider 各调用一次");
  assert.deepEqual(outcome.ok ? outcome.routing : undefined, {
    attempted: ["primary", "backup"],
    downgraded: true,
    providerId: "backup",
  });
  assert.equal(outcome.ok ? outcome.audio.providerId : "", "backup");
  assert.equal(artifacts.requests.length, 1, "只落盘成功那一次的音频");
});
