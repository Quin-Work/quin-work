import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createNodeFileSystemAdapter } from "@quin/adapters/fs";
import {
  createInMemorySessionEventStore,
  createNodeToolArtifactStore,
  createSqliteSessionStore,
} from "@quin/adapters/storage";
import {
  createModelId,
  createModelProviderId,
  createProjectId,
  createRootTraceContext,
  createSessionId,
  DefaultRuntimeConfig,
  type Model,
  type ModelCatalogConfig,
  type ModelRef,
  type PdfDocumentPort,
  type RuntimeModelConfig,
} from "@quin/contracts";
import { AgentRuntime } from "@quin/core";
import {
  createRegistryModelConfig,
  createRegistryProviderConfig,
  ModelConfig,
  ModelOptionSpecsConfig,
  ModelPropertiesConfig,
  parseProviderConfig,
  ProviderRegistry,
} from "@quin/provider";
import { createRuntimeAiSdkModelExecutionConfig } from "../src/model-config.js";
import { createModelAdapter } from "../src/model-factory.js";

import { createSessionFacade } from "../src/app/session-facade.js";

const PROVIDER_ID = createModelProviderId("pdf-switch-capture");
const PDF_CAPABLE_MODEL: ModelRef = {
  providerId: PROVIDER_ID,
  modelId: createModelId("pdf-capable"),
};
const PDF_INCAPABLE_MODEL: ModelRef = {
  providerId: PROVIDER_ID,
  modelId: createModelId("pdf-incapable"),
};
const PDF_BYTES = Buffer.from("%PDF-1.4\nQuin Work PDF model switch fixture\n%%EOF\n", "ascii");
const PDF_OMITTED_TEXT =
  "Media omitted from provider request because the selected model does not support PDF input.";

describe("Read PDF model capability switching E2E", () => {
  it("omits and restores raw PDF data in final provider requests", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-read-pdf-model-switch-e2e-"));
    const pdfPath = join(root, "switchable.pdf");
    const sessionId = createSessionId("read-pdf-model-switch-e2e");
    const sessionStore = createSqliteSessionStore({ dbPath: join(root, "session.sqlite") });
    const capture = await startChatCaptureServer(pdfPath);
    const runtime = new AgentRuntime(
      sessionId,
      {
        mode: "yolo",
        modelInputMediaCapabilities: { supportsImages: true, supportsPdf: true },
        modelProviderOptions: { apiFormat: "openai-chat-completions" },
        modelSelection: {
          providerId: PDF_CAPABLE_MODEL.providerId,
          modelId: PDF_CAPABLE_MODEL.modelId,
          options: { reasoningLevel: "disabled", maxOutputTokens: 4096 },
        },
        modelStreaming: "off",
        workingDirectory: root,
      },
      {
        artifactStore: createNodeToolArtifactStore({
          imageCacheRootDir: join(root, "image-cache"),
          rootDir: join(root, "artifacts"),
          videoCacheRootDir: join(root, "video-cache"),
        }),
        eventStore: createInMemorySessionEventStore(),
        fileSystemPort: createNodeFileSystemAdapter(),
        modelFactory: (factoryInput) =>
          createSwitchModel(factoryInput.selection, capture.baseURL),
        pdfDocumentPort,
        sessionStore,
      },
    );
    const modelSwitcher = createModelSwitcher({
      baseURL: capture.baseURL,
      root,
      runtime,
      sessionId,
      sessionStore,
    });

    try {
      await writeFile(pdfPath, PDF_BYTES);
      await runtime.executeTurn(`Read ${pdfPath}`);

      expect(capture.bodies).toHaveLength(2);
      expectPdfVisibility(capture.bodies[1]!, PDF_CAPABLE_MODEL, true);

      await modelSwitcher.setModel(formatModel(PDF_INCAPABLE_MODEL));
      await runtime.executeTurn("Continue without PDF support.");

      expect(capture.bodies).toHaveLength(3);
      expectPdfVisibility(capture.bodies[2]!, PDF_INCAPABLE_MODEL, false);

      await modelSwitcher.setModel(formatModel(PDF_CAPABLE_MODEL));
      await runtime.executeTurn("Continue after restoring PDF support.");

      expect(capture.bodies).toHaveLength(4);
      expectPdfVisibility(capture.bodies[3]!, PDF_CAPABLE_MODEL, true);
    } finally {
      runtime.beginShutdown();
      sessionStore.close();
      await closeServer(capture.server);
      await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  }, 30_000);
});

