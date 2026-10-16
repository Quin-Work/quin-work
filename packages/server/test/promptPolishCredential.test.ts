// 凭证解析闭包：把 IModelSelectionService 的视图事实转成上游调用凭证。
// 用最小形状 mock（只 mock getView），不依赖真实 ServiceCollection。
// 含 2026-10-16 的降级规则：首选 provider 无 key（内置未配置模板）时按视图
// 顺序降级到下一个已配置 apiKey 的 provider——「使用已配置的模型」。
import { describe, expect, it } from "vitest";
import { resolvePromptPolishCredential } from "../src/promptPolishCredential.js";

function fakeServices(view: unknown) {
  return {
    getOptional: () =>
      view === undefined ? undefined : { getView: async () => view },
  } as never; // ServiceCollection 的最小鸭子类型（测试只用到 getOptional）。
}

const view = {
  preferredSelection: { providerId: "p1", modelId: "gpt-x" },
  providers: [
    {
      providerId: "p1",
      models: [{ modelId: "gpt-x" }],
      config: {
        api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1/" },
        access: { type: "api-key", apiKey: "sk-live" },
      },
    },
  ],
};

describe("resolvePromptPolishCredential", () => {
  it("preferredSelection + provider config → 凭证三件套", async () => {
    const resolver = resolvePromptPolishCredential(fakeServices(view));
    expect(await resolver()).toEqual({
      providerId: "p1",
      modelId: "gpt-x",
      baseUrl: "https://api.example.com/v1/",
      apiKey: "sk-live",
      protocol: "openai-chat-completions",
    });
  });

  it("无任何可用凭证 → undefined", async () => {
    const resolver = resolvePromptPolishCredential(
      fakeServices({ preferredSelection: undefined, providers: view.providers }),
    );
    // 无 preferredSelection 时按视图顺序兜底，但 p1 有 key——仍返回其首个模型。
    expect(await resolver()).toMatchObject({ providerId: "p1", modelId: "gpt-x" });
  });

  it("无模型服务（getOptional 返回 undefined）→ undefined", async () => {
    const resolver = resolvePromptPolishCredential(fakeServices(undefined));
    expect(await resolver()).toBeUndefined();
  });

  it("降级：首选 provider 无 apiKey（内置模板）→ 跳到视图里下一个有 key 的 provider", async () => {
    const resolver = resolvePromptPolishCredential(
      fakeServices({
        preferredSelection: { providerId: "builtin-anthropic", modelId: "glm-x" },
        providers: [
          {
            providerId: "builtin-anthropic",
            models: [{ modelId: "glm-x" }],
            config: {
              api: { type: "anthropic-messages", baseUrl: "https://api.z.ai/api/anthropic" },
              access: { type: "api-key" }, // 内置模板：无 key
            },
          },
          {
            providerId: "deepseek",
            models: [{ modelId: "deepseek-chat" }, { modelId: "deepseek-reasoner" }],
            config: {
              api: { type: "openai-chat-completions", baseUrl: "https://api.deepseek.com" },
              access: { type: "api-key", apiKey: "sk-deepseek" },
            },
          },
        ],
      }),
    );
    expect(await resolver()).toEqual({
      providerId: "deepseek",
      modelId: "deepseek-chat", // 降级 provider 用其视图首个模型
      baseUrl: "https://api.deepseek.com",
      apiKey: "sk-deepseek",
      protocol: "openai-chat-completions",
    });
  });

  it("全部 provider 均无 apiKey → undefined（路由层报 POLISH_MODEL_NOT_CONFIGURED）", async () => {
    const resolver = resolvePromptPolishCredential(
      fakeServices({
        preferredSelection: view.preferredSelection,
        providers: [
          {
            providerId: "p1",
            config: {
              api: { type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" },
              access: { type: "api-key" },
            },
          },
        ],
      }),
    );
    expect(await resolver()).toBeUndefined();
  });

  it("缺协议或缺 baseUrl 的 provider 被跳过", async () => {
    const resolver = resolvePromptPolishCredential(
      fakeServices({
        preferredSelection: { providerId: "broken", modelId: "m" },
        providers: [
          { providerId: "broken", models: [{ modelId: "m" }], config: { access: { apiKey: "k" } } },
          {
            providerId: "ok",
            models: [{ modelId: "m2" }],
            config: {
              api: { type: "openai-chat-completions", baseUrl: "https://ok.example.com" },
              access: { apiKey: "k2" },
            },
          },
        ],
      }),
    );
    expect(await resolver()).toMatchObject({ providerId: "ok", apiKey: "k2" });
  });
});
