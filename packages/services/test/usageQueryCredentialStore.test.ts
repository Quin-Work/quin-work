import { describe, expect, it, vi } from "vitest";
import { USAGE_BALANCE_ADAPTERS } from "@quin/shared";
import type { AppUsageSnapshot, UsageCredentialField } from "@quin/shared";
import { deepseekAdapter } from "../src/usage-stats/providers/adapters/deepseek.js";
import { openrouterAdapter } from "../src/usage-stats/providers/adapters/openrouter.js";
import { bigmodelZaiAdapter } from "../src/usage-stats/providers/adapters/bigmodelZai.js";
import { createUsageStatsService } from "../src/usage-stats/usageStatsService.js";
import {
  createUsageQueryCredentialStore,
  resolveUsageQueryCredentialTarget,
  usageQueryCredentialKey,
} from "../src/usage-stats/usageQueryCredentialStore.js";

/**
 * 额度查询凭据存储。
 *
 * 键名固定为 `usage-query:<providerId>:<field>`，值全部经 ICredentialService
 * （AES-256-GCM）落 credentials.json。这里用内存 fake 钉四件事：
 *   ① 键名；② 空串 = 删除而不是存空串；③ clear 删除字段全集且只作用于本 provider；
 *   ④ 自定义 provider 依赖 templateId 命中适配器。
 */

function createCredentialService(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    load: vi.fn(async (key: string) => values.get(key) ?? null),
    save: vi.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    delete: vi.fn(async (key: string) => {
      values.delete(key);
    }),
  };
}

function target(providerId: string, templateId?: string) {
  return resolveUsageQueryCredentialTarget({ providerId, templateId });
}

describe("usageQueryCredentialKey", () => {
  it("键名为 usage-query:<providerId>:<field>", () => {
    expect(usageQueryCredentialKey("openrouter", "apiKey")).toBe("usage-query:openrouter:apiKey");
    expect(usageQueryCredentialKey("xiaomi-mimo", "cookie")).toBe(
      "usage-query:xiaomi-mimo:cookie",
    );
  });

  it("拒绝空 providerId", () => {
    expect(() => usageQueryCredentialKey("  ", "apiKey")).toThrow("providerId");
  });
});

