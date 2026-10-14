import assert from "node:assert/strict";
import test from "node:test";
import { createCapabilityRouting, isLocalProvider } from "../src/capability-routing.js";
import {
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "../src/config/provider-config.js";
import type { ProviderCapability } from "../src/config/provider-data-schema.js";

/**
 * 本地优先路由（PRD-Luan-Work.md FR-10.9）。
 *
 * PRD 的原话是「检测到可用本地模型时默认走本地；云端仅显式升级」。这里钉它的**可测形状**：
 *   ① 同能力下本地 provider 排在云端前面（链首即默认）；
 *   ② 本地优先是**排序**，不重排用户自己的偏好（组内顺序原样保留）；
 *   ③ 用户设了显式默认时，云端也能当默认——"显式升级"必须真的能生效；
 *   ④ 判据是 `access.type === "local"`，不是猜 baseUrl。
 */

const api = (baseUrl: string) =>
  new ProviderApiConfig({ type: "openai-chat-completions", baseUrl });

function mapOf(
  entries: Array<
    [string, { capabilities?: readonly ProviderCapability[]; local?: boolean; hidden?: boolean }]
  >,
): ProviderConfigMap {
  return new ProviderConfigMap(
    entries.map(([id, spec]) => [
      id,
      new ProviderConfig({
        ...(spec.hidden ? { visibility: "hidden" as const } : {}),
        ...(spec.capabilities ? { capabilities: spec.capabilities } : {}),
        access: spec.local
          ? { type: "local" as const }
          : { apiKey: "sk-test", type: "api-key" as const },
        api: api(spec.local ? `http://127.0.0.1:${id}/v1` : `https://${id}.example.com/v1`),
      }),
    ]) as never,
  );
}

test("链首是本地：云端排在前面的声明顺序会被本地优先改写", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["cloud-a", {}],
      ["local-b", { local: true }],
      ["cloud-c", {}],
    ]),
  });

  assert.deepEqual(routing.chain("text"), ["local-b", "cloud-a", "cloud-c"]);
  assert.equal(routing.resolveDefault("text"), "local-b");
});

test("本地优先是排序不是重排偏好：多个本地之间保持用户顺序", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["local-x", { local: true }],
      ["local-y", { local: true }],
      ["cloud-z", {}],
    ]),
    order: ["local-y", "cloud-z", "local-x"],
  });

  assert.deepEqual(routing.chain("text"), ["local-y", "local-x", "cloud-z"]);
});

test("显式默认可以指向云端（「云端仅显式升级」必须真的能生效）", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["local-a", { local: true }],
      ["cloud-b", {}],
    ]),
    defaults: { text: "cloud-b" },
  });

  assert.deepEqual(routing.chain("text"), ["local-a", "cloud-b"], "链本身仍是本地优先的降级顺序");
  assert.equal(routing.resolveDefault("text"), "cloud-b");
});

test("能力互不干扰在本地优先下同样成立：只做图像的本地 provider 不进文本链", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["local-vision", { capabilities: ["image"], local: true }],
      ["cloud-text", {}],
    ]),
  });

  assert.deepEqual(routing.chain("text"), ["cloud-text"]);
  assert.deepEqual(routing.chain("image"), ["local-vision"]);
});

test("隐藏的本地 provider 不参与（用户关掉它就不该被优先）", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["local-hidden", { hidden: true, local: true }],
      ["cloud-b", {}],
    ]),
  });

  assert.deepEqual(routing.chain("text"), ["cloud-b"]);
});

test("判据是 access.type：loopback 地址但类型是 api-key 的 provider 不算本地", () => {
  // 用 baseUrl 猜 loopback 会在代理、容器网络、自定义 host 上给出错误答案，
  // 所以判据只看配置层的事实（access.type）。
  const config = new ProviderConfig({
    access: { apiKey: "sk-test", type: "api-key" },
    api: api("http://127.0.0.1:11434/v1"),
  });

  assert.equal(isLocalProvider(config), false);
  assert.equal(isLocalProvider(new ProviderConfig({ access: { type: "local" } })), true);
  assert.equal(isLocalProvider(undefined), false);
});
