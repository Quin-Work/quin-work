import assert from "node:assert/strict";
import test from "node:test";
import {
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "../src/config/provider-config.js";
import { createCapabilityRouting } from "../src/capability-routing.js";
import type { ProviderCapability } from "../src/config/provider-data-schema.js";

/**
 * 能力驱动路由（PRD-Quin-Work.md FR-3.15）。
 *
 * 三条性质：
 * 1. **互不干扰**：每个能力有自己那条链（只做图像的 provider 不出现在文本链里）；
 * 2. **链首即默认**，且显式默认只覆盖链首（一个配错的显式默认不该让路由去用一个不可用的 provider）；
 * 3. **没有可用 provider 时要给出可执行的引导**，而不是一句"没有 provider"。
 */

const api = (baseUrl = "https://api.example.com/v1") =>
  new ProviderApiConfig({ type: "openai-chat-completions", baseUrl });

function mapOf(
  entries: Array<
    [string, { api?: boolean; capabilities?: readonly ProviderCapability[]; hidden?: boolean }]
  >,
): ProviderConfigMap {
  return new ProviderConfigMap(
    entries.map(([id, spec]) => [
      id,
      new ProviderConfig({
        ...(spec.api === false ? {} : { api: api(`https://${id}.example.com/v1`) }),
        ...(spec.capabilities ? { capabilities: spec.capabilities } : {}),
        ...(spec.hidden ? { visibility: "hidden" as const } : {}),
      }),
    ]) as never,
  );
}

test("每个能力各自成链：只做图像的 provider 不会出现在文本链里", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["text-a", {}],
      ["image-a", { capabilities: ["image"] }],
      ["both-b", { capabilities: ["image", "video"] }],
    ]),
  });

  assert.deepEqual(routing.chain("text"), ["text-a"], "缺省能力是文本");
  assert.deepEqual(routing.chain("image"), ["image-a", "both-b"]);
  assert.deepEqual(routing.chain("video"), ["both-b"]);
  assert.deepEqual(routing.chain("tts"), []);
});

test("链首即默认；用户顺序就是降级顺序", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["first", {}],
      ["second", {}],
      ["third", {}],
    ]),
    order: ["second", "third", "first"],
  });

  assert.deepEqual(routing.chain("text"), ["second", "third", "first"]);
  assert.equal(routing.resolveDefault("text"), "second");
});

test("顺序里没提到的 provider 仍然可用（用户新加但还没拖过顺序）", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["a", {}],
      ["b", {}],
    ]),
    order: ["a"],
  });
  assert.deepEqual(routing.chain("text"), ["a", "b"]);
});

test("用不了的 provider 不入链：被隐藏的、没配端点的", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["hidden", { hidden: true }],
      ["no-endpoint", { api: false }],
      ["ok", {}],
    ]),
  });
  assert.deepEqual(routing.chain("text"), ["ok"]);
});

test("显式默认只覆盖链首：指向一个不可用的 provider 时退回链首", () => {
  const routing = createCapabilityRouting({
    providers: mapOf([
      ["text-only", {}],
      ["image-a", { capabilities: ["image"] }],
    ]),
    defaults: { image: "text-only" as never, text: "text-only" as never },
  });

  // text-only 在图像链里根本不存在 → 退回链首（image-a），而不是去用一个不能做图像的 provider。
  assert.equal(routing.resolveDefault("image"), "image-a");
  assert.equal(routing.resolveDefault("text"), "text-only");
});

test("没有可用 provider：给出可执行的引导，而不是一句空结论", () => {
  const routing = createCapabilityRouting({ providers: mapOf([["text-only", {}]]) });

  const missing = routing.availability("video");
  assert.equal(missing.available, false);
  assert.match(missing.available === false ? missing.reason : "", /video/);
  assert.match(missing.available === false ? missing.reason : "", /勾选/, "引导要说清下一步做什么");

  const available = routing.availability("text");
  assert.deepEqual(available, { available: true, defaultProviderId: "text-only" });
});
