// ============================================================
// GenerateImage Tool Handler（PRD-Quin-Work.md FR-15.5 / FR-15.12）
// ============================================================

import type { ImageGenerationPort } from "@quin/contracts";
import {
  createMediaUsage,
  GENERATE_IMAGE_TOOL_DESCRIPTION,
  GENERATE_IMAGE_TOOL_LIMITS,
  GENERATE_IMAGE_TOOL_NAME,
  generateImageInputSchema,
  generateImageOutputSchema,
  usagePatch,
} from "@quin/shared";
import { inferImageMimeFromPath } from "./read-image.js";
import { resolveWorkspacePath } from "../path-policy.js";
import type { ToolEntry, ToolExecutionContext, ToolHandler } from "../types.js";

/**
 * 图像生成工具。
 *
 * 工具层只做三件事：**校验输入**、**把请求交给端口**、**把结果映射成模型的形状**。
 * 选 provider、调端点、算成本、写 artifact 都在端口背后（宿主侧装配）——
 * 工具层拿不到也不该拿到 provider 配置与文件系统。
 *
 * 端口缺席（未配置任何图像 provider）时返回**业务失败**而不是抛异常：
 * 对模型来说这是"这个能力现在不可用，去做别的"，不是运行时崩溃。
 */

/** 单张待编辑图片的读取上限：与 Read 读图同量级，避免把超大图整个读进内存。 */
const EDIT_IMAGE_MAX_BYTES = 32 * 1024 * 1024;

/**
 * 读一张待编辑的图片（FR-15.8）。
 *
 * 三条口径：
 * - **相对路径按会话工作目录解析**（与 Read 等文件工具同一套 `resolveWorkspacePath`）；
 * - **没有 FileSystemPort 就明确失败**，不假装能读；
 * - **MIME 认不出就失败**：把非图片文件当底图发出去，会得到一句难懂的上游报错。
 */
async function readImageForEdit(
  inputPath: string,
  context: Pick<ToolExecutionContext, "abortSignal" | "toolCallId" | "workingDirectory" | "workspaceRoot"> & {
    fileSystemPort?: ToolExecutionContext["fileSystemPort"];
  },
): Promise<{ image: { base64: string; filename: string; mimeType: string } } | { message: string }> {
  const fileSystemPort = context.fileSystemPort;
  if (!fileSystemPort) {
    return { message: "当前宿主没有提供文件读取能力，无法读取待编辑的图片。" };
  }
  const filePath = resolveWorkspacePath({
    inputPath,
    operation: "read",
    workingDirectory: context.workingDirectory,
    workspaceRoot: context.workspaceRoot,
  });
  const mimeType = inferImageMimeFromPath(filePath);
  if (!mimeType) {
    return { message: `不是可识别的图片文件：${inputPath}（支持 png / jpeg / webp / gif）` };
  }
  try {
    const read = await fileSystemPort.readBinaryFile(
      { maxBytes: EDIT_IMAGE_MAX_BYTES, path: filePath },
      { signal: context.abortSignal },
    );
    // 文件名只取最后一段（`\` 与 `/` 都要处理：ComfyUI 侧只认文件名，路径会出错）。
    const filename = filePath.split(/[\\/]/u).pop() ?? "image.png";
    return { image: { base64: Buffer.from(read.content).toString("base64"), filename, mimeType } };
  } catch (error) {
    return { message: `读取图片失败：${error instanceof Error ? error.message : String(error)}` };
  }
}

async function generateImageHandler(
  input: unknown,
  context: Pick<ToolExecutionContext, "abortSignal" | "toolCallId" | "workingDirectory" | "workspaceRoot"> & {
    fileSystemPort?: ToolExecutionContext["fileSystemPort"];
    imageGenerationPort?: ImageGenerationPort;
  },
) {
  const parsed = generateImageInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      errorCode: 1,
      message: `Invalid input: ${parsed.error.issues.map((issue: { message: string }) => issue.message).join("; ")}`,
      result: false as const,
    };
  }

  const port = context.imageGenerationPort;
  if (!port) {
    return {
      errorCode: 2,
      message:
        "Image generation is not configured. Add a provider in settings and tick its「图像生成」capability.",
      result: false as const,
    };
  }

  // 图生图 / 局部重绘（FR-15.8）：**字节在这里读**（工具层有 FileSystemPort 与工作区边界），
  // 端口只收字节。相对路径按会话工作目录解析——与其它文件类工具同一口径。
  let initImage: { base64: string; filename: string; mimeType: string } | undefined;
  let maskImage: { base64: string; filename: string; mimeType: string } | undefined;
  if (parsed.data.init_image !== undefined) {
    const read = await readImageForEdit(parsed.data.init_image, context);
    if ("message" in read) return { errorCode: 4, message: read.message, result: false as const };
    initImage = read.image;
  }
  if (parsed.data.mask_image !== undefined) {
    const read = await readImageForEdit(parsed.data.mask_image, context);
    if ("message" in read) return { errorCode: 4, message: read.message, result: false as const };
    maskImage = read.image;
  }

  const outcome = await port.generate({
    ...(parsed.data.count === undefined ? {} : { count: parsed.data.count }),
    ...(initImage === undefined ? {} : { initImage }),
    ...(maskImage === undefined ? {} : { maskImage }),
    prompt: parsed.data.prompt,
    ...(parsed.data.provider_id === undefined ? {} : { providerId: parsed.data.provider_id }),
    ...(parsed.data.size === undefined ? {} : { size: parsed.data.size }),
    // 取消与产物归属都只有执行器知道：工具被中断时不该继续等上游出图，
    // 而落盘文件名要挂到这次调用上（见端口契约的 toolCallId 说明）。
    signal: context.abortSignal,
    toolCallId: context.toolCallId,
  });
  if (!outcome.ok) {
    return { errorCode: 3, message: outcome.message, result: false as const };
  }

  return {
    // 契约要求：输出里**不带图像字节**，只有 artifact 引用与元数据。
    cost: outcome.cost,
    images: outcome.images.map((image) => ({
      artifact_id: image.artifactId,
      byte_size: image.byteSize,
      mime_type: image.mimeType,
      ...(image.modelId ? { model_id: image.modelId } : {}),
      provider_id: image.providerId,
    })),
    // 降级要能被标注（FR-10.8）：模型自己发起出图时也要能对用户说"这次走的是备用 provider"。
    // 只在真降级时出现，没降级时输出形状与历史逐字一致。
    ...(outcome.routing?.downgraded
      ? {
          routing: {
            attempted: [...outcome.routing.attempted],
            downgraded: true as const,
            provider_id: outcome.routing.providerId,
          },
        }
      : {}),
    // 用量（FR-10.12）：按实际写出的张数记账；未知张数时整项缺席。
    ...usagePatch(createMediaUsage("image", outcome.images.length)),
  };
}

