import type { ComponentType } from "react";

/**
 * LobeHub 品牌图标（https://lobehub.com/zh/icons）在本仓库的统一出口。
 *
 * 两个必须记住的点：
 *
 * 1. 这里刻意只取 `Mono` / `Color` 两个变体，并且走 `components/` 子路径导入。
 *    `@lobehub/icons` 的包入口会把 `Avatar` / `Combine` 一起带进来，而它们依赖
 *    peer 包 `@lobehub/ui` 与 `antd`。我们不用那两个变体，也不该为了几个图标
 *    把整棵 antd 依赖树装进仓库，所以固定走子路径（见根 package.json 的 pnpm.overrides）。
 * 2. 默认导出就是 Mono 变体本身，不是带 `.Mono` 字段的对象；彩色变体才叫 `.Color`。
 *    也就是 `import X from ".../ZAI/components/Mono"` 而不是 `ZAI.Mono`。
 *
 * 变体口径：彩色（Color）优先，但品牌色是纯白/纯黑、或只有点阵与横向字标时改用
 * 单色（Mono，跟随 currentColor），保证浅色与深色主题下都清晰。
 */

/** 品牌图标在本仓库的统一签名：只暴露 className，尺寸由调用方决定；默认按装饰性图标处理。 */
export type LobeBrandIcon = ComponentType<{ className?: string; "aria-hidden"?: "true" }>;

export { default as AlibabaCloudColorIcon } from "@lobehub/icons/es/AlibabaCloud/components/Color";
export { default as AnthropicMonoIcon } from "@lobehub/icons/es/Anthropic/components/Mono";
export { default as ChatGLMColorIcon } from "@lobehub/icons/es/ChatGLM/components/Color";
export { default as ClaudeCodeColorIcon } from "@lobehub/icons/es/ClaudeCode/components/Color";
export { default as CodexMonoIcon } from "@lobehub/icons/es/Codex/components/Mono";
export { default as CursorMonoIcon } from "@lobehub/icons/es/Cursor/components/Mono";
export { default as DeepSeekColorIcon } from "@lobehub/icons/es/DeepSeek/components/Color";
export { default as GoogleColorIcon } from "@lobehub/icons/es/Google/components/Color";
export { default as KimiMonoIcon } from "@lobehub/icons/es/Kimi/components/Mono";
export { default as MinimaxColorIcon } from "@lobehub/icons/es/Minimax/components/Color";
export { default as OpenAIMonoIcon } from "@lobehub/icons/es/OpenAI/components/Mono";
export { default as OpenCodeMonoIcon } from "@lobehub/icons/es/OpenCode/components/Mono";
export { default as PiMonoIcon } from "@lobehub/icons/es/Pi/components/Mono";
export { default as QoderColorIcon } from "@lobehub/icons/es/Qoder/components/Color";
export { default as TencentColorIcon } from "@lobehub/icons/es/Tencent/components/Color";
export { default as TraeColorIcon } from "@lobehub/icons/es/Trae/components/Color";
export { default as XAIMonoIcon } from "@lobehub/icons/es/XAI/components/Mono";
export { default as ZAIMonoIcon } from "@lobehub/icons/es/ZAI/components/Mono";
