export class CliChatBotSessionBridge {
    options;
    states = new Map();
    constructor(options) {
        this.options = options;
    }
    async describe(scope) {
        const sessionId = this.options.sessions.read(scope);
        const state = this.states.get(scope);
        return {
            hasSession: sessionId !== null,
            ...(state?.lastError ? { lastError: state.lastError } : {}),
            running: state?.running === true,
            ...(sessionId ? { sessionId } : {}),
        };
    }
    async startNewSession(scope, initialPrompt) {
        // 先掐掉还在跑的那条：`/new` 的语义是"换一段对话"，让旧任务继续往同一个会话写会串味。
        this.abortCurrent(scope);
        this.options.sessions.clear(scope);
        if (initialPrompt && initialPrompt.trim().length > 0) {
            await this.ask(scope, initialPrompt);
        }
        return this.describe(scope);
    }
    async stopCurrent(scope) {
        const state = this.states.get(scope);
        if (state?.running !== true || !state.controller)
            return false;
        state.controller.abort();
        return true;
    }
    async ask(scope, text) {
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
        }
        finally {
            state.running = false;
            state.controller = undefined;
        }
    }
    stateOf(scope) {
        const existing = this.states.get(scope);
        if (existing)
            return existing;
        const created = { running: false };
        this.states.set(scope, created);
        return created;
    }
    abortCurrent(scope) {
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
export function parseCliPromptStream(lines) {
    let sessionId;
    let text = "";
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length === 0)
            continue;
        let parsed;
        try {
            parsed = JSON.parse(trimmed);
        }
        catch {
            continue;
        }
        if (typeof parsed !== "object" || parsed === null)
            continue;
        const record = parsed;
        if (typeof record.sessionId === "string" && record.sessionId.length > 0) {
            sessionId = record.sessionId;
        }
        if (record.type === "result") {
            const response = record.response;
            if (typeof response === "string")
                text = response;
        }
    }
    return { ...(sessionId ? { sessionId } : {}), text };
}
