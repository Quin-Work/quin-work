/**
 * ComfyUI 的图片上传与工作流注入（PRD-Quin-Work.md FR-15.8：inpainting / 局部重绘 / 变体）。
 *
 * 本模块只做两件**纯**事（出网在调用方）：
 *   1. 把待编辑的图片与蒙版编码成 ComfyUI `/upload/image` 需要的 `multipart/form-data` 字节；
 *   2. 把上传后拿到的文件名注入工作流里的 `LoadImage` / `LoadImageMask` 节点。
 *
 * 三条口径：
 *
 * - **multipart 自己拼**：Node 18+ 的 `FormData` 能发，但适配器层统一走 `HttpClientPort`，
 *   它的 body 是 `Uint8Array`。手拼 multipart 只有二十来行，比为一个上传引入新依赖划算。
 * - **文件名由我们给**（`<toolCallId>.png` 之类），并且 `overwrite=true`：ComfyUI 会把文件存进它的
 *   input 目录，用固定名字可以避免"每次编辑都在对方磁盘上堆一份新图"。
 * - **注入了图片却找不到 `LoadImage` 节点 = 报错**，而不是忽略：静默忽略会让用户以为做了局部重绘，
 *   实际出的是一张全新的图——而那张图看起来又"有点像"，最难被发现。
 */

/** 上传用到的 multipart 边界。固定值即可：内容里不会出现它（图片字节里出现该 ASCII 的概率可忽略，且我们会校验）。 */
export const COMFYUI_UPLOAD_BOUNDARY = "----QuinComfyUploadBoundary7d13";

export interface ComfyUiUploadImage {
  /** 图片字节（base64，不含 data: 前缀）。 */
  readonly base64: string;
  /** ComfyUI 侧保存的文件名；建议带上工具调用 id 前缀便于排查。 */
  readonly filename: string;
  /** 默认为 `input`（ComfyUI 约定的输入目录），显式给出便于测试。 */
  readonly subfolder?: string | undefined;
}

export interface ComfyUiWorkflowInjections {
  /** 已上传的底图文件名（inpainting / 图生图的输入）。 */
  readonly initImageName?: string | undefined;
  /** 已上传的蒙版文件名（局部重绘）。 */
  readonly maskImageName?: string | undefined;
}

/** 节点类型 → 把上传后的文件名写进哪个 `inputs` 字段。 */
export const COMFYUI_IMAGE_NODE_TYPES = {
  "LoadImage": "image",
  "LoadImageMask": "image",
  "VHS_LoadVideo": "video",
} as const;

function decodeBase64(base64: string): Uint8Array {
  return new Uint8Array(Buffer.from(base64, "base64"));
}

/**
 * 拼 `multipart/form-data` 请求体。
 *
 * 只放 `image`（文件）、`overwrite`、`subfolder`、`type` 四个字段——ComfyUI 的
 * `/upload/image` 就读这些。**用户给的值**（文件名、子目录）里若出现边界串直接抛错
 * （宁可失败，也不要发一个结构坏掉的请求）。
 */
export function buildComfyUploadBody(
  input: ComfyUiUploadImage,
  boundary: string = COMFYUI_UPLOAD_BOUNDARY,
): { readonly body: Uint8Array; readonly contentType: string } {
  const bytes = decodeBase64(input.base64);
  if (bytes.byteLength === 0) throw new Error("待上传的图片是空的（base64 解码后 0 字节）");
  const value = `${input.filename}`;
  // 只检查**用户给的值**：拼接后的体里当然处处都是边界串（那是它是边界的意思）。
  for (const field of [value, input.subfolder ?? ""]) {
    if (field.includes(boundary)) throw new Error("上传体与 multipart 边界冲突：请更换文件名");
  }
  const prefix = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="image"; filename="${value}"\r\n` +
      `Content-Type: application/octet-stream\r\n\r\n`,
    "utf8",
  );
  const middle = Buffer.from(
    `\r\n--${boundary}\r\n` +
      `Content-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n` +
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="type"\r\n\r\ninput\r\n` +
      (input.subfolder === undefined
        ? ""
        : `--${boundary}\r\nContent-Disposition: form-data; name="subfolder"\r\n\r\n${input.subfolder}\r\n`) +
      `--${boundary}--\r\n`,
    "utf8",
  );
  return {
    body: new Uint8Array(Buffer.concat([prefix, Buffer.from(bytes), middle])),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

/**
 * 把上传后的文件名注入工作流。
 *
 * 顺序即语义：**第一个** `LoadImage` 收底图，**第一个** `LoadImageMask` 收蒙版。
 * 找不到对应节点时抛错（理由见文件头）。
 */
export function injectComfyImages(
  workflow: Record<string, unknown>,
  injections: ComfyUiWorkflowInjections,
): Record<string, unknown> {
  if (injections.initImageName === undefined && injections.maskImageName === undefined) {
    return workflow;
  }
  let imageNode: Record<string, unknown> | undefined;
  let maskNode: Record<string, unknown> | undefined;
  for (const node of Object.values(workflow)) {
    if (node === null || typeof node !== "object") continue;
    const candidate = node as { class_type?: unknown; inputs?: Record<string, unknown> };
    if (!candidate.inputs) continue;
    if (candidate.class_type === "LoadImage" && imageNode === undefined) imageNode = candidate.inputs;
    if (candidate.class_type === "LoadImageMask" && maskNode === undefined) maskNode = candidate.inputs;
  }

  if (injections.initImageName !== undefined) {
    if (imageNode === undefined) {
      throw new Error("工作流里没有 LoadImage 节点：无法注入待编辑的图片（请换一份支持图生图的工作流）");
    }
    imageNode["image"] = injections.initImageName;
  }
  if (injections.maskImageName !== undefined) {
    if (maskNode === undefined) {
      throw new Error("工作流里没有 LoadImageMask 节点：无法注入蒙版（请换一份支持局部重绘的工作流）");
    }
    maskNode["image"] = injections.maskImageName;
  }
  return workflow;
}

/** 上传响应的形状：`{ name, subfolder, type }`。缺 `name` 即无法继续（调用方报错）。 */
export function parseComfyUploadResponse(payload: unknown): { readonly name: string } | { readonly reason: string } {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return { reason: "上传响应不是对象" };
  }
  const name = (payload as { name?: unknown }).name;
  if (typeof name !== "string" || name.trim() === "") return { reason: "上传响应里没有 name" };
  return { name };
}
