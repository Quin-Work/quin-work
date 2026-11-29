/* 工作区 MCP 声明的审核读模型。
   放在 shared 是因为它有多个消费者且分属不同包：
   - `apps/quin-cli/packages/bootstrap` 的 workspace-mcp-trust 生成它；
   - 状态投影（`McpServerStatus` 之外的 workspaceTrust 视图）与后续 UI 面板读取它。
   两侧必须同源，否则「摘要」字段的口径会漂移，UI 拿着旧形状去 decide 会撞上
   `workspace_mcp_declaration_changed`。 */

import { z } from "zod";

const nonEmptyString = z.string().min(1);

/**
 * 一条工作区 MCP 声明的审核视图。
 *
 * 只包含摘要、来源与脱敏声明，**不含**凭证：`display` 由调用方负责脱敏，
 * 结构上不提供 env/header 的取值字段。
 */
export const workspaceMcpTrustReviewSchema = z
  .object({
    /** sha256(声明内容)，精确比对；摘要不符即视为另一条声明。 */
    declarationDigest: z.string().regex(/^[a-f0-9]{64}$/u),
    /** 声明来自哪些配置文件（工作区配置或 `.quin/mcp.json`）。 */
    sourcePaths: z.array(nonEmptyString),
    /** 脱敏后的可展示声明（stdout 形态，含 env/header 的键名而非取值）。 */
    display: z.string(),
    /** 当前摘要是否已有持久授权。 */
    trusted: z.boolean(),
    /** 声明里是否启用了该 server（`enabled !== false`）。 */
    configuredEnabled: z.boolean(),
    transport: z.enum(["stdio", "http", "sse"]),
  })
  .strict();

export type WorkspaceMcpTrustReview = z.infer<typeof workspaceMcpTrustReviewSchema>;
