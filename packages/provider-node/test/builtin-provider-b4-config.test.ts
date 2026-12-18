import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { decodeQuinBuiltinRelease } from "../src/quin-builtin-release.js";

/**
 * B4（2.7.0）内置模型与供应商配置验收：Google Gemini 双协议、Gemini 4 参数、
 * MiniMax M4、腾讯 TokenHub、GLM-5.4。只读仓库内的 quin-builtin.json，不启动任何运行时。
 */
const raw = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../config/provider/quin-builtin.json", import.meta.url)),
    "utf8",
  ),
);
const templates: Array<{
  templateId: string;
  config: {
    access: { type: string };
    api: { type: string; baseUrl: string };
    builtinModelIds: string[];
  };
}> = raw.config.providerConfigRules.templateRules;
const rules = raw.config.modelConfigRules;

function template(templateId: string) {
  const found = templates.find((item) => item.templateId === templateId);
  if (!found) throw new Error(`missing template ${templateId}`);
  return found;
}

describe("B4 内置配置", () => {
  it("整份 Release 仍能通过 schema 解码", () => {
    expect(decodeQuinBuiltinRelease(raw).revision).toBeGreaterThan(0);
  });

  it("Google 模板使用 google-interactions 协议并内置 Gemini 4 全系", () => {
    const google = template("google");
    expect(google.config.api.type).toBe("google-interactions");
    expect(google.config.access.type).toBe("api-key");
    expect(google.config.builtinModelIds).toEqual([
      "gemini-4-carbon",
      "gemini-4-neon",
      "gemini-4-hydrogen",
      "gemini-4-argon",
    ]);
  });

  it("Gemini 4 模型规则给出 1M 上下文、64K 输出与不低于 low 的思考档", () => {
    const base = rules.modelRules.find(
      (rule: { modelMatch: string }) =>
        rule.modelMatch === ".*gemini-4-(?:carbon|neon|hydrogen|argon).*",
    );
    expect(base?.config.properties?.contextWindow).toBe(1048576);
    expect(base?.config.optionSpecs?.maxOutputTokens?.max).toBe(65536);
    expect(base?.config.optionSpecs?.reasoningLevel?.values).toEqual([
      "low",
      "medium",
      "high",
    ]);
    // neon / hydrogen 多一档 xhigh，且必须排在通用规则之后才能覆盖。
    const extendedIndex = rules.modelRules.findIndex(
      (rule: { modelMatch: string }) => rule.modelMatch === ".*gemini-4-(?:neon|hydrogen).*",
    );
    expect(
      rules.modelRules[extendedIndex]?.config.optionSpecs?.reasoningLevel?.values,
    ).toEqual(["low", "medium", "high", "xhigh"]);
    expect(extendedIndex).toBeGreaterThan(
      rules.modelRules.findIndex(
        (rule: { modelMatch: string }) =>
          rule.modelMatch === ".*gemini-4-(?:carbon|neon|hydrogen|argon).*",
      ),
    );
  });

  it("Google 两个协议都有通用参数映射与 Gemini 4 思考档映射", () => {
    for (const apiType of ["google-interactions", "google-generative-ai"]) {
      expect(
        rules.modelApiRules.some(
          (rule: { modelMatch: string; apiTypeMatch?: string }) =>
            rule.modelMatch === ".*" && rule.apiTypeMatch === apiType,
        ),
      ).toBe(true);
    }
    expect(
      rules.modelApiRules.filter(
        (rule: { modelMatch: string; apiTypeMatch?: string }) =>
          rule.modelMatch.startsWith(".*gemini-4-") && rule.apiTypeMatch?.startsWith("google-"),
      ),
    ).toHaveLength(2);
  });

  it("腾讯 TokenHub 两个站点模板都内置 GLM-5.4 与 MiniMax 系模型", () => {
    for (const templateId of ["tencent-tokenhub-cn", "tencent-tokenhub-intl"]) {
      const hub = template(templateId);
      expect(hub.config.api.type).toBe("openai-chat-completions");
      expect(hub.config.builtinModelIds).toContain("glm-5.4");
      expect(hub.config.builtinModelIds).toContain("minimax-m3.1-flash");
    }
    expect(template("tencent-tokenhub-cn").config.builtinModelIds).toContain("minimax-m4");
  });

  it("MiniMax M4 在聚合模板里使用 1M 上下文与可切换思考档", () => {
    const minimax = template("minimax");
    expect(minimax.config.builtinModelIds.slice(0, 2)).toEqual([
      "MiniMax-M4",
      "MiniMax-M3.1-Flash",
    ]);
    const rule = rules.templateModelRules.find(
      (item: { templateId: string; modelId: string }) =>
        item.templateId === "minimax" && item.modelId === "MiniMax-M4",
    );
    expect(rule?.config.properties?.contextWindow).toBe(1000000);
    expect(rule?.config.optionSpecs?.reasoningLevel?.values).toContain("low");
  });

  it("GLM-5.4 在官方套餐 Provider 上启用，并有 500K 上下文规则", () => {
    const enabled = rules.builtinProviderModelRules.filter(
      (rule: { modelId: string }) => rule.modelId === "GLM-5.4",
    );
    expect(enabled.map((rule: { providerId: string }) => rule.providerId).sort()).toEqual([
      "account:bigmodel-individual-coding-plan",
      "account:bigmodel-start-plan",
      "account:bigmodel-team-coding-plan",
      "account:zai-individual-coding-plan",
      "account:zai-start-plan",
      "account:zai-team-coding-plan",
    ]);
    expect(
      rules.modelRules.find(
        (rule: { modelMatch: string }) => rule.modelMatch === ".*glm-5\\.4.*",
      )?.config.properties?.contextWindow,
    ).toBe(500000);
  });
});
