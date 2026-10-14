/**
 * 本机目录约定（跨进程共用的**唯一一份**）。
 *
 * 为什么必须放在这里：同一批路径现在有两个读取方——**agent**（apps/luan-cli：造沙箱副本、读工作流模板、
 * 读托管策略）与 **界面进程**（要显示"有几份副本""模板放哪了"）。两边各写一遍字符串，
 * 表现就是"设置页说缺模板、agent 却读到了"，而这类不一致从任何一边看都像是对方有 bug。
 *
 * 这里只放**纯约定**（相对路径、文件名、平台默认绝对路径、默认期限），不放任何 fs 访问——
 * 根入口会被 UI 打进浏览器包。
 */

/** 应用存储根下的 CLI 子目录（`<storage.dir>/cli`）。 */
export const CLI_STORAGE_SUBDIR = "cli";

/** 沙箱工作副本目录（相对存储根）：`cli/sandbox`。 */
export const SANDBOX_COPIES_RELATIVE_DIRECTORY = `${CLI_STORAGE_SUBDIR}/sandbox`;
/** 沙箱副本的保留名单文件名（放在副本根目录，宿主持有）。 */
export const SANDBOX_WORKSPACE_KEEP_FILE_NAME = "keep.json";
/** 默认保留期：14 天没用过的副本算过期（与 CLI 侧同一份数字）。 */
export const SANDBOX_COPIES_DEFAULT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
/** 默认总容量上限：5 GiB。 */
export const SANDBOX_COPIES_DEFAULT_TOTAL_BYTES = 5 * 1024 * 1024 * 1024;

/** ComfyUI 工作流目录（相对存储根）：`cli/comfyui`。 */
export const COMFY_WORKFLOW_RELATIVE_DIRECTORY = `${CLI_STORAGE_SUBDIR}/comfyui`;
/** 图像工作流模板文件名。 */
export const COMFY_IMAGE_WORKFLOW_FILE_NAME = "workflow.json";
/** 视频工作流模板文件名（与图像分开：节点图差别很大，共用会互相弄坏）。 */
export const COMFY_VIDEO_WORKFLOW_FILE_NAME = "video-workflow.json";

/** 托管策略的平台默认位置（管理员可写、普通用户不可写）。 */
export const MANAGED_POLICY_PATHS = {
  darwin: "/Library/Application Support/Luan/managed-policy.json",
  linux: "/etc/luan/managed-policy.json",
  win32: "C:\\ProgramData\\Luan\\managed-policy.json",
} as const;
