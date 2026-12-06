/**
 * mcp-runtime 模块清单（architecture-governance managed 模块）。
 * 层：core。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 *
 * 只声明真实的代码依赖 `quin-cli`：`@quin/contracts` 的端口与日志类型、`mcp/name.js` 的
 * 工具名投影、`mcp/index.js` 的 `McpToolResolution` 都在这个未治理模块里。
 * 反过来 quin-cli 的 runtime 通过本模块公开面读会话，形成的是**单向**依赖：
 * 检查器的环检测跳过指向未治理模块的边，两者不构成环。
 */
export const mcpRuntimeModule = {
  id: "mcp-runtime",
  requires: ["quin-cli"],
  provides: ["mcp-runtime"],
  publicEntrypoints: ["contract.ts", "session.ts"],
} as const;
