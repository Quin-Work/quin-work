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

/** 修订文本进入 prompt 的长度上限：超出截断并显式标注，保护模型上下文预算。 */
const LIBRARY_PROMPT_TEXT_MAX_CHARS = 24_000;

interface LibraryRevisionSection {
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