describe("createUsageQueryCredentialStore", () => {
  it("save 以规范键名写入，load 原样读回", async () => {
    const credentials = createCredentialService();
    const store = createUsageQueryCredentialStore(credentials);

    await store.save(target("openrouter"), "apiKey", "sk-or-v1-test");
    await expect(store.load("openrouter", "apiKey")).resolves.toBe("sk-or-v1-test");

    expect(credentials.save).toHaveBeenCalledWith("usage-query:openrouter:apiKey", "sk-or-v1-test");
  });

  it("save 空串/纯空白：删除该键，不存空串", async () => {
    const credentials = createCredentialService();
    const store = createUsageQueryCredentialStore(credentials);

    await store.save(target("openrouter"), "apiKey", "sk-or-v1-test");
    await store.save(target("openrouter"), "apiKey", "   ");

    expect(credentials.delete).toHaveBeenCalledWith("usage-query:openrouter:apiKey");
    await expect(store.load("openrouter", "apiKey")).resolves.toBeNull();
  });

  it("save 拒绝适配器未声明的字段，不写孤儿键", async () => {
    const credentials = createCredentialService();
    const store = createUsageQueryCredentialStore(credentials);

    await expect(store.save(target("openrouter"), "cookie", "c")).rejects.toThrow("不属于");
    expect(credentials.save).not.toHaveBeenCalled();

    // 未登记 / 复用推理 key 的 provider 同样不能保存专用凭据。
    await expect(store.save(target("deepseek"), "apiKey", "sk")).rejects.toThrow("不支持额度查询");
    expect(credentials.save).not.toHaveBeenCalled();
  });

  it("load 未存过的键返回 null", async () => {
    const store = createUsageQueryCredentialStore(createCredentialService());
    await expect(store.load("openrouter", "apiKey")).resolves.toBeNull();
  });

  it("has 对单字段适配器：存了才算已配置", async () => {
    const store = createUsageQueryCredentialStore(createCredentialService());

    await expect(store.has(target("openrouter"))).resolves.toBe(false);
    await store.save(target("openrouter"), "apiKey", "sk-or-v1-test");
    await expect(store.has(target("openrouter"))).resolves.toBe(true);
  });

  it("has 对多字段适配器：全部字段齐备才返回 true", async () => {
    const store = createUsageQueryCredentialStore(createCredentialService());
    const scope = target("xiaomi-mimo");

    await store.save(scope, "cookie", "cookie-a");
    await expect(store.has(scope)).resolves.toBe(false);
    await store.save(scope, "userId", "user-1");
    await expect(store.has(scope)).resolves.toBe(false);
    await store.save(scope, "serviceToken", "token-1");
    await expect(store.has(scope)).resolves.toBe(true);
  });

  it("clear 删除字段全集（含历史残留键），且不误删其他 provider", async () => {
    const credentials = createCredentialService();
    const store = createUsageQueryCredentialStore(credentials);

    // 模拟旧版本遗留的非声明字段（apiKey 已不在 xiaomi-mimo 的 credentialFields 里）。
    const seededFields: UsageCredentialField[] = ["cookie", "userId", "serviceToken", "apiKey"];
    for (const field of seededFields) {
      credentials.values.set(usageQueryCredentialKey("xiaomi-mimo", field), `v-${field}`);
    }
    await store.save(target("openrouter"), "apiKey", "sk-or-v1-test");

    await store.clear(target("xiaomi-mimo"));

    const allFields: UsageCredentialField[] = [
      "apiKey",
      "accessKeyId",
      "secretAccessKey",
      "cookie",
      "userId",
      "serviceToken",
    ];
    for (const field of allFields) {
      await expect(store.load("xiaomi-mimo", field)).resolves.toBeNull();
    }
    // 其他 provider 的凭据不受影响。
    await expect(store.load("openrouter", "apiKey")).resolves.toBe("sk-or-v1-test");
  });

  it("clear 对复用推理 key 的适配器删除本 provider 的字段全集（不会碰到其他 provider）", async () => {
    const credentials = createCredentialService();
    const store = createUsageQueryCredentialStore(credentials);

    await store.save(target("openrouter"), "apiKey", "sk-or-v1-test");
    await store.clear(target("deepseek"));

    expect(credentials.delete).toHaveBeenCalledTimes(6);
    await expect(store.load("openrouter", "apiKey")).resolves.toBe("sk-or-v1-test");
  });

  it("clear 未登记的 provider 只删除它自己的键", async () => {
    const credentials = createCredentialService();
    const store = createUsageQueryCredentialStore(credentials);
    await store.save(target("openrouter"), "apiKey", "sk-or-v1-test");

    await store.clear(target("unknown-provider"));

    await expect(store.load("openrouter", "apiKey")).resolves.toBe("sk-or-v1-test");
    expect(credentials.delete).toHaveBeenCalledTimes(6);
  });
});

