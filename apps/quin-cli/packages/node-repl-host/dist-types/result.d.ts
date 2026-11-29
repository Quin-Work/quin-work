import { type NodeReplRunResult } from "@quin/core/repl";
import type { CallToolResult } from "@modelcontextprotocol/server";
import type { NodeReplCallFacts } from "./call-ledger/contract.js";
/**
 * 组装 MCP 工具结果。run 来自 Worker 的结果消息，cell 能冒充它，所以只当作内容；
 * 可信 key 只取主线程账本记下的 facts（调用账本「结果组装」）。
 */
export declare function toMcpRunResult(run: NodeReplRunResult, facts?: NodeReplCallFacts): CallToolResult;
//# sourceMappingURL=result.d.ts.map