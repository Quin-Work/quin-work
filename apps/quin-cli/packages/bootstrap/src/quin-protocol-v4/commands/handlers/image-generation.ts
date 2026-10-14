import {
  IMAGE_GENERATION_REJECTED_FAULT_PREFIX,
  type CommandEnvelope,
  type CommandPayloadMap,
  type CommandResult,
  type ImageGenerationRejectionReason,
} from "@quin/shared/quin-protocol-v4";
import { requireRecord } from "../record-access.js";
import type { V4CommandCoreHost } from "../types.js";
import { V4CapabilityUnsupportedError } from "./interaction-background.js";

/**
 * generateImage：**用户**在界面上直接出图（PRD-Quin-Work.md FR-15 的 GUI 侧入口）。
 *
 * 与 `speakText` 同构，三件事各归各位：
 * - 能力缺席（宿主没装配图像端口）→ 能力不支持错误；
 * - 业务拒绝（端口那句话：没勾图像能力的 provider、上游拒绝等）→
 *   `fault.command.imageGenerationRejected.generate_failed` 的 reasonCode + 原话 message；
 * - 成功以 `{ type: "generateImage", images, cost }` 回 ACK.result——**只给引用**，
 *   图由既有的产物读取链路按需取（与工具路径同一个 store）。
 */
class V4ImageGenerationRejectedError extends Error {
  readonly reasonCode: string;
  constructor(reason: ImageGenerationRejectionReason, message?: string) {
    super(message ?? `image generation rejected: ${reason}`);
    this.name = "V4ImageGenerationRejectedError";
    this.reasonCode = `${IMAGE_GENERATION_REJECTED_FAULT_PREFIX}${reason}`;
  }
}

async function generateImage(
  host: V4CommandCoreHost,
  envelope: CommandEnvelope,
): Promise<CommandResult | undefined> {
  const payload = envelope.payload as CommandPayloadMap["generateImage"];
  const record = requireRecord(host, envelope.sessionId);
  if (!host.generateImage) {
    throw new V4CapabilityUnsupportedError("generateImage", record.app.sessionId);
  }
  const result = await host.generateImage(record.app.sessionId, payload);
  if (!result.ok) {
    throw new V4ImageGenerationRejectedError("generate_failed", result.message);
  }
  return {
    type: "generateImage",
    images: result.images.map((image) => ({
      artifactId: image.artifactId,
      byteSize: image.byteSize,
      mimeType: image.mimeType,
      providerId: image.providerId,
      ...(image.modelId === undefined ? {} : { modelId: image.modelId }),
    })),
    cost: result.cost,
    // 降级事实要透给界面（FR-10.8）：换了备用 provider 是用户要知情的事。
    // `attempted` 在端口侧是只读数组（协议 schema 要可变数组），展开一份再交出去。
    ...(result.routing === undefined
      ? {}
      : {
          routing: {
            attempted: [...result.routing.attempted],
            downgraded: result.routing.downgraded,
            providerId: result.routing.providerId,
          },
        }),
  };
}

export const imageGenerationHandlers = { generateImage };
