/**
 * mcp-runtime 对外契约：一个会话对 MCP 配置、连接与工具目录的唯一持有面。
 *
 * 实现落在 `session.ts`；runtime（`quin-cli` 模块）与借用端口只依赖这里列出的符号：
 * - `classifyServer` 是**唯一**的可用性判定，目录、状态事实与执行准入都读它；
 * - `mcpUnavailableReason` 是每种状态对应的固定原因文本；
 * - `McpSession` 是 `createMcpSession()` 的返回面（配置与 reconcile 只有一个所有者）。
 */
export {
  classifyServer,
  createMcpSession,
  mcpUnavailableReason,
  type McpServerClass,
  type McpSession,
  type McpSessionView,
} from "./session.js";
/** 执行期晚绑定的返回面：要么是 live 定义与复查入口，要么是一条不可用原因。 */
export type { McpToolResolution, ResolvedMcpTool } from "../index.js";
