// ============================================================
// Tools Index - Core tool definitions
// ============================================================

// Re-export all tool types
export * from "./contract.js";
export * from "./json-schema.js";
export * from "./read.js";
export * from "./write.js";
export * from "./edit.js";
export * from "./apply-patch.js";
export * from "./bash.js";
export * from "./node-repl.js";
export * from "./glob.js";
export * from "./grep.js";
export * from "./webfetch.js";
export * from "./agent.js";
export * from "./skill.js";
export * from "./todo.js";
export * from "./automation.js";
export * from "./off-peak.js";
export * from "./target.js";
export * from "./plan-mode.js";
export * from "./ask-user-question.js";
export * from "./send-message.js";
export * from "./respond-to-coordinator.js";
export * from "./task-output.js";
export * from "./task-stop.js";
// ReadSessionContext 已于 2026-11-24 删除：话题资源改由 core 内部的 ReadTopicResource
// 承担（core/src/tool/topic-resource/contract.ts），其契约不再进公共 contracts 面。
export * from "./submit-result.js";
export * from "./websearch.js";
export * from "./workflow.js";
export * from "./create-workflow.js";
// 修订入口：名字常量被 core 的
// 分派、权限服务的 owner 规则、bootstrap 的 actor 禁用名单与 TUI/headless 旁路读走。
export * from "./amend-workflow.js";
export * from "./workflow-settings.js";
export * from "./saved-workflow.js";
export * from "./save-workflow.js";
export * from "./list-saved-workflows.js";
// dwf 选型的发现面：名字常量被 core 的工具注册与
// bootstrap 的 actor 禁用名单读走，漏掉这行消费方拿不到 schema 与 LIST_MODELS_TOOL_NAME。
export * from "./list-models.js";
export * from "./eval-workflow-snippet.js";
export * from "./list-workflow-runs.js";
export * from "./get-workflow-run.js";
// 恢复入口与两个内省工具同族（run_id 键、端口探测失败同款）；漏掉这行消费方拿不到
// schema 与 RESUME_WORKFLOW_RUN_TOOL_NAME 常量，core 的扩名分派会静默失效。
export * from "./resume-workflow-run.js";
// 升级问答的两个工具面：actor 侧的 escalate 与主代理侧的
// ResolveWorkflowQuestion。名字常量被 core 的 allowlist 补回逻辑与 bootstrap 的 actor 禁用
// 名单读走，漏掉这两行会让那两处静默失效（照 resume-workflow-run 的同款注释）。
export * from "./escalate.js";
export * from "./resolve-workflow-question.js";
// 留白补全（docs/dynamic-workflow/launch.md「The `FillWorkflowHole` tool」）：名字常量被 core 的注册、
// 权限服务的 owner 规则、workflow child 的禁用名单与 display 分派读走。
export * from "./fill-workflow-hole.js";
export * from "./workflow-observation-display.js";
export * from "./tool-result-metadata.js";
export * from "./performance.js";
// FR-6.5 / FR-6.6 的沙箱档位模型：判定（这一层）与各平台后端（未实现）分开，
// 判定要能被权限门禁与界面同时读到，所以放在 contracts。
export * from "./sandbox-policy.js";
export * from "./sandbox-backend.js";

// Shared types (only once to avoid duplicates)
export type { DiffHunk, GitDiff } from "./write.js";
export * from "./tool-search.js";
export * from "./wait-for-mcp-servers.js";
export * from "./deferred-tool-call.js";
// 官方插件发现（docs/plugins/agent-plugin-discovery.md）：SearchPlugins / SuggestPluginInstall 的
// 工具名与线格式。检索实现在 bootstrap/plugin-discovery/search.ts，安装确认在 bootstrap 的协议端口。
export * from "./plugin-discovery.js";
