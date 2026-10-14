import assert from "node:assert/strict";
import test from "node:test";
import {
  ProviderApiConfig,
  ProviderConfig,
  resolveProviderCapabilities,
  providerSupportsCapability,
} from "../src/config/provider-config.js";
import {
  providerCapabilitiesDataSchema,
  providerConfigDataSchema,
} from "../src/config/provider-data-schema.js";

/**
 * Provider 能力声明（PRD-Luan-Work.md FR-3.13，N6 裁决）。
 *
 * 两条性质决定了它值不值得存在：
 * 1. **图像与视频各自可选**——"只做图像"的 provider 必须能被表达（模板与个人配置都能）；
 * 2. **缺省是文本，而不是"全都支持"**——老配置里没有这个字段，若把缺省当成通配，
 *    图像/视频任务会被路由到文本模型上，失败形态是一段乱码而不是一个明确错误。
 */

const api = () =>
  new ProviderApiConfig({ type: "openai-chat-completions", baseUrl: "https://api.example.com/v1" });

test("缺省能力是 text：没有声明的 provider 不会去做图像/视频", () => {
  const config = new ProviderConfig({ api: api() });
  assert.deepEqual(resolveProviderCapabilities(config), ["text"]);
  assert.equal(providerSupportsCapability(config, "text"), true);
  assert.equal(providerSupportsCapability(config, "image"), false);
  assert.equal(providerSupportsCapability(config, "video"), false);

  // null / undefined 同样走缺省（模板与合并结果里都会出现这两种形态）。
  assert.deepEqual(resolveProviderCapabilities(null), ["text"]);
  assert.deepEqual(resolveProviderCapabilities(undefined), ["text"]);
});

test("只做图像 / 只做视频 / 两者都做都能表达（N6 的可选性）", () => {
  const imageOnly = new ProviderConfig({ api: api(), capabilities: ["image"] });
  assert.equal(providerSupportsCapability(imageOnly, "image"), true);
  assert.equal(providerSupportsCapability(imageOnly, "text"), false, "只做图像就不该接文本任务");

  const videoOnly = new ProviderConfig({ api: api(), capabilities: ["video"] });
  assert.equal(providerSupportsCapability(videoOnly, "video"), true);
  assert.equal(providerSupportsCapability(videoOnly, "image"), false);

  const both = new ProviderConfig({ api: api(), capabilities: ["image", "video"] });
  assert.deepEqual(resolveProviderCapabilities(both), ["image", "video"]);
});

test("能力是配置的一部分：toJSON 往返保留，overlay 能改", () => {
  const original = new ProviderConfig({ api: api(), capabilities: ["text", "embedding"] });
  assert.deepEqual(original.toJSON().capabilities, ["text", "embedding"]);

  const overlaid = original.overlay(new ProviderConfig({ capabilities: ["image"] }));
  assert.deepEqual(overlaid.toJSON().capabilities, ["image"], "overlay 提供的字段应生效");

  const untouched = original.overlay(new ProviderConfig({}));
  assert.deepEqual(untouched.toJSON().capabilities, ["text", "embedding"], "未提供则继承");
});

test("schema：空数组与未知能力都被拒（显式声明为空是配置错误）", () => {
  assert.equal(providerCapabilitiesDataSchema.safeParse([]).success, false);
  assert.equal(providerCapabilitiesDataSchema.safeParse(["image"]).success, true);
  assert.equal(providerCapabilitiesDataSchema.safeParse(["hologram"]).success, false);
  assert.equal(
    providerConfigDataSchema.safeParse({ capabilities: [] }).success,
    false,
    "空数组不能悄悄变成默认文本",
  );
});
