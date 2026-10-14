import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createProviderConfigRuntime } from "../src/model-provider/providerConfigRuntime.js";
import { getAppConfigDir, setDataBaseDir } from "../src/paths.js";

/**
 * 本地模型的能力标注（PRD-Quin-Work.md FR-3.4）。
 *
 * 为什么这件事不能省：内置规则的第一条是 catch-all `.*` → **contextWindow 200000**。
 * 本机在跑的模型大多是 32k / 128k，按 200k 预算就会把上下文塞爆，用户看到的是
 * 莫名其妙的截断与"模型忘了前面的话"。所以本地端点上的模型必须有自己的标注。
 *
 * 规则用 `providerSiteRules` 按 **baseUrl（loopback）** 限定，而不是按模型名全局匹配——
 * 否则同名云模型会被本地规则改掉（下面有一条专门的"不越界"断言）。
 */

async function withModelRules<T>(
  run: (rules: {
    resolve(input: { apiType?: string; baseUrl?: string; modelId: string; providerId?: string }): {
      optionSpecs?: { maxOutputTokens?: { max?: number } } | null;
      properties?: {
        contextWindow?: number;
        inputFormat?: { supportsImage?: boolean } | null;
      } | null;
    };
  }) => T,
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-local-model-rules-"));
  const previous = getAppConfigDir();
  setDataBaseDir(directory);
  const runtime = createProviderConfigRuntime({
    quinBuiltinFilePath: fileURLToPath(
      new URL("../../../config/provider/quin-builtin.json", import.meta.url),
    ),
    personalFilePath: join(directory, "personal-providers.json"),
    personalPollingIntervalMs: false,
    watch: false,
  });
  try {
    const snapshot = await runtime.configService.read();
    const rules = (snapshot as unknown as { quinBuiltinModelRules: never }).quinBuiltinModelRules;
    return await run(rules as never);
  } finally {
    runtime.dispose();
    setDataBaseDir(previous);
    await rm(directory, { force: true, recursive: true });
  }
}

const LOCAL_BASE = "http://127.0.0.1:11434/v1";

test("本机模型：拿到 32k 上下文与 8k 输出的兜底，而不是云端那条 200k", async () => {
  await withModelRules((rules) => {
    const config = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: LOCAL_BASE,
      modelId: "some-unknown-local-model:latest",
    });
    assert.equal(config.properties?.contextWindow, 32768);
    assert.equal(config.optionSpecs?.maxOutputTokens?.max, 8192);
  });
});

test("按家族细分：llama 128k、phi4 16k、qwen3 32k", async () => {
  await withModelRules((rules) => {
    const llama = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: LOCAL_BASE,
      modelId: "llama3.1:8b-instruct-q4_K_M",
    });
    assert.equal(llama.properties?.contextWindow, 131072);

    const phi = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: LOCAL_BASE,
      modelId: "phi4:14b",
    });
    assert.equal(phi.properties?.contextWindow, 16384);

    const qwen = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: LOCAL_BASE,
      modelId: "qwen3:8b",
    });
    assert.equal(qwen.properties?.contextWindow, 32768);
  });
});

test("视觉：只有带视觉的家族才标 supportsImage", async () => {
  await withModelRules((rules) => {
    const vision = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: LOCAL_BASE,
      modelId: "llama3.2-vision:11b",
    });
    assert.equal(vision.properties?.inputFormat?.supportsImage, true);

    const testo = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: LOCAL_BASE,
      modelId: "qwen3:8b",
    });
    assert.notEqual(
      testo.properties?.inputFormat?.supportsImage,
      true,
      "纯文本模型不该被标成能看图",
    );
  });
});

test("不越界：同样的模型名走云端端点时，本地规则一律不生效", async () => {
  await withModelRules((rules) => {
    const cloud = rules.resolve({
      apiType: "openai-chat-completions",
      baseUrl: "https://api.example.com/v1",
      modelId: "qwen3:8b",
    });
    assert.notEqual(cloud.properties?.contextWindow, 32768, "本地规则不得改到云端同名模型");
    assert.notEqual(cloud.optionSpecs?.maxOutputTokens?.max, 8192);
  });
});

test("端口不限：8000 / 1234 这些本地端口同样命中（vLLM、LM Studio）", async () => {
  await withModelRules((rules) => {
    for (const base of ["http://127.0.0.1:8000/v1", "http://localhost:1234/v1"]) {
      const config = rules.resolve({
        apiType: "openai-chat-completions",
        baseUrl: base,
        modelId: "gemma3:12b",
      });
      assert.equal(config.properties?.contextWindow, 131072, base);
      assert.equal(config.properties?.inputFormat?.supportsImage, true, base);
    }
  });
});
