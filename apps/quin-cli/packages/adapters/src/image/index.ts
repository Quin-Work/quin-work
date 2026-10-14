import { Jimp, ResizeStrategy } from "jimp";
import {
  type ImagePrepareForModelRequest,
  type ImagePrepareForModelResult,
  type ImageProcessorPort,
  type ImageResizeRequest,
  type ImageResizeResult,
} from "@quin/contracts";
import { prepareJimpImageForModel } from "./jimp-compression.js";
import { jimpOutputMediaType, throwIfAborted } from "./jimp-media.js";

// 图像生成端点客户端：与图像处理同属"图像能力"的 I/O 侧（见 generation-client.ts）。
export * from "./generation-client.js";
// 本地（ComfyUI 工作流）图像生成客户端：与云端客户端并列的 I/O 类。
export * from "./comfyui-client.js";
// 图生图 / 局部重绘的上传与注入（FR-15.8）。
export * from "./comfyui-image-edit.js";
// 本地审核服务分类器（FR-15.10）：与图像客户端同层。
export * from "./safety-classifier-client.js";

export function createJimpImageProcessorAdapter(): ImageProcessorPort {
  return new JimpImageProcessorAdapter();
}

class JimpImageProcessorAdapter implements ImageProcessorPort {
  async resizeToFit(
    request: ImageResizeRequest,
    options: { signal?: AbortSignal } = {},
  ): Promise<ImageResizeResult> {
    throwIfAborted(options.signal);
    if (!Number.isFinite(request.maxDimension) || request.maxDimension <= 0) {
      throw new Error("Image resize maxDimension must be a positive finite number");
    }

    const input = Buffer.from(request.data);
    if (request.mediaType === "image/webp") {
      return {
        data: input,
        mediaType: request.mediaType,
        resized: false,
      };
    }

    const image = await Jimp.read(input);
    throwIfAborted(options.signal);

    const originalWidth = image.bitmap.width;
    const originalHeight = image.bitmap.height;
    if (originalWidth <= request.maxDimension && originalHeight <= request.maxDimension) {
      return {
        data: input,
        mediaType: request.mediaType,
        originalWidth,
        originalHeight,
        width: originalWidth,
        height: originalHeight,
        resized: false,
      };
    }

    image.scaleToFit({
      h: request.maxDimension,
      mode: ResizeStrategy.BICUBIC,
      w: request.maxDimension,
    });
    throwIfAborted(options.signal);

    const outputMediaType = jimpOutputMediaType(request.mediaType, image.mime);
    const data = await image.getBuffer(outputMediaType);
    throwIfAborted(options.signal);

    return {
      data,
      mediaType: outputMediaType,
      originalWidth,
      originalHeight,
      width: image.bitmap.width,
      height: image.bitmap.height,
      resized: true,
    };
  }

  prepareForModel(
    request: ImagePrepareForModelRequest,
    options: { signal?: AbortSignal } = {},
  ): Promise<ImagePrepareForModelResult> {
    return prepareJimpImageForModel(request, options);
  }
}
