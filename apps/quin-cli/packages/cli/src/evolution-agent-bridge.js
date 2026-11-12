/** 仅收集文本、不写终端的 stdout。 */
function createCapturingStdout() {
    const chunks = [];
    const stream = {
        write: (chunk) => {
            chunks.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf-8"));
            return true;
        },
    };
    return { stream, text: () => chunks.join("") };
}
export async function capturePromptText(input) {
    // 动态 import：这条路径会拉起整个 agent 运行时，只在真的用 `--via-agent` 时付这个代价。
    const { runPrompt } = await import("./prompt-command.js");
    const captured = createCapturingStdout();
    const ctx = { ...input.ctx, stdout: captured.stream };
    const exitCode = await runPrompt(ctx, input.prompt, [], input.options, input.deps, 
    // version 由调用方透传（命令层已经知道），这里不需要额外探测。
    "", undefined, { continueSession: false }, 
    // 只读：生成提案不该顺手改工作区。写工具在这里被整体禁用。
    ["write", "edit", "bash", "notebookedit"]);
    if (exitCode !== 0) {
        throw new Error(`headless prompt 退出码 ${exitCode}`);
    }
    const text = captured.text().trim();
    if (text.length === 0) {
        throw new Error("headless prompt 没有返回任何内容");
    }
    return text;
}
