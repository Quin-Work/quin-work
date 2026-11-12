import {
  expandCustomCommandPrompt,
  type ExecutionPort,
  type SessionId,
  type TraceContext,
} from "@quin/contracts";
import {
  loadQuinCustomCommand,
  type ListQuinCustomCommandsOptions,
} from "./custom-commands.js";
import { isReservedQuinSlashCommandName } from "./slash-command-surface.js";

const CUSTOM_COMMAND_NOT_FOUND_PATTERN = /not found/i;
const PROMPT_CUSTOM_COMMAND_PATTERN = /^\/([^\s]+)(?:\s+([\s\S]*))?$/;

export interface ResolveQuinCustomCommandPromptOptions extends ListQuinCustomCommandsOptions {
  /** 已不再使用：`!` 块改为交给模型执行，解析阶段不碰执行面。保留字段兼容既有调用方。 */
  executionPort?: ExecutionPort;
  sessionId?: SessionId;
  signal?: AbortSignal;
  traceContext?: TraceContext;
}

export async function resolveQuinCustomCommandPrompt(
  input: string,
  options: ResolveQuinCustomCommandPromptOptions = {},
): Promise<string | undefined> {
  const invocation = parsePromptCustomCommandInvocation(input);
  // 保留名（含内置 `workflow`）在这里直接返回 undefined，与「命令不存在」同形：内置命令由
  // builtin-prompt-command.ts 先行展开，这里拒绝的是借同名自定义命令绕过内置语义（或灰度门）的路径。
  if (!invocation || isReservedQuinSlashCommandName(invocation.name)) {
    return undefined;
  }

  try {
    const command = await loadQuinCustomCommand({
      ...options,
      name: invocation.name,
    });
    // `!` 块由 contracts 在解析期改写成「来源说明 + bash 代码块」交给模型，
    // 不再于解析阶段直接执行 shell：真正执行发生在 Bash 工具调用，走完整权限链（Plan 闸门 /
    // allow-deny-ask / hooks / 审批卡），用户看得到也批得了。
    return expandCustomCommandPrompt({
      args: invocation.args,
      command,
    }).prompt;
  } catch (error) {
    if (error instanceof Error && CUSTOM_COMMAND_NOT_FOUND_PATTERN.test(error.message)) {
      return undefined;
    }
    throw error;
  }
}

function parsePromptCustomCommandInvocation(input: string): { args: string; name: string } | null {
  const match = PROMPT_CUSTOM_COMMAND_PATTERN.exec(input.trim());
  if (!match?.[1]) {
    return null;
  }
  return {
    args: match[2]?.trim() ?? "",
    name: match[1].toLowerCase(),
  };
}
