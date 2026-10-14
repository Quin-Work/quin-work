import assert from "node:assert/strict";
import test from "node:test";
import type { CommandEnvelope } from "@quin/shared/quin-protocol-v4";
import { imageGenerationHandlers } from "../src/quin-protocol-v4/commands/handlers/image-generation.js";
import type { V4CommandCoreHost } from "../src/quin-protocol-v4/commands/types.js";

/**
 * `generateImage` 命令处理器（PRD-Quin-Work.md FR-15 的 GUI 侧入口）。
 *
 * 这一层只做三件事，也正是这里要钉的三件事：把端口结果翻成 ACK.result（只翻引用与成本）、
 * 能力缺席回"不支持"（宿主没装配端口）、业务拒绝原样带上 reasonCode 与端口那句人话
 *（"还没配图像能力的 provider"就是这么到界面的）。
 */

function envelopeOf(): CommandEnvelope {
  return {
    clientId: "client-1",
    commandId: "cmd-1",
    issuedAt: Date.now(),
    payload: { prompt: "一只在画布上打盹的猫" },
    sessionId: "session-1",
    type: "generateImage",
  } as CommandEnvelope;
}

function hostOf(overrides: Partial<V4CommandCoreHost> = {}): V4CommandCoreHost {
  return {
    getRecord: () => ({ app: { sessionId: "session-1" } }) as never,
    ...overrides,
  } as V4CommandCoreHost;
}

test("成功：只回引用与成本，字节不进回包", async () => {
  const host = hostOf({
    generateImage: async (sessionId, payload) => {
      assert.equal(sessionId, "session-1");
      assert.equal(payload.prompt, "一只在画布上打盹的猫");
      return {
        cost: { amount: 0.02 },
        images: [
          {
            artifactId: "tool-result-1",
            byteSize: 12345,
            mimeType: "image/png",
            modelId: "gpt-image-1",
            providerId: "openai",
          },
        ],
        ok: true,
      };
    },
  });

  const result = await imageGenerationHandlers.generateImage(host, envelopeOf());

  assert.deepEqual(result, {
    cost: { amount: 0.02 },
    images: [
      {
        artifactId: "tool-result-1",
        byteSize: 12345,
        mimeType: "image/png",
        modelId: "gpt-image-1",
        providerId: "openai",
      },
    ],
    type: "generateImage",
  });
  // 回包里不该有任何"字节"字段：图由产物读取链路按需取。
  assert.equal(JSON.stringify(result).includes("base64"), false);
});

test("成本未知时如实标 unknown，不写 0", async () => {
  const host = hostOf({
    generateImage: async () => ({
      cost: { unknown: true },
      images: [{ artifactId: "a1", byteSize: 1, mimeType: "image/png", providerId: "p" }],
      ok: true,
    }),
  });

  const result = await imageGenerationHandlers.generateImage(host, envelopeOf());
  assert.deepEqual(result?.cost, { unknown: true });
});

test("能力缺席：回能力不支持（不是业务拒绝）", async () => {
  await assert.rejects(
    () => imageGenerationHandlers.generateImage(hostOf(), envelopeOf()),
    (error: Error & { reasonCode?: string }) => {
      assert.equal(error.reasonCode, "fault.command.capabilityUnsupported");
      return true;
    },
  );
});

test("业务拒绝：reasonCode 带词表后缀，message 原样带上端口那句话", async () => {
  const host = hostOf({
    generateImage: async () => ({
      message: "没有勾选「图像生成」能力的服务商，请先在设置里勾选。",
      ok: false,
    }),
  });

  await assert.rejects(
    () => imageGenerationHandlers.generateImage(host, envelopeOf()),
    (error: Error & { reasonCode?: string }) => {
      assert.equal(error.reasonCode, "fault.command.imageGenerationRejected.generate_failed");
      assert.match(error.message, /图像生成/u);
      return true;
    },
  );
});
