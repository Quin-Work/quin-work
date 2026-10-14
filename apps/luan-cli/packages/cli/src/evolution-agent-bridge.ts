import type { GlobalOptions } from "@luan/shared-types";
import type { RunContext } from "@luan/shared-types";

/**
 * `--via-agent` 的默认实现：**让本机 Agent 用它自己的模型与凭据跑一轮**，把回答收成文本。
 *
 * 为什么不在这里自己搭模型调用：
 * - 凭据、provider 解析、重试、限流、代理、审计日志在 CLI 的 headless prompt 路径里**已经全部做好**，
 *   再搭一份必然漂移；
 * - 而且"用哪个模型"应当是用户的配置（他可能在用 Coding Plan 或本地模型），不该由这条命令另立一份。
 *
 * 这里只做两件小事：把 stdout 收进缓冲区、把一段提示词交给它跑。
 * 提示词与判定都不经手——判定仍走 `parseEvolutionProposalsResponse` 那一套校验。
 */

export interface CapturePromptTextInput {
  ctx: RunContext;
  deps: unknown;
  options: GlobalOptions;
  prompt: string;
}

/** 仅收集文本、不写终端的 stdout。 */
function createCapturingStdout(): { stream: NodeJS.WritableStream; text: () => string } {
  const chunks: string[] = [];
  const stream = {
    write: (chunk: string | Uint8Array) => {
      chunks.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf-8"));
      return true;
    },
  } as unknown as NodeJS.WritableStream;
  return { stream, text: () => chunks.join("") };
}

export async function capturePromptText(input: CapturePromptTextInput): Promise<string> {
  // 动态 import：这条路径会拉起整个 agent 运行时，只在真的用 `--via-agent` 时付这个代价。
  const { runPrompt } = await import("./prompt-command.js");
  const captured = createCapturingStdout();
  const ctx = { ...input.ctx, stdout: captured.stream } as RunContext;
  const exitCode = await runPrompt(
    ctx,
    input.prompt,
    [],
    input.options,
    input.deps as never,
    // version 由调用方透传（命令层已经知道），这里不需要额外探测。
    "",
    undefined,
    { continueSession: false },
    // 只读：生成提案不该顺手改工作区。写工具在这里被整体禁用。
    ["write", "edit", "bash", "notebookedit"],
  );
  if (exitCode !== 0) {
    throw new Error(`headless prompt 退出码 ${exitCode}`);
  }
  const text = captured.text().trim();
  if (text.length === 0) {
    throw new Error("headless prompt 没有返回任何内容");
  }
  return text;
}
