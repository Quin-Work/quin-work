import type { ChatBotSessionBridge, ChatBotSessionStatus } from "@quin/chatbot";

/**
 * Bot 的会话桥实现（PRD-Quin-Work.md FR-16）——把 bot 消息接到 **CLI 自己的会话运行时**。
 *
 * 为什么走"子进程跑 CLI"这条线，而不是在进程内再起一个 App：
 * - 需求是"一个 scope 一段持久会话 + 复用同一套权限/工具/遥测"。把 App 在进程内再拼一遍，
 *   等于把 `prompt-command.ts` 里那套（provider registry、permission broker、事件订阅的单一写者、
 *   workflow 排水）复制第二份，两份早晚漂移；
 * - 子进程 + `--resume <sessionId>` 天然拿到会话连续性，且与用户手动 `quin -p` 的行为逐字一致；
 * - 代价是每条消息一次进程启动（秒级）。bottle neck 是模型调用，这点开销可接受；
 *   真到了要优化的时候，替换点就是本文件的 `runPrompt`（注入的）。
 *
 * 本文件只依赖注入的 `runPrompt`，因此全部行为都能在测试里用假实现跑。
 */

export interface CliPromptRunRequest {
  prompt: string;
  /** 已有会话则续用；缺省表示新会话。 */
  resumeSessionId?: string;
  /** 中止信号：`/stop` 与进程退出都走它。 */
  signal?: AbortSignal;
}

export interface CliPromptRunResult {
  sessionId?: string;
  text: string;
  /** 失败时的原因（进程非零退出的 stderr 摘要等）。 */
  error?: string;
}

export type CliPromptRunner = (request: CliPromptRunRequest) => Promise<CliPromptRunResult>;

export interface CliSessionBridgeOptions {
  runPrompt: CliPromptRunner;
  /** 会话 id 的持久化（重启后仍能续用同一段对话）。 */
  sessions: {
    read(scope: string): string | null;
    write(scope: string, sessionId: string): void;
    clear(scope: string): void;
  };
}

interface ScopeState {
  controller?: AbortController;
  lastError?: string;
  running: boolean;
}

export class CliChatBotSessionBridge implements ChatBotSessionBridge {
  private readonly states = new Map<string, ScopeState>();

  constructor(private readonly options: CliSessionBridgeOptions) {}

  async describe(scope: string): Promise<ChatBotSessionStatus> {
    const sessionId = this.options.sessions.read(scope);
    const state = this.states.get(scope);
    return {
      hasSession: sessionId !== null,
      ...(state?.lastError ? { lastError: state.lastError } : {}),
      running: state?.running === true,
      ...(sessionId ? { sessionId } : {}),
    };
  }

  async startNewSession(scope: string, initialPrompt?: string): Promise<ChatBotSessionStatus> {
    // 先掐掉还在跑的那条：`/new` 的语义是"换一段对话"，让旧任务继续往同一个会话写会串味。
    this.abortCurrent(scope);
    this.options.sessions.clear(scope);
    if (initialPrompt && initialPrompt.trim().length > 0) {
      await this.ask(scope, initialPrompt);
    }
    return this.describe(scope);
  }

  async stopCurrent(scope: string): Promise<boolean> {
    const state = this.states.get(scope);
    if (state?.running !== true || !state.controller) return false;
    state.controller.abort();
    return true;
  }

  async ask(scope: string, text: string): Promise<{ sessionId?: string; text: string }> {
    const state = this.stateOf(scope);
    if (state.running) {
      // 同一段会话不允许两条并发提问：后一条会读到前一条的半截上下文。
      throw new Error("这段会话已有任务在运行，可先 /stop 再试");
    }
    const controller = new AbortController();
    state.controller = controller;
    state.running = true;
    state.lastError = undefined;
    try {
      const resumeSessionId = this.options.sessions.read(scope);
      const result = await this.options.runPrompt({
        prompt: text,
        ...(resumeSessionId ? { resumeSessionId } : {}),
        signal: controller.signal,
      });
      if (result.error) {
        state.lastError = result.error;
        throw new Error(result.error);
      }
      if (result.sessionId) {
        // 记下会话 id：下一条消息就能续在同一段对话里。
        this.options.sessions.write(scope, result.sessionId);
      }
      return {
        ...(result.sessionId ? { sessionId: result.sessionId } : {}),
        text: result.text,
      };
    } finally {
      state.running = false;
      state.controller = undefined;
    }
  }

  private stateOf(scope: string): ScopeState {
    const existing = this.states.get(scope);
    if (existing) return existing;
    const created: ScopeState = { running: false };
    this.states.set(scope, created);
    return created;
  }

  private abortCurrent(scope: string): void {
    const state = this.states.get(scope);
    state?.controller?.abort();
  }
}

/**
 * 从 CLI 的 stream-json 输出里取出会话 id 与最终回复。
 *
 * 只有一个规则：**取最后一条 `result` 行**。`prompt-command.ts` 里已经写明"response 取最后一个回合的文本"
 * （工作流结算后的总结才是答案），所以在 bot 这边也必须按同一语义取值，否则长任务的回答会半截。
 */
export function parseCliPromptStream(lines: readonly string[]): {
  sessionId?: string;
  text: string;
} {
  let sessionId: string | undefined;
  let text = "";
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (typeof parsed !== "object" || parsed === null) continue;
    const record = parsed as Record<string, unknown>;
    if (typeof record.sessionId === "string" && record.sessionId.length > 0) {
      sessionId = record.sessionId;
    }
    if (record.type === "result") {
      const response = record.response;
      if (typeof response === "string") text = response;
    }
  }
  return { ...(sessionId ? { sessionId } : {}), text };
}
