import { describe, expect, it } from "vitest";
import {
  findUsageBalanceAdapterMeta,
  isUsageQuerySupported,
  UNSUPPORTED_USAGE_TEMPLATE_IDS,
  USAGE_BALANCE_ADAPTERS,
} from "../src/usage-balance.js";

/**
 * 额度查询适配器元数据（isomorphic 纯数据）。
 *
 * renderer 与 services 共用这一份数据：设置页据此决定是否显示配置区块、
 * 渲染哪些凭据字段；状态栏据此决定是否请求额度。运行期适配器（带 query 实现）
 * 留在 services，两份数据的 id/credential/credentialFields 由 services 侧测试交叉断言。
 */

describe("USAGE_BALANCE_ADAPTERS", () => {
  it("id 唯一（命中顺序依赖注册顺序）", () => {
    const ids = USAGE_BALANCE_ADAPTERS.map((adapter) => adapter.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("已适配模板都声明了 templateIds，account 家族声明了 accountPrefixes", () => {
    for (const adapter of USAGE_BALANCE_ADAPTERS) {
      expect(adapter.templateIds.length).toBeGreaterThan(0);
    }
    const bigmodel = USAGE_BALANCE_ADAPTERS.find((adapter) => adapter.id === "bigmodel-zai");
    expect(bigmodel?.accountPrefixes).toEqual(["account:bigmodel-", "account:zai-"]);
  });

  it("MiniMax 复用推理 key，不声明独立凭据字段", () => {
    const minimax = USAGE_BALANCE_ADAPTERS.find((adapter) => adapter.id === "minimax");
    expect(minimax?.credential).toBe("reuse-api-key");
    expect(minimax?.credentialFields).toBeUndefined();
  });

  it("小米 MiMo 需要 cookie + userId + serviceToken 三个字段", () => {
    const mimo = USAGE_BALANCE_ADAPTERS.find((adapter) => adapter.id === "xiaomi-mimo");
    expect(mimo?.credential).toBe("dedicated");
    expect(mimo?.credentialFields).toEqual(["cookie", "userId", "serviceToken"]);
  });
});

describe("findUsageBalanceAdapterMeta", () => {
  it("按 providerId 命中模板", () => {
    expect(findUsageBalanceAdapterMeta({ providerId: "deepseek" })?.id).toBe("deepseek");
    expect(findUsageBalanceAdapterMeta({ providerId: "openrouter" })?.id).toBe("openrouter");
  });

  it("按 templateId 命中模板（providerId 是用户自定义 id 也不影响）", () => {
    expect(
      findUsageBalanceAdapterMeta({ providerId: "my-openrouter-relay", templateId: "openrouter" })
        ?.id,
    ).toBe("openrouter");
    expect(
      findUsageBalanceAdapterMeta({ providerId: "p1", templateId: "bigmodel-api" })?.id,
    ).toBe("bigmodel-zai");
    expect(findUsageBalanceAdapterMeta({ providerId: "p2", templateId: "zai-api" })?.id).toBe(
      "bigmodel-zai",
    );
  });

  it("templateId 优先于 providerId（两趟遍历，不受注册顺序影响）", () => {
    // providerId 命中靠前的 openrouter，但 templateId 指向靠后的 xiaomi-mimo：
    // 单趟遍历会误命中 openrouter，两趟遍历应返回 templateId 对应的适配器。
    expect(
      findUsageBalanceAdapterMeta({ providerId: "openrouter", templateId: "xiaomi-mimo" })?.id,
    ).toBe("xiaomi-mimo");
  });

  it("account:* 家族按前缀命中 bigmodel-zai", () => {
    expect(findUsageBalanceAdapterMeta({ providerId: "account:zai-start-plan" })?.id).toBe(
      "bigmodel-zai",
    );
    expect(
      findUsageBalanceAdapterMeta({ providerId: "account:bigmodel-individual-coding-plan" })?.id,
    ).toBe("bigmodel-zai");
  });

  it("其他 account:* 家族不命中", () => {
    expect(findUsageBalanceAdapterMeta({ providerId: "account:other-plan" })).toBeNull();
  });

  it("account:* 不会因为 templateId 误命中普通模板适配器", () => {
    expect(
      findUsageBalanceAdapterMeta({ providerId: "account:other-plan", templateId: "deepseek" }),
    ).toBeNull();
  });

  it("未命中返回 null", () => {
    expect(findUsageBalanceAdapterMeta({ providerId: "unknown-provider" })).toBeNull();
    expect(findUsageBalanceAdapterMeta({ providerId: "p", templateId: "unknown-template" })).toBeNull();
    expect(findUsageBalanceAdapterMeta({})).toBeNull();
  });

  it("后续批次要用的适配器都已登记", () => {
    const ids = USAGE_BALANCE_ADAPTERS.map((adapter) => adapter.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "moonshot-kimi",
        "minimax",
        "xiaomi-mimo",
        "opencode-go",
      ]),
    );
  });
});

describe("不支持额度查询的模板", () => {
  it("集合包含 opencode-zen / qwen / anthropic / openai / xai / local", () => {
    for (const templateId of [
      "opencode-zen-chat",
      "qwen-alibaba-model-studio-cn",
      "anthropic",
      "openai",
      "xai",
      "local-ollama",
    ]) {
      expect(UNSUPPORTED_USAGE_TEMPLATE_IDS.has(templateId)).toBe(true);
    }
  });
});

describe("isUsageQuerySupported", () => {
  it("已适配模板返回 true", () => {
    for (const templateId of [
      "deepseek",
      "openrouter",
      "bigmodel-api",
      "zai-api",
      "moonshot-kimi",
      "minimax",
      "xiaomi-mimo",
      "xiaomi-mimo-token-plan",
      "opencode-go-chat",
    ]) {
      expect(isUsageQuerySupported(templateId)).toBe(true);
    }
  });

  it("不支持清单中的模板返回 false（含同前缀的新增模板）", () => {
    expect(isUsageQuerySupported("opencode-zen-chat")).toBe(false);
    expect(isUsageQuerySupported("qwen-alibaba-model-studio-cn")).toBe(false);
    expect(isUsageQuerySupported("anthropic")).toBe(false);
    expect(isUsageQuerySupported("openai")).toBe(false);
    expect(isUsageQuerySupported("xai")).toBe(false);
    expect(isUsageQuerySupported("local-ollama")).toBe(false);
    // 前缀兜底：未枚举到的新 local-* / qwen-* / opencode-zen-* 模板同样不支持。
    expect(isUsageQuerySupported("local-something-new")).toBe(false);
    expect(isUsageQuerySupported("qwen-new-model")).toBe(false);
    expect(isUsageQuerySupported("opencode-zen-new")).toBe(false);
  });

  it("缺失或未知模板返回 false", () => {
    expect(isUsageQuerySupported(undefined)).toBe(false);
    expect(isUsageQuerySupported("")).toBe(false);
    expect(isUsageQuerySupported("openrouter-custom")).toBe(false);
  });
});