const pdfDocumentPort: PdfDocumentPort = {
  async getPageCount() {
    return 1;
  },
  async renderPages() {
    throw new Error("PDF page rendering is not used by the raw PDF model-switch fixture");
  },
};

function createModelSwitcher(input: {
  baseURL: string;
  root: string;
  runtime: AgentRuntime;
  sessionId: ReturnType<typeof createSessionId>;
  sessionStore: ReturnType<typeof createSqliteSessionStore>;
}) {
  const modelConfig: RuntimeModelConfig = {
    main: createModelTarget(PDF_CAPABLE_MODEL, input.baseURL),
    available: [createModelTarget(PDF_INCAPABLE_MODEL, input.baseURL)],
  };
  const modelCatalog: ModelCatalogConfig = {
    overrides: {
      [formatModel(PDF_CAPABLE_MODEL)]: { supportsImages: true, supportsPdf: true },
      [formatModel(PDF_INCAPABLE_MODEL)]: { supportsImages: true, supportsPdf: false },
    },
  };
  // 选择解析已改为走 Provider Registry：facade 需要能解析两个模型的 Registry 视图。
  const providerRegistry = createSwitchRegistry(input.baseURL);
  return createSessionFacade({
    configResult: {
      config: { ...DefaultRuntimeConfig, model: modelConfig, modelCatalog },
      configPort: {} as never,
      sources: {} as never,
    },
    configuredMcpServers: {},
    executionPort: {} as never,
    logger: { info() {} } as never,
    loggerFactory: {} as never,
    providerRegistry,
    modelOverlay: {
      getModelCatalog: () => modelCatalog,
      getModelConfig: () => modelConfig,
      isOverlayTarget: () => true,
    } as never,
    ownsExecutionPort: false,
    ownsMcpPort: false,
    ownsSessionStore: false,
    prepareResume: async () => {},
    prepareUserExecutionBoundary: async () => {},
    projectID: createProjectId("read-pdf-model-switch-e2e"),
    resolveUiLocale: () => "en-US",
    runtime: input.runtime,
    sessionId: input.sessionId,
    sessionStore: input.sessionStore,
    traceContext: createRootTraceContext({ sessionId: input.sessionId }),
    untrustedProjectMcpServers: new Set(),
    workingDirectory: input.root,
  });
}

function createModelTarget(model: ModelRef, baseURL: string) {
  return {
    apiKey: "pdf-model-switch-e2e-key",
    baseURL: `${baseURL}/v1`,
    kind: "openai-compatible" as const,
    model: String(model.modelId),
    provider: String(model.providerId),
    providerOptions: { apiFormat: "openai-chat-completions" },
  };
}

function formatModel(model: ModelRef): string {
  return `${model.providerId}/${model.modelId}`;
}

function createSwitchModelConfig(supportsPdf: boolean): ModelConfig {
  return new ModelConfig({
    enabled: true,
    properties: new ModelPropertiesConfig({
      contextWindow: 200_000,
      requiresMfjsToolSchema: false,
      inputFormat: {
        supportsText: true,
        supportsImage: true,
        supportsVideo: false,
        supportsAudio: false,
        supportsPdf,
      },
      outputFormat: { supportsText: true },
      supportsToolCall: true,
      supportsJsonSchemaOutput: false,
      supportsNativeWebSearch: false,
      supportsMidConversationSystem: false,
    }),
    optionSpecs: new ModelOptionSpecsConfig({
      reasoningLevel: { values: ["disabled"], map: "{}" },
      maxOutputTokens: { max: 4096, map: "{}" },
    }),
  });
}

