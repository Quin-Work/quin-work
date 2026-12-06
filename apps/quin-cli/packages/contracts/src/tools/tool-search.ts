import { z } from "zod";
import { toToolJsonSchema } from "./json-schema.js";

export const TOOL_SEARCH_NAME = "ToolSearch";
// native 由 provider 执行、沿用 canonical 名；local 由本地 handler 执行，必须换名，
// 否则同一会话在 native/local 之间切换时，历史与请求里的同名工具会撞车。
export const LOCAL_TOOL_SEARCH_NAME = "LocalToolSearch";
export const ToolSearchModeSchema = z.enum(["auto", "native", "local", "off"]);
export type ToolSearchMode = z.infer<typeof ToolSearchModeSchema>;
export type ResolvedToolSearchMode = Exclude<ToolSearchMode, "auto">;
/** 本次请求中控制入口对模型可见的名称；off 不是合法入参，调用方需先排除。 */
export function toolSearchNameForMode(mode: ResolvedToolSearchMode): string {
  return mode === "local" ? LOCAL_TOOL_SEARCH_NAME : TOOL_SEARCH_NAME;
}
/** 历史里的调用名可能来自另一种模式，判定时必须两个名称都认。 */
export function isToolSearchName(name: string | undefined): boolean {
  return name === TOOL_SEARCH_NAME || name === LOCAL_TOOL_SEARCH_NAME;
}
export const TOOL_SEARCH_DEFAULT_RESULTS = 5;
export const TOOL_SEARCH_BETA = "advanced-tool-use-2025-11-20";
export const ToolSearchAnnouncementSchema = z
  .object({
    addedNames: z.array(z.string().min(1)),
    removedNames: z.array(z.string().min(1)),
    readdedNames: z.array(z.string().min(1)),
  })
  .strict()
  .refine((delta) => delta.readdedNames.every((name) => delta.addedNames.includes(name)), {
    message: "Readded tool names must be included in addedNames",
  });
export const ToolReferenceContentSchema = z
  .object({
    type: z.literal("tool_reference"),
    toolName: z.string().min(1),
  })
  .strict();
export type ModelToolReferenceContentBlock = z.infer<typeof ToolReferenceContentSchema>;
export const PersistedToolSearchContentSchema = z
  .array(
    z.union([
      z.object({ type: z.literal("text"), text: z.string() }).strict(),
      ToolReferenceContentSchema,
    ]),
  )
  .min(1);
export const ToolSearchInputSchema = z.object({
  query: z
    .string()
    .describe(
      'Query to find deferred tools. Use "select:<tool_name>" for direct selection, or keywords to search.',
    ),
  max_results: z
    .number()
    .optional()
    .default(TOOL_SEARCH_DEFAULT_RESULTS)
    .describe("Maximum number of results to return (default: 5)"),
});
/** 单个 MCP server 的连接失败诊断（已脱敏）。 */
export const ToolSearchMcpFailureSchema = z.object({
  name: z.string(),
  errorCode: z.string().optional(),
  error: z.string().optional(),
});
/** 本 step 的 MCP 状态：谁在连、谁要授权、谁失败了。 */
export const ToolSearchMcpStateSchema = z.object({
  pending: z.array(z.string()),
  /** 需要用户授权后才能使用的 server；缺席等同空列表。 */
  needsAuth: z.array(z.string()).optional(),
  failed: z.array(ToolSearchMcpFailureSchema),
});
export type ToolSearchMcpState = z.infer<typeof ToolSearchMcpStateSchema>;
/**
 * 公告附带的 MCP 状态增量。
 *
 * 单独一个 metadata 键而不是塞进三数组公告：那个对象按严格 schema 校验，旧版本读到新键
 * 会丢掉整条公告事实；这里是宽松字段，未知键被忽略而不是让整条记录失效。
 */
export const ToolSearchMcpDeltaSchema = z.object({
  mcp: ToolSearchMcpStateSchema.optional(),
});
export type ToolSearchMcpDelta = z.infer<typeof ToolSearchMcpDeltaSchema>;
export const ToolSearchOutputSchema = z.object({
  matches: z.array(z.string()),
  query: z.string(),
  total_deferred_tools: z.number(),
  /** 只在没搜到匹配时给出：仍在连接的 server，模型可以再搜一次等它们连上。 */
  pending_mcp_servers: z.array(z.string()).optional(),
  /** 只在没搜到匹配时给出：配置了但连不上的 server（连接失败，不是没有这个能力）。 */
  failed_mcp_servers: z.array(ToolSearchMcpFailureSchema).optional(),
});
// max_results 带默认值，转换器视其为可选：模型可以不传，执行侧补默认值。
export const ToolSearchInputJsonSchema = toToolJsonSchema(ToolSearchInputSchema);
export const ToolSearchOutputJsonSchema = toToolJsonSchema(ToolSearchOutputSchema);
export interface ToolSearchCapability {
  readonly protocolSupported: boolean;
  readonly defaultEnabled: boolean;
}
export interface ToolSearchCandidate {
  readonly name: string;
  readonly aliases?: readonly string[];
  readonly mcp?: { readonly serverName: string; readonly toolName: string };
  readonly description?: string;
  readonly searchHint?: string;
  readonly deferred: boolean;
}
/** 执行期实时视图：目录与 MCP 状态都按**此刻**的会话重新投影，而不是请求开始时的快照。 */
export interface ToolSearchLiveView {
  readonly catalog: readonly ToolSearchCandidate[];
  readonly pending: readonly string[];
  readonly failed: ToolSearchMcpState["failed"];
}
export interface ToolSearchExecutionContext {
  readonly mode: ResolvedToolSearchMode;
  readonly enabled: boolean;
  readonly catalog: readonly ToolSearchCandidate[];
  readonly discovered: ReadonlySet<string>;
  /**
   * 重新读当前目录与 MCP 状态。搜索没命中时用它：等待与重搜都必须基于最新的目录，
   * 否则刚连上的 server 的工具仍然搜不到。
   */
  readonly readLatest?: () => ToolSearchLiveView;
  /** 等仍在连接的 server（只等已有启动任务，不发起连接）；超时由实现决定，不抛错。 */
  readonly waitForPending?: (
    servers: readonly string[],
    timeoutMs: number,
    signal?: AbortSignal,
  ) => Promise<void>;
}
