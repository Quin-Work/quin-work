import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { ModelConfig } from "@luan/provider";
import { createProviderConfigRuntime } from "../src/model-provider/providerConfigRuntime.js";
import { importDiscoveredModels } from "../src/model-provider/localModelDiscovery.js";
import { getAppConfigDir, setDataBaseDir } from "../src/paths.js";

/**
 * 本地 provider 模板（PRD-Luan-Work.md FR-3.1 / FR-3.2）。
 *
 * 两条性质直接决定「本地优先」是不是真的：
 * 1) **排在最前**：模板顺序就是列表顺序，本地组必须占据开头五个位置；
 * 2) **不需要钥匙**：本地模板用 `access.type: "local"`，结构上就没有可填的 key，
 *    "完整校验"因此天然通过——而不是靠某处「空 key 就放行」的例外。
 *
 * 这里走真实加载路径（读仓库里的 `config/provider/luan-builtin.json`），
 * 而不是在测试里手写一份模板：手写的那份不会与发布出去的那份一起漂移。
 */

interface TemplateJson {
  config: {
    access?: { apiKey?: unknown; type?: string };
    api?: { baseUrl?: string };
    group?: string;
  };
  templateId: string;
  templateNameMap: Record<string, string>;
}

async function withTemplates<T>(
  run: (
    templates: TemplateJson[],
    runtime: ReturnType<typeof createProviderConfigRuntime>,
  ) => T | Promise<T>,
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-local-providers-"));
  const previous = getAppConfigDir();
  setDataBaseDir(directory);
  const runtime = createProviderConfigRuntime({
    luanBuiltinFilePath: fileURLToPath(
      new URL("../../../config/provider/luan-builtin.json", import.meta.url),
    ),
    personalFilePath: join(directory, "personal-providers.json"),
    personalPollingIntervalMs: false,
    watch: false,
  });
  try {
    const snapshot = await runtime.configService.read();
    return await run(
      snapshot.luanBuiltinProviderTemplates.toJSON() as unknown as TemplateJson[],
      runtime,
    );
  } finally {
    runtime.dispose();
    setDataBaseDir(previous);
    await rm(directory, { force: true, recursive: true });
  }
}

test("内置模板：本地组占据列表开头五个位置（FR-3.1 的「置于 provider 列表首位」）", async () => {
  await withTemplates((templates) => {
    assert.ok(templates.length >= 5, `模板数量应包含本地组，实际 ${templates.length}`);
    assert.deepEqual(
      templates.slice(0, 5).map((template) => template.templateId),
      [
        "local-ollama",
        "local-llama-cpp",
        "local-vllm",
        "local-lm-studio",
        "local-openai-compatible",
      ],
    );
    for (const template of templates.slice(0, 5)) {
      assert.equal(template.config.group, "local");
      assert.match(
        template.templateNameMap["zh-CN"] ?? "",
        /本地/,
        `${template.templateId} 的中文名应标明"本地"`,
      );
    }
  });
});

test("本地模板：没有 apiKey 字段可填，端点都在本机（FR-3.2）", async () => {
  await withTemplates((templates) => {
    const locals = templates.filter((template) => template.templateId.startsWith("local-"));
    assert.equal(locals.length, 5);

    for (const template of locals) {
      assert.equal(template.config.access?.type, "local");
      assert.equal(
        Object.hasOwn(template.config.access ?? {}, "apiKey"),
        false,
        "本地模板不该出现 apiKey 字段（否则是「空值放行」而不是「无需钥匙」）",
      );
      // 端点必须指向本机：本地优先的反面是"选了本地却打到公网"。
      assert.match(
        template.config.api?.baseUrl ?? "",
        /^http:\/\/(127\.0\.0\.1|localhost)/,
        `${template.templateId} 应指向本机`,
      );
    }
  });
});

test("从本地模板创建 provider：端点与免钥匙访问一起带过去（一键可用）", async () => {
  await withTemplates(async (_templates, runtime) => {
    const created = await runtime.configService.createPersonalProvider({
      providerName: "Ollama",
      templateId: "local-ollama",
    });
    const snapshot = await runtime.configService.read();
    const provider = snapshot.personalProviders.get(created.providerId as never);
    assert.ok(provider, "创建后应能在个人层读到");
    // `get()` 返回的是领域对象（不是规则），解析后的形状就是它自己的 JSON。
    const json = provider.toJSON() as {
      access?: { type?: string };
      api?: { baseUrl?: string };
      group?: string;
    };
    assert.equal(json.access?.type, "local", "本地模板创建出来的 provider 不需要钥匙");
    assert.equal(json.api?.baseUrl, "http://127.0.0.1:11434/v1", "端点应来自模板");
    // 分组仍是 standard-personal：本地 provider 属于"我的 provider"，不该另开一个分区。
    assert.equal(json.group, "standard-personal");
  });
});

test("从 API Key 模板创建 provider：只给元数据，钥匙仍要用户自己填（行为不变）", async () => {
  await withTemplates(async (_templates, runtime) => {
    const created = await runtime.configService.createPersonalProvider({
      providerName: "Z.ai",
      templateId: "zai-api",
    });
    const snapshot = await runtime.configService.read();
    const provider = snapshot.personalProviders.get(created.providerId as never);
    assert.ok(provider);
    const json = provider.toJSON() as { access?: unknown; api?: unknown };
    assert.equal(json.access, undefined, "API Key 类模板不得凭空带出一个 access");
    assert.equal(json.api, undefined, "端点仍由用户填/由表单带出，模板只给元数据");
  });
});

test("FR-3.3 端到端：探测本地端点 → 一键导入进真实 provider（走 addPersonalModel）", async () => {
  await withTemplates(async (_templates, runtime) => {
    const created = await runtime.configService.createPersonalProvider({
      providerName: "Ollama",
      templateId: "local-ollama",
    });
    const apiClient = {
      async request(input: string | URL) {
        const url = typeof input === "string" ? input : input.toString();
        if (!url.endsWith("/v1/models")) return new Response("nope", { status: 404 });
        return new Response(JSON.stringify({ data: [{ id: "qwen3:8b" }, { id: "gemma3:4b" }] }), {
          status: 200,
        });
      },
    };
    const result = await importDiscoveredModels({
      addModel: (modelId) =>
        runtime.configService.addPersonalModel(
          created.providerId,
          modelId as never,
          new ModelConfig({}),
        ),
      apiClient: apiClient as never,
      baseUrl: "http://127.0.0.1:11434/v1",
    });

    assert.deepEqual(result.imported, ["qwen3:8b", "gemma3:4b"]);
    const snapshot = await runtime.configService.read();
    const provider = snapshot.personalProviders.get(created.providerId as never);
    assert.ok(provider, "导入后应能在个人层读到");
    assert.deepEqual((provider.toJSON() as { personalModelIds?: string[] }).personalModelIds, [
      "qwen3:8b",
      "gemma3:4b",
    ]);
  });
});