function createSwitchRegistry(baseURL: string): ProviderRegistry {
  const provider = createRegistryProviderConfig(
    parseProviderConfig({
      group: "standard-personal",
      access: { type: "api-key", apiKey: "pdf-model-switch-e2e-key" },
      api: { type: "openai-chat-completions", baseUrl: `${baseURL}/v1` },
    }),
  );
  if (!provider.ok) throw new Error("invalid read-pdf model-switch provider fixture");
  return new ProviderRegistry([
    {
      providerId: PROVIDER_ID,
      config: provider.config,
      models: [
        { modelId: PDF_CAPABLE_MODEL.modelId, config: createSwitchModelConfig(true) },
        { modelId: PDF_INCAPABLE_MODEL.modelId, config: createSwitchModelConfig(false) },
      ],
    },
  ]);
}

function createSwitchModel(
  selection: { providerId: ModelRef["providerId"]; modelId: ModelRef["modelId"] },
  baseURL: string,
): Model {
  const providerId = String(selection.providerId);
  const modelId = String(selection.modelId);
  // 能力按模型区分：只有 PDF-capable 那个模型声明 supportsPdf，切换后凭据才应回退成文本。
  const supportsPdf = modelId === String(PDF_CAPABLE_MODEL.modelId);
  const provider = createRegistryProviderConfig(
    parseProviderConfig({
      group: "standard-personal",
      access: { type: "api-key", apiKey: "pdf-model-switch-e2e-key" },
      api: { type: "openai-chat-completions", baseUrl: `${baseURL}/v1` },
    }),
  );
  const model = createRegistryModelConfig(createSwitchModelConfig(supportsPdf));
  if (!provider.ok || !model.ok) throw new Error("invalid read-pdf model-switch fixture");
  const adapter = createModelAdapter({
    executionConfig: createRuntimeAiSdkModelExecutionConfig({}, {}),
    env: {},
  });
  return adapter.createModel({
    providerId,
    modelId,
    providerConfig: provider.config,
    modelConfig: model.config,
    options: { reasoningLevel: "disabled", maxOutputTokens: 4096 },
  });
}

async function startChatCaptureServer(pdfPath: string): Promise<{
  baseURL: string;
  bodies: Record<string, unknown>[];
  server: Server;
}> {
  const bodies: Record<string, unknown>[] = [];
  const server = createServer(async (request, response) => {
    let rawBody = "";
    for await (const chunk of request) rawBody += chunk.toString();
    const body = JSON.parse(rawBody) as Record<string, unknown>;
    bodies.push(body);
    const firstRequest = bodies.length === 1;
    const requestedModel = typeof body.model === "string" ? body.model : "pdf-model-switch";
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        choices: [
          {
            finish_reason: firstRequest ? "tool_calls" : "stop",
            index: 0,
            message: firstRequest
              ? {
                  content: null,
                  role: "assistant",
                  tool_calls: [
                    {
                      function: {
                        arguments: JSON.stringify({ file_path: pdfPath }),
                        name: "Read",
                      },
                      id: "read-pdf-model-switch",
                      type: "function",
                    },
                  ],
                }
              : { content: "done", role: "assistant" },
          },
        ],
        created: 0,
        id: `chatcmpl-read-pdf-switch-${bodies.length}`,
        model: requestedModel,
        object: "chat.completion",
        usage: { completion_tokens: 1, prompt_tokens: 1, total_tokens: 2 },
      }),
    );
  });
  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", onError);
      resolve();
    });
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("capture server has no port");
  return { baseURL: `http://127.0.0.1:${address.port}`, bodies, server };
}

function expectPdfVisibility(
  body: Record<string, unknown>,
  model: ModelRef,
  visible: boolean,
): void {
  expect(body.model).toBe(String(model.modelId));
  const serialized = JSON.stringify(body);
  const pdfBase64 = PDF_BYTES.toString("base64");
  if (visible) {
    expect(serialized).toContain(pdfBase64);
    expect(serialized).toContain("application/pdf");
    expect(serialized).not.toContain(PDF_OMITTED_TEXT);
    return;
  }
  expect(serialized).not.toContain(pdfBase64);
  expect(serialized).toContain(PDF_OMITTED_TEXT);
}

async function closeServer(server: Server): Promise<void> {
  if (!server.listening) return;
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
}