describe("IUsageStatsService 的额度凭据 RPC", () => {
  function createService(credentials = createCredentialService()) {
    const service = createUsageStatsService({
      quinAgentService: {
        getAppUsageStats: vi.fn(async () => ({}) as AppUsageSnapshot),
      },
      credentialService: credentials,
    });
    return { service, credentials };
  }

  it("save 后可查询到存在性，且 has 只返回布尔、不回传凭据值", async () => {
    const { service, credentials } = createService();

    await expect(service.hasUsageQueryCredential({ providerId: "openrouter" })).resolves.toBe(false);
    await service.saveUsageQueryCredential({
      providerId: "openrouter",
      field: "apiKey",
      value: "sk-or-v1-secret",
    });

    const has = await service.hasUsageQueryCredential({ providerId: "openrouter" });
    expect(has).toBe(true);
    expect(typeof has).toBe("boolean");
    // 凭据值只落在 credentialService，RPC 响应里不出现。
    expect(String(has)).not.toContain("sk-or-v1-secret");
    expect(credentials.values.get("usage-query:openrouter:apiKey")).toBe("sk-or-v1-secret");
  });

  it("保存空串等价于清除，has 重新变 false", async () => {
    const { service } = createService();

    await service.saveUsageQueryCredential({
      providerId: "openrouter",
      field: "apiKey",
      value: "sk-or-v1-secret",
    });
    await service.saveUsageQueryCredential({ providerId: "openrouter", field: "apiKey", value: "" });

    await expect(service.hasUsageQueryCredential({ providerId: "openrouter" })).resolves.toBe(false);
  });

  it("自定义 provider 用 templateId 命中模板：save → has → clear 全链路", async () => {
    const { service, credentials } = createService();
    const input = { providerId: "my-openrouter-relay", templateId: "openrouter" };

    await service.saveUsageQueryCredential({
      ...input,
      field: "apiKey",
      value: "sk-relay",
    });
    expect(credentials.values.get("usage-query:my-openrouter-relay:apiKey")).toBe("sk-relay");
    await expect(service.hasUsageQueryCredential(input)).resolves.toBe(true);

    await service.clearUsageQueryCredentials(input);
    await expect(service.hasUsageQueryCredential(input)).resolves.toBe(false);
    expect(credentials.values.get("usage-query:my-openrouter-relay:apiKey")).toBeUndefined();
  });

  it("多字段适配器：部分配置时 has 为 false，全部字段齐备才 true", async () => {
    const { service } = createService();
    const input = { providerId: "xiaomi-mimo" };

    await service.saveUsageQueryCredential({ ...input, field: "cookie", value: "cookie-a" });
    await expect(service.hasUsageQueryCredential(input)).resolves.toBe(false);
    await service.saveUsageQueryCredential({ ...input, field: "userId", value: "user-1" });
    await expect(service.hasUsageQueryCredential(input)).resolves.toBe(false);
    await service.saveUsageQueryCredential({ ...input, field: "serviceToken", value: "token-1" });
    await expect(service.hasUsageQueryCredential(input)).resolves.toBe(true);
  });

  it("save 非法 field 抛中文错误且不落盘", async () => {
    const { service, credentials } = createService();

    await expect(
      service.saveUsageQueryCredential({
        providerId: "openrouter",
        field: "cookie",
        value: "cookie-a",
      }),
    ).rejects.toThrow("不属于 Provider");
    expect(credentials.save).not.toHaveBeenCalled();
  });

  it("clearUsageQueryCredentials 删除本 provider 的字段全集（含历史残留键）", async () => {
    const { service, credentials } = createService(
      createCredentialService({
        "usage-query:xiaomi-mimo:apiKey": "legacy-key",
        "usage-query:xiaomi-mimo:cookie": "cookie-a",
        "usage-query:openrouter:apiKey": "sk-or-v1-test",
      }),
    );

    await service.clearUsageQueryCredentials({ providerId: "xiaomi-mimo" });

    expect(credentials.values.get("usage-query:xiaomi-mimo:apiKey")).toBeUndefined();
    expect(credentials.values.get("usage-query:xiaomi-mimo:cookie")).toBeUndefined();
    expect(credentials.values.get("usage-query:openrouter:apiKey")).toBe("sk-or-v1-test");
  });

  it("未登记适配器 / reuse-api-key 适配器的 has 恒为 false（不读环境变量或其他应用凭据）", async () => {
    const { service, credentials } = createService();

    await expect(service.hasUsageQueryCredential({ providerId: "deepseek" })).resolves.toBe(false);
    await expect(service.hasUsageQueryCredential({ providerId: "unknown" })).resolves.toBe(false);
    // minimax 复用推理 key，本存储里没有专用凭据，也不应触发读取。
    await expect(service.hasUsageQueryCredential({ providerId: "minimax" })).resolves.toBe(false);
    expect(credentials.load).not.toHaveBeenCalled();
  });
});

describe("元数据与运行期适配器的一致性", () => {
  // metadata 与运行期适配器是两份数据：这里交叉断言 id/credential/credentialFields 不会漂移。
  it("已实现的运行期适配器都能在元数据中找到且字段一致", () => {
    for (const adapter of [deepseekAdapter, openrouterAdapter, bigmodelZaiAdapter]) {
      const meta = USAGE_BALANCE_ADAPTERS.find((item) => item.id === adapter.id);
      expect(meta, `元数据缺少 ${adapter.id}`).toBeDefined();
      expect(meta?.credential).toBe(adapter.credential);
      expect(meta?.credentialFields ?? []).toEqual(adapter.credentialFields ?? []);
    }
  });
});