export const generateImageToolEntry: ToolEntry = {
  capability: "generate images from a text prompt via the configured image provider",
  metadata: {
    concurrentSafe: false,
    description: GENERATE_IMAGE_TOOL_DESCRIPTION,
    destructive: false,
    maxOutputBytes: GENERATE_IMAGE_TOOL_LIMITS.maxOutputBytes,
    name: GENERATE_IMAGE_TOOL_NAME,
    needsApproval: GENERATE_IMAGE_TOOL_LIMITS.needsApproval,
    // 生成要花钱、要出网：读一次成本比事后惊讶好。
    readOnly: false,
    riskLevel: GENERATE_IMAGE_TOOL_LIMITS.riskLevel,
    sideEffectScope: GENERATE_IMAGE_TOOL_LIMITS.sideEffectScope,
    timeoutMs: GENERATE_IMAGE_TOOL_LIMITS.timeoutMs,
  },
  handler: generateImageHandler as ToolHandler,
  inputSchema: {
    additionalProperties: false,
    properties: {
      count: {
        description: `How many images to generate (1-${GENERATE_IMAGE_TOOL_LIMITS.maxCount}).`,
        maximum: GENERATE_IMAGE_TOOL_LIMITS.maxCount,
        minimum: 1,
        type: "number",
      },
      init_image: {
        description:
          "Optional path to an image to edit (img2img / inpainting). Relative paths resolve against the session working directory. Only providers that support editing (local ComfyUI) accept it.",
        type: "string",
      },
      mask_image: {
        description:
          "Optional path to a mask image for inpainting. Requires init_image; the mask marks the area to regenerate.",
        type: "string",
      },
      prompt: { description: "What to draw.", type: "string" },
      provider_id: { description: "Optional image provider id.", type: "string" },
      size: { description: "Optional image size, e.g. 1024x1024.", type: "string" },
    },
    required: ["prompt"],
    type: "object",
  },
  runtimeInputSchema: generateImageInputSchema,
  runtimeOutputSchema: generateImageOutputSchema,
  permission: {
    denyPriority: "beforeAsk",
    needsApproval: GENERATE_IMAGE_TOOL_LIMITS.needsApproval,
    patternSources: ["toolName", "input"],
    permission: "generateImage.create",
    reason: "Image generation calls an external provider and may cost money",
    riskLevel: GENERATE_IMAGE_TOOL_LIMITS.riskLevel,
    sideEffectScope: GENERATE_IMAGE_TOOL_LIMITS.sideEffectScope,
  },
  resultBudget: {
    maxInlineBytes: GENERATE_IMAGE_TOOL_LIMITS.maxOutputBytes,
    maxModelBytes: GENERATE_IMAGE_TOOL_LIMITS.maxOutputBytes,
    strategy: "truncate",
  },
  // 出图是"慢但可等"的一次调用：由自带 timeout 收口，取消交给 abortSignal（见 handler 上下文）。
  timeout: {
    allowCallOverride: false,
    defaultMs: GENERATE_IMAGE_TOOL_LIMITS.timeoutMs,
    kind: "timed",
    maxMs: GENERATE_IMAGE_TOOL_LIMITS.timeoutMs,
  },
  cancellation: {
    cleanup: "none",
    supported: true,
    userVisibleMessage: "Image generation was cancelled",
  },
  trace: {
    propagateToAdapters: false,
    recordInput: "summary",
    recordOutput: "summary",
    required: true,
  },
  outputSchema: {
    additionalProperties: false,
    properties: {
      cost: {
        description: "Cost of this generation, or {unknown:true} when no price is configured.",
        type: "object",
      },
      images: {
        items: {
          additionalProperties: false,
          properties: {
            artifact_id: { type: "string" },
            byte_size: { type: "number" },
            mime_type: { type: "string" },
            model_id: { type: "string" },
            provider_id: { type: "string" },
          },
          required: ["artifact_id", "byte_size", "mime_type", "provider_id"],
          type: "object",
        },
        type: "array",
      },
    },
    required: ["cost", "images"],
    type: "object",
  },
};

/**
 * 执行宿主提供的图像生成端口（FR-15.7：产物落盘也在端口背后）。
 *
 * 端口形状刻意窄到只有 `generate`：工具层不需要知道 provider、artifact store 或价格表，
 * 那些都在装配处。`errorCode` 由业务失败分支给出，便于调用方区分"没配置"与"上游失败"。
 * 契约本体在 `@quin/contracts`，这里只做转发，避免同一端口出现两份定义。
 */
export type { ImageGenerationPort } from "@quin/contracts";
