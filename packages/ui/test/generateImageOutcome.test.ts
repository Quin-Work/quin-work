import assert from "node:assert/strict";
import test from "node:test";
import { resolveGenerateImageOutcome } from "../src/v4/composer/generateImageOutcome.js";

/**
 * 「生成图像」回执的展示判定（FR-15 GUI 侧入口）。
 *
 * 判据只有一条：**看 `result.type` 对不对得上**，而不是看 `status` 的字面值——
 * `accepted` 只承诺"命令被受理"，结果在 `result` 里（与语音转写同惯例）。
 * 失败必须把服务端原话带出来：能力缺席与端口拒绝都靠那句话到达用户，
 * 吞掉它用户只会看到一句无信息的"失败"。
 */

function ack(overrides: Record<string, unknown> = {}) {
  return {
    commandId: "c1",
    revisionAtDecision: 1,
    status: "accepted",
    ...overrides,
  } as never;
}

test("成功：张数、成本与**图片引用**都取自 result", () => {
  const images = [
    { artifactId: "a1", byteSize: 1, mimeType: "image/png", providerId: "p" },
    { artifactId: "a2", byteSize: 2, mimeType: "image/png", providerId: "p" },
  ];
  const outcome = resolveGenerateImageOutcome(
    ack({ result: { type: "generateImage", images, cost: { amount: 0.02 } } }),
  );

  // routing 恒在（旧 host 不带这个字段时是 undefined）：界面据此决定要不要标注降级。
  assert.deepEqual(outcome, { cost: { amount: 0.02 }, images, ok: true, routing: undefined });
});

test("成本未知时如实带回 unknown（界面说「未知」，不说 0）", () => {
  const outcome = resolveGenerateImageOutcome(
    ack({
      result: {
        type: "generateImage",
        images: [{ artifactId: "a1", byteSize: 1, mimeType: "image/png", providerId: "p" }],
        cost: { unknown: true },
      },
    }),
  );

  assert.deepEqual(outcome, {
    cost: { unknown: true },
    images: [{ artifactId: "a1", byteSize: 1, mimeType: "image/png", providerId: "p" }],
    ok: true,
    routing: undefined,
  });
});

test("status 声称 accepted 但没有 result：不算成功，走失败分支", () => {
  const outcome = resolveGenerateImageOutcome(ack({ status: "accepted" }));

  assert.deepEqual(outcome, { message: null, ok: false });
});

test("被拒：服务端原话原样带出（界面直接显示这句话）", () => {
  const outcome = resolveGenerateImageOutcome(
    ack({
      message: "没有勾选「图像生成」能力的服务商。",
      reasonCode: "fault.command.imageGenerationRejected.generate_failed",
      status: "rejected",
    }),
  );

  assert.deepEqual(outcome, { message: "没有勾选「图像生成」能力的服务商。", ok: false });
});

test("空 message 归一成 null，界面据此用自己的兜底文案而不是渲染空白", () => {
  for (const message of [undefined, "", "   "]) {
    const ackPayload = message === undefined ? {} : { message };
    assert.deepEqual(resolveGenerateImageOutcome(ack(ackPayload)), { message: null, ok: false });
  }
});

test("降级事实原样带回（FR-10.8）：界面必须能说出「用了备用 provider」", () => {
  const outcome = resolveGenerateImageOutcome(
    ack({
      result: {
        type: "generateImage",
        images: [{ artifactId: "a1", byteSize: 1, mimeType: "image/png", providerId: "backup" }],
        cost: { unknown: true },
        routing: { attempted: ["primary", "backup"], downgraded: true, providerId: "backup" },
      },
    }),
  );

  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.ok ? outcome.routing : undefined, {
    attempted: ["primary", "backup"],
    downgraded: true,
    providerId: "backup",
  });
});

test("没降级时 downgraded 为 false（界面不显示提示，但不影响其它字段）", () => {
  const outcome = resolveGenerateImageOutcome(
    ack({
      result: {
        type: "generateImage",
        images: [{ artifactId: "a1", byteSize: 1, mimeType: "image/png", providerId: "primary" }],
        cost: { amount: 0.01 },
        routing: { attempted: ["primary"], downgraded: false, providerId: "primary" },
      },
    }),
  );

  assert.equal(outcome.ok ? outcome.routing?.downgraded : undefined, false);
});
