import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { IQuinTaskService } from "@quin/services";
import {
  handleLauncherSubmitTask,
  handleLauncherTranscribeVoice,
  handleScreenshotOcrRemote,
  mapLauncherAttachmentsToPrompt,
} from "../src/host/launcherHostHandlers.js";

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function mockFetch(handler: (url: string, init: RequestInit) => { status?: number; body: string }) {
  const original = globalThis.fetch;
  const calls: Array<{ url: string; init: RequestInit }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const requestInit = init ?? {};
    calls.push({ url, init: requestInit });
    const result = handler(url, requestInit);
    const status = result.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => result.body,
    } as Response;
  }) as typeof fetch;
  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

test("附件映射：普通文件保留路径与大小，截图 dataUrl 落临时文件", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-launcher-test-"));
  try {
    const filePath = join(dir, "notes.md");
    await writeFile(filePath, "# hello", "utf8");
    const result = await mapLauncherAttachmentsToPrompt([
      { kind: "file", path: filePath, name: "notes.md" },
      { kind: "image", dataUrl: PNG_DATA_URL, name: "shot.png", mimeType: "image/png" },
    ]);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.attachments.length, 2);
    const fileAttachment = result.attachments[0];
    assert.equal(fileAttachment?.kind, "file");
    if (fileAttachment?.kind === "file") {
      assert.equal(fileAttachment.localPath, filePath);
      assert.equal(fileAttachment.mimeType, "text/markdown");
      assert.equal(fileAttachment.sizeBytes, 7);
    }
    const imageAttachment = result.attachments[1];
    assert.equal(imageAttachment?.kind, "image");
    if (imageAttachment?.kind === "image") {
      assert.ok(imageAttachment.localPath);
      assert.ok(imageAttachment.localPath.startsWith(tmpdir()));
      await rm(imageAttachment.localPath, { force: true }).catch(() => undefined);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("附件映射：非法截图 dataUrl 返回可读错误", async () => {
  const result = await mapLauncherAttachmentsToPrompt([
    { kind: "image", dataUrl: "not-a-data-url", name: "bad.png" },
  ]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /截图附件/);
});

test("提交任务：附件传给 sendPrompt，成功回执带 taskId", async () => {
  const captured: Array<Record<string, unknown>> = [];
  const taskService = {
    createTask: async (params: Record<string, unknown>) => ({
      taskId: "task-1",
      traceId: "trace-1",
      ...params,
    }),
    sendPrompt: async (params: Record<string, unknown>) => {
      captured.push(params);
      return undefined;
    },
  } as unknown as IQuinTaskService;
  const result = await handleLauncherSubmitTask(
    {
      prompt: "帮我总结一下",
      workspacePath: "/tmp/project",
      attachments: [{ kind: "image", dataUrl: PNG_DATA_URL, name: "shot.png" }],
    },
    { taskService },
  );
  assert.equal(result.ok, true);
  assert.equal(result.taskId, "task-1");
  assert.equal(captured.length, 1);
  const sent = captured[0];
  assert.equal(sent?.content, "帮我总结一下");
  const attachments = sent?.attachments as Array<{ kind: string }> | undefined;
  assert.equal(attachments?.length, 1);
  assert.equal(attachments?.[0]?.kind, "image");
  const localPath = (attachments?.[0] as { localPath?: string } | undefined)?.localPath;
  if (localPath) await rm(localPath, { force: true }).catch(() => undefined);
});

test("提交任务：缺少任务服务时返回可读错误码", async () => {
  const result = await handleLauncherSubmitTask(
    { prompt: "hi", workspacePath: "/tmp/project" },
    { taskService: undefined },
  );
  assert.equal(result.ok, false);
  assert.equal(result.errorCode, "task-service-unavailable");
});

test("语音识别：按模型 provider 的 ASR 能力上传 WebM 并读取返回文本", async () => {
  const fetchMock = mockFetch(() => ({ body: JSON.stringify({ text: "你好世界" }) }));
  try {
    const result = await handleLauncherTranscribeVoice(
      { audioBase64: Buffer.from("fake-webm").toString("base64"), extension: "webm" },
      {
        getSettings: async () => ({}) as never,
        loadCredential: async () => null,
        resolveProviderByCapability: async (capability) =>
          capability === "stt"
            ? {
                providerId: "asr-provider",
                baseUrl: "https://asr.example.com/v1",
                apiKey: "secret-key",
                model: "whisper-1",
              }
            : null,
      },
    );
    assert.equal(result.ok, true);
    assert.equal(result.text, "你好世界");
    assert.equal(result.providerId, "asr-provider");
    assert.equal(fetchMock.calls.length, 1);
    assert.equal(
      fetchMock.calls[0]?.url,
      "https://asr.example.com/v1/audio/transcriptions",
    );
  } finally {
    fetchMock.restore();
  }
});

test("语音识别：DeepSeek provider 自动拼接 /v1/tools/asr 且只发 file 字段", async () => {
  const fetchMock = mockFetch(() => ({ body: JSON.stringify({ text: "识别结果" }) }));
  try {
    const result = await handleLauncherTranscribeVoice(
      { audioBase64: Buffer.from("RIFF-fake").toString("base64"), extension: "wav" },
      {
        getSettings: async () => ({}) as never,
        loadCredential: async () => null,
        resolveProviderByCapability: async (capability) =>
          capability === "stt"
            ? {
                providerId: "deepseek",
                baseUrl: "https://api.deepseek.com",
                apiKey: "sk-deepseek",
                model: "ignored",
              }
            : null,
      },
    );
    assert.equal(result.ok, true);
    assert.equal(fetchMock.calls[0]?.url, "https://api.deepseek.com/v1/tools/asr");
    const form = fetchMock.calls[0]?.init.body as FormData;
    assert.equal(form.get("model"), null);
    assert.equal(form.get("language"), null);
  } finally {
    fetchMock.restore();
  }
});

test("语音识别：未配置 ASR provider 时给出设置指引", async () => {
  const result = await handleLauncherTranscribeVoice(
    { audioBase64: "YQ==", extension: "webm" },
    {
      getSettings: async () => ({}) as never,
      loadCredential: async () => null,
      resolveProviderByCapability: async () => null,
    },
  );
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /未配置语音识别/);
});

test("远程 OCR：调用 OpenAI 兼容视觉接口并提取文字", async () => {
  const fetchMock = mockFetch(() => ({
    body: JSON.stringify({ choices: [{ message: { content: "识别出的文字" } }] }),
  }));
  try {
    const result = await handleScreenshotOcrRemote(
      { pngBase64: "iVBORw0KGgo=", language: "zh-Hans" },
      {
        getSettings: async () =>
          ({
            ocrMode: "remote",
            ocrRemoteBaseUrl: "https://ark.example.com/api/v3",
            ocrRemoteModel: "doubao-vision-pro",
          }) as never,
        loadCredential: async (key) => (key === "launcher-ocr-remote" ? "ocr-key" : null),
      },
    );
    assert.equal(result.ok, true);
    assert.equal(result.text, "识别出的文字");
    assert.equal(result.mode, "remote");
    assert.equal(fetchMock.calls[0]?.url, "https://ark.example.com/api/v3/chat/completions");
    const body = String(fetchMock.calls[0]?.init.body ?? "");
    assert.match(body, /data:image\/png;base64,iVBORw0KGgo=/);
    assert.match(body, /doubao-vision-pro/);
  } finally {
    fetchMock.restore();
  }
});

test("远程 OCR：未配置接口地址时返回可读提示", async () => {
  const result = await handleScreenshotOcrRemote(
    { pngBase64: "iVBORw0KGgo=" },
    { getSettings: async () => ({ ocrMode: "remote" }) as never, loadCredential: async () => null },
  );
  assert.equal(result.ok, false);
  assert.equal(result.mode, "remote");
  assert.match(result.error ?? "", /设置 › OCR/);
});

test("远程 OCR：专用地址/模型未填时按 ocrRemoteProviderId 解析模型提供方", async () => {
  const fetchMock = mockFetch(() => ({
    body: JSON.stringify({ choices: [{ message: { content: "提供方文字" } }] }),
  }));
  const resolvedIds: string[] = [];
  try {
    const result = await handleScreenshotOcrRemote(
      { pngBase64: "iVBORw0KGgo=" },
      {
        getSettings: async () =>
          ({ ocrMode: "remote", ocrRemoteProviderId: "provider-1" }) as never,
        loadCredential: async () => null,
        resolveProvider: async (providerId) => {
          resolvedIds.push(providerId);
          return {
            baseUrl: "https://provider.example.com/v1",
            apiKey: "provider-key",
            model: "vision-model",
            apiType: "openai-chat-completions",
          };
        },
      },
    );
    assert.equal(result.ok, true);
    assert.equal(result.text, "提供方文字");
    assert.equal(result.providerId, "provider-1");
    assert.equal(result.modelId, "vision-model");
    assert.deepEqual(resolvedIds, ["provider-1"]);
    assert.equal(fetchMock.calls[0]?.url, "https://provider.example.com/v1/chat/completions");
    const headers = fetchMock.calls[0]?.init.headers as Record<string, string>;
    assert.equal(headers.authorization, "Bearer provider-key");
    assert.match(String(fetchMock.calls[0]?.init.body ?? ""), /vision-model/);
  } finally {
    fetchMock.restore();
  }
});

test("远程 OCR：提供方解析不到地址/模型时给出可读提示", async () => {
  const result = await handleScreenshotOcrRemote(
    { pngBase64: "iVBORw0KGgo=" },
    {
      getSettings: async () =>
        ({ ocrMode: "remote", ocrRemoteProviderId: "missing-provider" }) as never,
      loadCredential: async () => null,
      resolveProvider: async () => null,
    },
  );
  assert.equal(result.ok, false);
  assert.equal(result.mode, "remote");
  assert.match(result.error ?? "", /模型提供方/);
});
