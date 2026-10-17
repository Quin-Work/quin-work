import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parseQuinBuiltinModelConfigRules } from "@quin/provider";

describe("Zhipu four manual API templates", () => {
  it.each(["quin-builtin.json", "quin-builtin.test.json"])(
    "%s 区分普通计费与套餐端点、签名准入、获取入口和媒体能力",
    async (filename) => {
      const release = JSON.parse(
        await readFile(new URL(`../../../config/provider/${filename}`, import.meta.url), "utf8"),
      );
      const templates = release.config.providerConfigRules.templateRules;
      for (const template of templates) {
        // 本地端点模板（local-*）为免钥匙访问（access.type = "local"），
        // 结构上不存在钥匙管理入口；其余模板必须声明 https 的取钥入口。
        if (template.config.access.type !== "local") {
          expect(
            new URL(template.config.access.apiKeyManagementUrl).protocol,
            template.templateId,
          ).toBe("https:");
        }
        expect(template.config.access).not.toHaveProperty("teamApiKeyManagementUrl");
      }
      const rules = parseQuinBuiltinModelConfigRules(release.config.modelConfigRules);
      // 品牌迁移后生产配置的四个 Zhipu 手动 API 模板已收敛为 "Zhipu（国际/中国）"命名；
      // quin-builtin.test.json 是旧结构 fixture，保留迁移前的 Z.ai/BigModel 命名，各按事实锚定。
      const templateLabels: Record<string, { "zh-CN": string; "en-US": string }> =
        filename === "quin-builtin.json"
          ? {
              "zai-api": {
                "zh-CN": "Zhipu（国际）Coding Plan",
                "en-US": "Zhipu (Global) Coding Plan",
              },
              "zai-standard-api": { "zh-CN": "Zhipu（国际）API", "en-US": "Zhipu (Global) API" },
              "bigmodel-api": {
                "zh-CN": "Zhipu（中国）Coding Plan",
                "en-US": "Zhipu (China) Coding Plan",
              },
              "bigmodel-standard-api": {
                "zh-CN": "Zhipu（中国）API",
                "en-US": "Zhipu (China) API",
              },
            }
          : {
              "zai-api": { "zh-CN": "Z.ai Coding Plan", "en-US": "Z.ai Coding Plan" },
              "zai-standard-api": { "zh-CN": "Z.ai API", "en-US": "Z.ai API" },
              "bigmodel-api": {
                "zh-CN": "BigModel Coding Plan",
                "en-US": "BigModel Coding Plan",
              },
              "bigmodel-standard-api": {
                "zh-CN": "BigModel API",
                "en-US": "BigModel API",
              },
            };
      for (const family of ["zai", "bigmodel"]) {
        for (const standard of [false, true]) {
          const templateId = `${family}-${standard ? "standard-" : ""}api`;
          const template = templates.find(
            (item: { templateId: string }) => item.templateId === templateId,
          );
          expect(template, templateId).toBeDefined();
          expect(template.templateNameMap).toEqual(templateLabels[templateId]);
          const config = template.config;
          const host = family === "zai" ? "api.z.ai" : "open.bigmodel.cn";
          expect(config.api).toEqual({
            type: standard ? "openai-chat-completions" : "anthropic-messages",
            baseUrl: `https://${host}/api/${standard ? "paas/v4" : "anthropic"}`,
          });
          expect(config.access.type).toBe(standard ? "api-key" : "zhipu-coding-plan-api-key");
          expect(config.access.apiKeyManagementUrl).toBe(
            family === "zai"
              ? "https://z.ai/manage-apikey/apikey-list"
              : standard
                ? "https://bigmodel.cn/usercenter/proj-mgmt/apikeys"
                : "https://bigmodel.cn/coding-plan/personal/overview",
          );
          if (!standard) {
            expect(config.builtinModelIds).toEqual(["GLM-5.3", "GLM-5.3-Flash"]);
          }
          for (const modelId of ["GLM-5.3", "GLM-5.3-Flash"]) {
            const resolved = rules.resolve({
              templateId,
              providerId: "personal-fixture",
              modelId,
              apiType: config.api.type,
              baseUrl: config.api.baseUrl,
            });
            expect(config.builtinModelIds).toContain(modelId);
            expect(resolved.enabled).toBe(true);
            expect(resolved.properties?.inputFormat?.supportsImage).toBe(
              !standard || modelId.endsWith("Flash"),
            );
            expect(resolved.properties?.supportsNativeWebSearch).toBe(!standard);
            expect(resolved.properties?.supportsMidConversationSystem).toBe(!standard);
          }
        }
      }
    },
  );
});
