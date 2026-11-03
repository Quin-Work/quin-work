import { describe, expect, it } from "vitest";
import {
  ProviderConfig,
  ProviderConfigMap,
  createRegistryProviderConfig,
  parseProviderConfig,
  parseProviderConfigMap,
  serializeRegistryProviderConfig,
} from "../src/index.js";
import {
  completeProviderConfigDataSchema,
  providerConfigDataSchema,
} from "../src/config/provider-data-schema.js";

/**
 * 额度查询配置项（对话底部用量状态栏，Task 12a）。
 *
 * 配置是 `.strict()` 的，新增字段必须让 schema 与领域类同时认领，
 * 否则表现为**保存被 zod 拒收**、或保存后重开设置页字段悄悄消失。
 * 这里断言的是「合同接受且原样往返」，而不是"某个字段被赋值"。
 */
const usageQuery = {
  adapterId: "deepseek",
  enabled: true,
  credentialMode: "reuse-api-key",
} as const;

describe("provider config usageQuery", () => {
  it("接受合法配置", () => {
    const parsed = providerConfigDataSchema.parse({ usageQuery });
    expect(parsed.usageQuery?.adapterId).toBe("deepseek");
  });

  it("未知字段仍被拒", () => {
    expect(() => providerConfigDataSchema.parse({ unknownField: 1 })).toThrow();
  });

  it("usageQuery 为可选字段", () => {
    expect(providerConfigDataSchema.shape.usageQuery?.isOptional()).toBe(true);
  });

  it("ProviderConfig.toJSON() 原样保留 usageQuery", () => {
    const config = new ProviderConfig({ usageQuery });
    expect(config.usageQuery).toEqual(usageQuery);
    expect(config.toJSON().usageQuery).toEqual(usageQuery);
    // 未设置时不写字段：老配置不能被物化出一个"空查询配置"。
    expect("usageQuery" in new ProviderConfig().toJSON()).toBe(false);
  });

  it("overlay 缺省时保留基础层 usageQuery，显式提供时覆盖", () => {
    const base = new ProviderConfig({ usageQuery });
    const inherited = base.overlay(new ProviderConfig({ visibility: "hidden" }));
    expect(inherited.usageQuery).toEqual(usageQuery);

    const replaced = base.overlay(
      new ProviderConfig({
        usageQuery: { adapterId: "openrouter", enabled: false, credentialMode: "dedicated" },
      }),
    );
    expect(replaced.usageQuery).toEqual({
      adapterId: "openrouter",
      enabled: false,
      credentialMode: "dedicated",
    });
  });

  it("非法 credentialMode 被 schema 拒收", () => {
    expect(() =>
      providerConfigDataSchema.parse({ usageQuery: { ...usageQuery, credentialMode: "cookie" } }),
    ).toThrow();
  });

  it("内层 usageQuery 是 .strict()：多余字段在稀疏与完整 schema 上都被拒", () => {
    const withExtra = { ...usageQuery, extra: 1 };
    expect(() => providerConfigDataSchema.parse({ usageQuery: withExtra })).toThrow();

    const complete = {
      group: "standard-personal" as const,
      access: { type: "api-key" as const, apiKey: "test-key" },
      api: { type: "anthropic-messages" as const, baseUrl: "https://api.example.com" },
    };
    // 先证明完整配置本身合法，再断言抛错来自内层的多余字段而非外层缺字段。
    expect(() => completeProviderConfigDataSchema.parse({ ...complete, usageQuery })).not.toThrow();
    expect(() =>
      completeProviderConfigDataSchema.parse({ ...complete, usageQuery: withExtra }),
    ).toThrow();
  });

  it("withoutGroup / withModelMembershipFrom(undefined) 保留 usageQuery", () => {
    const base = new ProviderConfig({ group: "standard-personal", usageQuery });
    expect(base.withoutGroup().usageQuery).toEqual(usageQuery);
    expect(base.withModelMembershipFrom(undefined).usageQuery).toEqual(usageQuery);
  });

  it("磁盘往返：parseProviderConfigMap(map.toJSON()) 原样保留 usageQuery", () => {
    const map = new ProviderConfigMap([["p-1", new ProviderConfig({ usageQuery })]]);
    const reloaded = parseProviderConfigMap(map.toJSON());
    expect(reloaded.toJSON()[0]?.config.usageQuery).toEqual(usageQuery);
  });

  it("Registry 投影保留 usageQuery，缺省时不产生该键", () => {
    const configured = parseProviderConfig({
      group: "standard-personal",
      access: { type: "api-key", apiKey: "test-key" },
      api: { type: "anthropic-messages", baseUrl: "https://api.example.com" },
      usageQuery,
    });
    const result = createRegistryProviderConfig(configured);
    if (!result.ok) throw new Error("配置应完整");
    expect(serializeRegistryProviderConfig(result.config).usageQuery).toEqual(usageQuery);

    const plain = parseProviderConfig({
      group: "standard-personal",
      access: { type: "api-key", apiKey: "test-key" },
      api: { type: "anthropic-messages", baseUrl: "https://api.example.com" },
    });
    const plainResult = createRegistryProviderConfig(plain);
    if (!plainResult.ok) throw new Error("配置应完整");
    expect("usageQuery" in serializeRegistryProviderConfig(plainResult.config)).toBe(false);
  });
});
