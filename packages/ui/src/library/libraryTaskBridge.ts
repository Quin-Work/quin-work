/**
 * 资料库 → 新任务的「固定修订加入」（对齐 WorkBuddy：选择资料后以固定修订加入新对话）。
 *
 * 走 canvasContext 同款事件总线模式：面板只 dispatch（带 preventDefault ack），
 * 真正的快照 + 建任务在 App 层监听器里做——那里同时拿得到 LibraryService 与
 * onCreateTask，避免往副面板再钻一条 props 链。
 *
 * 固定修订语义：加入前先 snapshotRevision（内容 sha256 落盘，不可变），任务里放的是
 * 修订文本的拷贝；之后对条目的编辑/删除不影响已发送内容（SPEC「固定修订」）。
 */

export const LIBRARY_ADD_TO_TASK_EVENT = "quin:library-add-to-task";


export interface LibraryAddToTaskPayload {
  readonly entryId: string;
  /** 条目或文件夹：文件夹会在消费端递归收集其子树的全部条目。 */
  readonly kind: "item" | "folder";
  readonly name: string;
}

export function dispatchLibraryAddToTask(payload: LibraryAddToTaskPayload): boolean {
  if (typeof window === "undefined") return false;
  const event = new CustomEvent(LIBRARY_ADD_TO_TASK_EVENT, {
    cancelable: true,
    detail: payload,
  });
  return !window.dispatchEvent(event);
}

/** AI 编辑：把文档选区 + 用户指令发送到新任务。 */
export const LIBRARY_AI_EDIT_EVENT = "quin:library-ai-edit";

export interface LibraryAiEditPayload {
  readonly entryId: string;
  readonly name: string;
  readonly selection: string;
  readonly instruction: string;
}

export function dispatchLibraryAiEdit(payload: LibraryAiEditPayload): boolean {
  if (typeof window === "undefined") return false;
  const event = new CustomEvent(LIBRARY_AI_EDIT_EVENT, {
    cancelable: true,
    detail: payload,
  });
  return !window.dispatchEvent(event);
}

/** AI 编辑任务 initialPrompt：文档名 + 指令 + 原文选区。 */
export function buildLibraryAiEditPrompt(input: LibraryAiEditPayload): string {
  return [
    `请编辑资料库文档「${input.name}」中的以下选区。`,
    `编辑要求：${input.instruction.trim() || "请润色并保持原意。"}`,
    "请直接给出修改后的文本，并在末尾用简短要点说明改动。",
    "",
    "<library-selection>",
    input.selection,
    "</library-selection>",
  ].join("\n");
}

/** 「一键可视化」：以固定修订为材料创建任务，由 Agent 产出图表/信息图。 */
export const LIBRARY_VISUALIZE_EVENT = "quin:library-visualize";

export interface LibraryVisualizePayload {
  readonly entryId: string;
  readonly name: string;
}

export function dispatchLibraryVisualize(payload: LibraryVisualizePayload): boolean {
  if (typeof window === "undefined") return false;
  const event = new CustomEvent(LIBRARY_VISUALIZE_EVENT, {
    cancelable: true,
    detail: payload,
  });
  return !window.dispatchEvent(event);
}

/**
 * 多选「添加到任务」：所有条目合成一个任务，而不是每条各建一个任务。
 * App 侧收集全部条目并逐条固化修订后，用 `buildLibraryFolderPrompt` 组装一份 prompt。
 */
export const LIBRARY_BATCH_ADD_TO_TASK_EVENT = "quin:library-batch-add-to-task";

export interface LibraryBatchAddToTaskEntry {
  readonly entryId: string;
  readonly name: string;
}

export interface LibraryBatchAddToTaskPayload {
  readonly entries: readonly LibraryBatchAddToTaskEntry[];
}

export function dispatchLibraryBatchAddToTask(
  payload: LibraryBatchAddToTaskPayload,
): boolean {
  if (typeof window === "undefined") return false;
  const event = new CustomEvent(LIBRARY_BATCH_ADD_TO_TASK_EVENT, {
    cancelable: true,
    detail: payload,
  });
  return !window.dispatchEvent(event);
}

