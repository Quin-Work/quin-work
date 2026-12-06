/**
 * skill-live-catalog 模块清单（architecture-governance managed 模块）。
 * 层：app。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 *
 * 只声明真实的代码依赖 `quin-cli`：`@quin/contracts` 的 `SkillLoadOutcome`、
 * `context/sections/skills.js` 的渲染与 `agent/message-history.js` 的条目类型都在这块未治理范围内。
 * 目录来源（adapters 的实时目录）是**使用方**注入的数据，不是本模块的导入依赖。
 */
export const skillLiveCatalogModule = {
  id: "skill-live-catalog",
  requires: ["quin-cli"],
  provides: ["skill-live-catalog"],
  publicEntrypoints: ["contract.ts", "listing.ts", "listing-metadata.ts"],
} as const;
