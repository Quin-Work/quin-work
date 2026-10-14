/**
 * 画布 → 会话的「加入对话上下文」（PRD-Luan-Work.md FR-20.27 / FR-20.24 的批量那一项）。
 *
 * 走的是一条**已有的**管线：像"粘贴文本"那样，把引用落成一个临时文本附件
 * （`platform.createTempTextAttachment` → `addPreparedAttachments`）。这样做的理由：
 *
 * - **每种产物都能用**：图片 / 视频 / HTML / 表格 / 看板在这里都是"一个带句柄的引用"。
 *   反过来，把字节塞进附件会遇到 32 MiB 那条上限（一段生成视频就超了），
 *   而对话另一侧的 agent 本来就有读文件与读产物的工具——它要的是**句柄**，不是副本。
 * - **不与会话分享抢同一条路**：附件上传那条链要处理换代重传、暂存、远端暂存等状态，
 *   引用不需要那些。
 *
 * 引用文本刻意写成**人读得懂、机器也好抓**的形状：每行一条，标题 + 种类 + 句柄，
 * 句柄优先用工作区路径（agent 能直接读），其次用产物 uri（agent 走附件读链路）。
 */

export const CANVAS_ADD_TO_CHAT_EVENT = "luan:canvas-add-to-chat";

export interface CanvasContextItem {
  /** 条目在画布上的标题（用户看到的名字，可能被重命名过）。 */
  readonly title: string;
  /** 种类的人类可读名（i18n 由调用方给：例如"图片"/"HTML"）。 */
  readonly kindLabel: string;
  /** 工作区内的绝对路径（有就用它）。 */
  readonly path?: string;
  /** 产物 uri（`luan-artifact://…`）。 */
  readonly uri?: string;
}

export interface CanvasAddToChatPayload {
  readonly items: readonly CanvasContextItem[];
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
}

/** 引用文本的构造：纯函数，用例逐字断言它的形状。 */
export function buildCanvasContextText(items: readonly CanvasContextItem[]): string {
  if (items.length === 0) return "";
  const lines = items.map((item) => {
    const handle = item.path?.trim()
      ? item.path.trim()
      : (item.uri?.trim() ?? "");
    return `- ${item.title}（${item.kindLabel}）\n  ${handle}`;
  });
  return [`Canvas references (${items.length}):`, ...lines].join("\n");
}

/** 能从画布进上下文的条目：至少有路径或 uri 之一。 */
export function toCanvasContextItems(
  items: readonly {
    readonly source?:
      | {
          readonly kindLabel: string;
          readonly path?: string | undefined;
          readonly uri?: string | undefined;
        }
      | undefined;
    readonly title: string;
  }[],
): readonly CanvasContextItem[] {
  return items
    .map((item) => ({
      kindLabel: item.source?.kindLabel ?? "",
      title: item.title,
      ...(item.source?.path?.trim() ? { path: item.source.path.trim() } : {}),
      ...(item.source?.uri?.trim() ? { uri: item.source.uri.trim() } : {}),
    }))
    .filter((item) => item.path !== undefined || item.uri !== undefined);
}

function isCanvasContextItem(value: unknown): value is CanvasContextItem {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate["title"] === "string" &&
    typeof candidate["kindLabel"] === "string" &&
    (typeof candidate["path"] === "string" || typeof candidate["uri"] === "string")
  );
}

export function isCanvasAddToChatPayload(value: unknown): value is CanvasAddToChatPayload {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate["workspacePath"] !== "string") return false;
  if (candidate["workspaceIdentity"] !== undefined && typeof candidate["workspaceIdentity"] !== "string") {
    return false;
  }
  const items = candidate["items"];
  return Array.isArray(items) && items.length > 0 && items.every(isCanvasContextItem);
}

export function isCanvasAddToChatEvent(event: Event): event is CustomEvent<CanvasAddToChatPayload> {
  return (
    event.type === CANVAS_ADD_TO_CHAT_EVENT &&
    typeof CustomEvent !== "undefined" &&
    event instanceof CustomEvent &&
    isCanvasAddToChatPayload(event.detail)
  );
}

/** 与白板那条一致：`preventDefault` 表示"有人接下了"，调用方据此给反馈。 */
export function dispatchCanvasAddToChat(payload: CanvasAddToChatPayload): boolean {
  if (typeof window === "undefined") return false;
  const event = new CustomEvent(CANVAS_ADD_TO_CHAT_EVENT, { cancelable: true, detail: payload });
  return !window.dispatchEvent(event);
}

/**
 * 只把事件送给**同一个工作区**的 composer。
 *
 * 为什么必须有这一层：侧板会常驻多个工作区的画布与会话，一次引用若被别的工作区的 composer
 * 接下，附件就进了一个用户看不见的草稿——白板那条同样有这道闸。
 */
export function matchesCanvasWorkspace(
  payload: Pick<CanvasAddToChatPayload, "workspaceIdentity" | "workspacePath">,
  target: { readonly workspaceIdentity?: string | undefined; readonly workspacePath: string },
): boolean {
  return (
    payload.workspacePath === target.workspacePath &&
    (payload.workspaceIdentity ?? "") === (target.workspaceIdentity ?? "")
  );
}