/** 修订文本进入 prompt 的长度上限：超出截断并显式标注，保护模型上下文预算。 */
const LIBRARY_PROMPT_TEXT_MAX_CHARS = 24_000;

export interface LibraryRevisionSection {
  readonly name: string;
  readonly revisionId: string;
  readonly text: string;
}

function revisionSection(entry: LibraryRevisionSection): string {
  let text = entry.text;
  let truncatedNote = "";
  if (text.length > LIBRARY_PROMPT_TEXT_MAX_CHARS) {
    text = text.slice(0, LIBRARY_PROMPT_TEXT_MAX_CHARS);
    truncatedNote = "\n（内容过长，已截断）";
  }
  return [
    `<library-revision item="${entry.name}" revision="${entry.revisionId}">`,
    text,
    "</library-revision>",
    truncatedNote,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

/** 单条目 → 新任务 initialPrompt。纯函数，便于逐字断言。 */
export function buildLibraryRevisionPrompt(input: {
  name: string;
  revisionId: string;
  text: string;
}): string {
  return [
    `以下是资料库条目「${input.name}」的固定修订内容（修订号 ${input.revisionId}）。`,
    "请把它作为本次任务的基础材料；后续对该资料的编辑不会影响这份内容。",
    "",
    revisionSection(input),
  ].join("\n");
}

/** 一键可视化 → 新任务 initialPrompt：要求 Agent 基于固定修订输出可视化结果。 */
export function buildLibraryVisualizePrompt(input: {
  name: string;
  revisionId: string;
  text: string;
}): string {
  return [
    `请基于资料库条目「${input.name}」（修订号 ${input.revisionId}）做一次「一键可视化」。`,
    "提炼关键结构、数据与关系，输出一份清晰的可视化结果：优先使用 Markdown + Mermaid 图表；",
    "如果内容更适合网页展示，也可以生成单文件 HTML。请保留原始数据口径，不要编造内容。",
    "",
    revisionSection(input),
  ].join("\n");
}

/** 文件夹 → 新任务 initialPrompt：子树全部条目各固化为修订后按小节拼接。 */
export function buildLibraryFolderPrompt(input: {
  folderName: string;
  sections: readonly LibraryRevisionSection[];
}): string {
  return [
    `以下是资料库文件夹「${input.folderName}」中 ${input.sections.length} 份资料的固定修订内容。`,
    "请把它们作为本次任务的基础材料；后续对资料的编辑不会影响这些内容。",
    "",
    ...input.sections.map(revisionSection),
  ].join("\n\n");
}

/**
 * 多选条目 → 新任务 initialPrompt：所有选中条目合成一份 prompt，
 * 消费端据此只创建一个任务。
 */
export function buildLibraryBatchPrompt(
  sections: readonly LibraryRevisionSection[],
): string {
  return buildLibraryFolderPrompt({ folderName: "已选资料", sections });
}

/** 批量加入任务所需的最小资料库能力（便于单测注入 mock）。 */
export interface LibraryBatchSnapshotService {
  snapshotRevision(input: { itemId: string }): Promise<{
    revisionId: string;
    text: string;
  }>;
}

/**
 * 批量「添加到任务」的完整消费逻辑：逐条固化修订 → 合成一份 prompt → 回调一次。
 *
 * 抽成独立函数是为了脱离 App 整树验证「多个条目只创建一个任务」。
 * 任一条目快照失败时异常上抛，由调用方记录日志；回调不会发生。
 */
export async function createTaskFromLibraryBatch(input: {
  entries: readonly LibraryBatchAddToTaskEntry[];
  library: LibraryBatchSnapshotService;
  onCreateTask(initialPrompt: string): void;
}): Promise<boolean> {
  if (input.entries.length === 0) return false;
  const sections: LibraryRevisionSection[] = [];
  for (const entry of input.entries) {
    const { revisionId, text } = await input.library.snapshotRevision({
      itemId: entry.entryId,
    });
    sections.push({ name: entry.name, revisionId, text });
  }
  if (sections.length === 0) return false;
  input.onCreateTask(buildLibraryBatchPrompt(sections));
  return true;
}
