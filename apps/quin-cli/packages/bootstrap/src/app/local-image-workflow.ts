import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  COMFY_IMAGE_WORKFLOW_FILE_NAME,
  COMFY_VIDEO_WORKFLOW_FILE_NAME,
  COMFY_WORKFLOW_RELATIVE_DIRECTORY,
} from "@quin/shared";

/**
 * 本地图像生成的工作流模板（PRD-Quin-Work.md FR-15.2）。
 *
 * ComfyUI 需要一张**工作流图**才能出图，而工作流与模型强绑定（SDXL 与 Flux 的节点图不同、
 * LoRA 与 ControlNet 又要各自的节点），因此这里**不提供默认模板**——猜一张默认图的结果是
 * 用户拿到一个"能跑但画出来不是他要的"的东西，比直接告诉他去配更糟。
 *
 * 路径选择：`<存储根>/cli/comfyui/workflow.json`。放在存储根下而不是项目里，是因为它是
 * **本机服务的配置**（哪台机器装了哪些模型），与仓库无关；同时它跟着 `quin` 的数据目录走，
 * 备份与迁移的口径与其它本机状态一致。
 */

export const LOCAL_IMAGE_WORKFLOW_DIRECTORY = "comfyui";
// 文件名与相对目录都来自 `@quin/shared` 的约定：界面进程读同一批文件时用的是同一份字符串。
export const LOCAL_IMAGE_WORKFLOW_FILE_NAME = COMFY_IMAGE_WORKFLOW_FILE_NAME;
/**
 * 视频工作流**单独一份文件**：视频节点图与图像差别很大（帧数、插值、VHS 组合节点），
 * 共用一份会让"改图像工作流顺带把视频弄坏了"，而那是很难察觉到的一类故障。
 */
export const LOCAL_VIDEO_WORKFLOW_FILE_NAME = COMFY_VIDEO_WORKFLOW_FILE_NAME;

/** 副本路径：`<storageRoot>/cli/comfyui/workflow.json`。 */
export function resolveLocalImageWorkflowPath(storageRoot: string): string {
  return join(storageRoot, ...COMFY_WORKFLOW_RELATIVE_DIRECTORY.split("/"), LOCAL_IMAGE_WORKFLOW_FILE_NAME);
}

/** 视频工作流路径：`<storageRoot>/cli/comfyui/video-workflow.json`。 */
export function resolveLocalVideoWorkflowPath(storageRoot: string): string {
  return join(storageRoot, ...COMFY_WORKFLOW_RELATIVE_DIRECTORY.split("/"), LOCAL_VIDEO_WORKFLOW_FILE_NAME);
}

export type LocalImageWorkflowRead =
  | { readonly ok: true; readonly path: string; readonly template: Readonly<Record<string, unknown>> }
  | { readonly ok: false; readonly message: string };

/**
 * 读工作流模板。
 *
 * 三种失败各自给**可执行的下一步**，而不是一句"失败了"：
 * 文件不存在 → 告诉用户放哪；不是 JSON → 告诉他去 ComfyUI 里用 "Save (API Format)" 导出；
 * 不是对象 → 说明它必须是一张节点图。
 *
 * 读文件用注入的 `readFile`（测试与"从别处取模板"的部署都能替换）。
 */
export function readLocalImageWorkflow(
  input: { readonly path: string },
  readFile: (path: string) => string = (path) => readFileSync(path, "utf8"),
): LocalImageWorkflowRead {
  let text: string;
  try {
    text = readFile(input.path);
  } catch {
    return {
      message:
        `本地图像 provider 缺少工作流模板：请把 ComfyUI 导出的 API 格式工作流放到 ${input.path}` +
        "（在 ComfyUI 里用「Save (API Format)」导出，不要用普通导出）。",
      ok: false,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return {
      message:
        `工作流模板不是合法 JSON（${input.path}）：${error instanceof Error ? error.message : String(error)}。` +
        "请用 ComfyUI 的「Save (API Format)」重新导出。",
      ok: false,
    };
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      message: `工作流模板必须是一张节点图（JSON 对象，形如 {"3": {"class_type": …}}）：${input.path}`,
      ok: false,
    };
  }
  return { ok: true, path: input.path, template: parsed as Record<string, unknown> };
}

/**
 * provider 是否走本地工作流（ComfyUI）。
 *
 * 图像与视频共用这一个判别（名字不再带 image）：两个端口的判据完全一样，
 * 两份实现迟早会有一处只改了一半。
 */
export function isLocalProvider(config: {
  readonly access?: { readonly type?: string | null } | null | undefined;
  readonly group?: string | null | undefined;
}): boolean {
  // 两个判别位都是配置里**已有**的：`access.type === "local"`（本地访问）与 `group === "local"`
  // （本地分组）。用现成的位而不是新加一个 schema 字段——新增字段会让老配置文件需要迁移，
  // 而这两个位的语义本来就与"这台机器上的服务"完全一致。
  return config.access?.type === "local" || config.group === "local";
}

/** 存储根可用时把它变成"读模板"的函数；缺存储根时返回 undefined（装配层据此不接本地路径）。 */
export function createLocalImageWorkflowReader(
  storageRoot: string | undefined,
): (() => LocalImageWorkflowRead) | undefined {
  return createLocalWorkflowReader(storageRoot, "image");
}

/** 视频工作流的读取器；与图像同一套语义（缺文件给可执行引导）。 */
export function createLocalVideoWorkflowReader(
  storageRoot: string | undefined,
): (() => LocalImageWorkflowRead) | undefined {
  return createLocalWorkflowReader(storageRoot, "video");
}

export function createLocalWorkflowReader(
  storageRoot: string | undefined,
  kind: "image" | "video",
): (() => LocalImageWorkflowRead) | undefined {
  if (!storageRoot) return undefined;
  const path =
    kind === "video"
      ? resolveLocalVideoWorkflowPath(storageRoot)
      : resolveLocalImageWorkflowPath(storageRoot);
  return () => readLocalImageWorkflow({ path });
}

/** 文件是否已就位（doctor / 设置页用来提示"还差一步"）。 */
export function localImageWorkflowExists(storageRoot: string): boolean {
  return existsSync(resolveLocalImageWorkflowPath(storageRoot));
}

/** 视频工作流是否已就位（doctor 的"还差一步"提示用）。 */
export function localVideoWorkflowExists(storageRoot: string): boolean {
  return existsSync(resolveLocalVideoWorkflowPath(storageRoot));
}
