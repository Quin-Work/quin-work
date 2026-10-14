/**
 * `generate_image` 的契约**定义**在 `@quin/shared/image-generation`。
 *
 * 放在 shared 的原因很直接：CLI core（工具层）依赖 shared，但不依赖 services；
 * 契约要同时被工具层与服务层读到，就只能住在它们共同的那一层。
 * 这里只做转发，避免调用方改 import 路径。
 */

export {
  GENERATE_IMAGE_MAX_BYTES_PER_IMAGE,
  GENERATE_IMAGE_MAX_COUNT,
  GENERATE_IMAGE_MAX_TOTAL_BYTES,
  GENERATE_IMAGE_SIZES,
  GENERATE_IMAGE_TOOL_DESCRIPTION,
  GENERATE_IMAGE_TOOL_LIMITS,
  GENERATE_IMAGE_TOOL_NAME,
  generateImageInputSchema,
  generateImageOutputSchema,
  generatedImageArtifactSchema,
} from "@quin/shared/image-generation";
export type { GenerateImageInput, GenerateImageOutput } from "@quin/shared/image-generation";
