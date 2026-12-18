import {
  parseSelectionSideSlashCommand as parseSharedSelectionSideSlashCommand,
  parseV4VisibleSlashCommand as parseSharedV4VisibleSlashCommand,
  type SelectionSideSlashCommand,
  type SelectionSideSlashCommandParseOptions,
  type V4VisibleSlashCommand as SharedV4VisibleSlashCommand,
  type V4VisibleSlashCommandParseOptions,
} from "@quin/shared/quin-protocol-v4";

export type { SelectionSideSlashCommand, SelectionSideSlashCommandParseOptions };
export type { V4VisibleSlashCommandParseOptions };

/** `/plan` 是 Quin 自己的 composer 快捷方式，不属于共享的 slash 命令表。 */
export type V4VisibleSlashCommand =
  | SharedV4VisibleSlashCommand
  | {
      kind: "planShortcut";
      task: string;
      displayText: string;
    }
  | {
      kind: "unsupportedPlanShortcut";
      task: string;
      displayText: string;
    };

const GOAL_COMMAND_RE = /^\/(?:goal|target)(?:\s|$)/i;

/**
 * 与共享解析器同语义，额外消费 Quin 的 `/plan` 快捷键；`/plan` 的附件/context
 * 由调用方拒绝（展示为 unsupported），不能退化成普通文本发送。
 */
export function parseV4VisibleSlashCommand(
  content: string,
  attachments: readonly unknown[] = [],
  options: V4VisibleSlashCommandParseOptions = {},
): V4VisibleSlashCommand | null {
  const displayText = content.trim();
  if (!displayText.startsWith("/")) return null;
  const match = /^\/([^\s]+)(?:\s+([\s\S]*))?$/.exec(displayText);
  if (!match) return null;
  if ((match[1] ?? "").toLowerCase() === "plan") {
    const task = match[2]?.trim() ?? "";
    return {
      kind:
        attachments.length > 0 || (options.contextAttachmentCount ?? 0) > 0
          ? "unsupportedPlanShortcut"
          : "planShortcut",
      task,
      displayText,
    };
  }
  return parseSharedV4VisibleSlashCommand(content, attachments, options);
}

export function parseSelectionSideSlashCommand(
  content: string,
  attachments: readonly unknown[] = [],
  options: SelectionSideSlashCommandParseOptions = {},
): SelectionSideSlashCommand | null {
  return parseSharedSelectionSideSlashCommand(content, attachments, options);
}

/**
 * 编辑/重发时的「新输入」解析：先看 Quin 的 `/plan`，再按发送路径的顺序消费
 * 选择副会话与共享 slash 命令，最后才落到纯文本。
 */
export function resolveConversationSubmission(
  text: string,
  attachments: readonly unknown[] = [],
  options: SelectionSideSlashCommandParseOptions = {},
):
  | V4VisibleSlashCommand
  | { kind: "sendText"; text: string }
  | (SelectionSideSlashCommand & { kind: "createSelectionSideSession" }) {
  const visible = parseV4VisibleSlashCommand(text, attachments, options);
  if (visible && (visible.kind === "planShortcut" || visible.kind === "unsupportedPlanShortcut")) {
    return visible;
  }
  const side = options.enabledCommandNames?.length
    ? parseSelectionSideSlashCommand(text, attachments, options)
    : null;
  if (side) return { kind: "createSelectionSideSession", ...side };
  return visible ?? { kind: "sendText", text };
}

export function v4QueuedCommandText(kind: "sendText" | "sendGoalCommand", text: string): string {
  if (kind !== "sendGoalCommand") return text;
  const trimmed = text.trim();
  if (!trimmed) return text;
  return GOAL_COMMAND_RE.test(trimmed) ? text : `/goal ${trimmed}`;
}

export function extractV4GoalObjective(text: string): string {
  const parsed = parseV4VisibleSlashCommand(v4QueuedCommandText("sendGoalCommand", text));
  return parsed?.kind === "sendGoalCommand" ? parsed.objective : text.trim();
}
