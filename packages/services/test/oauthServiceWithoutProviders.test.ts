import assert from "node:assert/strict";
import test from "node:test";
import type { ICredentialService } from "../src/credential/credential.js";
import { createOAuthService } from "../src/oauth/oauthService.js";

/**
 * 官方 provider 适配器下线后的默认形态（PRD FR-4.14 / D3）。
 *
 * 这一条用例守的是一个**很容易被漏掉的"空"状态**：适配器列表为空之后，
 * 登录页仍然要能正常渲染——它调 `getProviders()` 拿渠道清单、调 `restoreCachedSessionState()`
 * 判断有没有已登录会话。这两条路径若在空列表上抛错，用户看到的就是"登录页打不开"，
 * 而错误的源头（一个空 Map）跟现象离得很远。
 */

function createMemoryCredentialService(): ICredentialService {
  const store = new Map<string, string>();
  return {
    delete: async (key) => void store.delete(key),
    load: async (key) => store.get(key) ?? null,
    save: async (key, value) => void store.set(key, value),
  };
}

test("零适配器：渠道清单为空、恢复会话为空，都不抛（登录页只剩自托管与 API Key 两条通路）", async () => {
  const service = createOAuthService(createMemoryCredentialService());

  assert.deepEqual(await service.getProviders(), []);

  const restored = await service.restoreCachedSessionState();
  // 契约是"如实说未登录"，不是一个空对象或抛错——登录页据此决定是否显示登录卡片。
  assert.equal(restored.status, "signed-out");
});

test('零适配器：没有活动 provider 时也能回答"当前是谁"，不抛', async () => {
  const service = createOAuthService(createMemoryCredentialService());
  assert.equal(await service.getActiveProvider(), null);
});
