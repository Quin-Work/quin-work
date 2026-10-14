/**
 * 工具产物（tool artifact）的**落盘布局与引用格式**（PRD-Luan-Work.md FR-20 的产物清单要用）。
 *
 * 为什么这几行要住在 `@luan/shared`：同一份约定有**两个进程**要遵守——
 * 1. **写**：Agent 运行时（CLI）的 store 往 `<data>/cli/artifacts/<sessionId>/<toolCallId>-<artifactId><ext>` 写；
 * 2. **列**：窗口 Host 想给画布一份"这个会话有哪些图"，只能按同一份布局去读目录。
 *
 * 各写一份的漂移形态非常隐蔽：写的地方改了分隔符，读的地方就**静默列不出东西**
 *（空清单看起来和"还没生成过"一模一样）。所以目录名、文件名解析、uri 构造三者收在这里。
 */

/** 单次列出的硬上限：清单是给人看的，不是备份工具。 */
export const TOOL_ARTIFACT_LIST_MAX = 200;

/** artifactId 的形状：写入方用 `tool-result-${randomUUID()}` 生成。 */
const ARTIFACT_ID_SOURCE = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ARTIFACT_FILE_NAME_PATTERN = new RegExp(
  `(tool-result-${ARTIFACT_ID_SOURCE})(?:\\.[a-z0-9]+)?$`,
  "iu",
);
const ARTIFACT_ID_PATTERN = new RegExp(`^tool-result-${ARTIFACT_ID_SOURCE}$`, "iu");

/** 目录/文件名片段的白名单化；与写入方**同一套**（否则读方拼出来的目录名对不上）。 */
export function sanitizeToolArtifactPathSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "unknown";
}

/** 某会话的产物目录：`<rootDir>/<sanitized sessionId>`。 */
export function resolveToolArtifactSessionDir(rootDir: string, sessionId: string): string {
  const separator = rootDir.includes("\\") ? "\\" : "/";
  const trimmedRoot = rootDir.replace(/[\\/]+$/u, "");
  return `${trimmedRoot}${separator}${sanitizeToolArtifactPathSegment(sessionId)}`;
}

/**
 * 从产物文件名取回 artifactId。
 *
 * 写入时是 `${toolCallId}-${artifactId}${extension}`，而 artifactId 自己形如 `tool-result-<uuid>`、
 * toolCallId 里也可能含 `-`——所以**从右往左**取最后那一段完整的 `tool-result-<uuid>`，
 * 而不是 split("-") 取第几段（那种写法会在 toolCallId 带横线时崩掉）。
 */
export function parseToolArtifactFileName(fileName: string): string | null {
  const match = ARTIFACT_FILE_NAME_PATTERN.exec(fileName);
  return match?.[1] ?? null;
}

/** 引用格式：`luan-artifact://<sessionId>/<artifactId>`（会话作用域，读取方按它回读字节）。 */
export function buildToolArtifactUri(sessionId: string, artifactId: string): string {
  return `luan-artifact://${encodeURIComponent(sessionId)}/${encodeURIComponent(artifactId)}`;
}

/** 校验一个 id 是不是产物 id（读方拿到外部输入时用它挡住路径与垃圾）。 */
export function isToolArtifactId(value: string): boolean {
  return ARTIFACT_ID_PATTERN.test(value);
}

/**
 * 清单里的一条（**渲染层要的字段**）：不含磁盘路径——界面不需要、也不该知道 Host 的绝对路径。
 * CLI 侧那份带 path 的类型留在 contracts 里给它自己用。
 */
export interface ToolArtifactListItem {
  id: string;
  /**
   * 产出它的会话（Agent 的 `sess_…`，也是 UI 侧 `taskId`）。
   *
   * 必须带上：清单是**跨会话**聚合的（一个 workspace 下的所有会话），而画布的「跳回原会话」
   *（FR-20.29）只有 uri 里的 id 是不够的——渲染层不该去拆 uri。
   */
  sessionId: string;
  uri: string;
  bytes: number;
  contentType: string;
  /** 文件 mtime（epoch 毫秒）；列表按它新→旧。 */
  mtimeMs: number;
}
