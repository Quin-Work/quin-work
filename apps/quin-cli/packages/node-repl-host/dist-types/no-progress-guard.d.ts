import type { CallToolResult } from "@modelcontextprotocol/server";
import type { NodeReplRequestMeta } from "@quin/core/repl";
export type NoProgressHintKind = "same_call" | "no_progress" | "call_volume";
export interface NoProgressHint {
    kind: NoProgressHintKind;
    count: number;
    text: string;
}
export interface NoProgressGuard {
    observe(input: {
        requestMeta: NodeReplRequestMeta;
        code: string;
        result: CallToolResult;
    }): NoProgressHint | undefined;
}
/**
 * js 永不因「没有进展」而失败，弱模型会在一个 turn 内反复调用直到额度耗尽；core 的重复调用提醒按完整
 * input 计签名，模型改一个字符就重置。这里补上「结果没变」这个维度。文案只授权结束、不要求换做法：
 * 现场模型已在反复写「本轮结束」，换做法式文案只会把它推回去继续调用。
 */
export declare function createNoProgressGuard(): NoProgressGuard;
//# sourceMappingURL=no-progress-guard.d.ts.map