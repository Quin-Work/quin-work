// ============================================================
// CLI Prefix Section Builder
// ============================================================

import type { ContextSection } from "../types.js";
import { estimateTokens } from "../utils.js";

// 助手自称用产品全名「Quin Work」：只写 Quin 会让模型在回答里自称「我是 Quin」，
// 与产品名不一致（配置页展示的助手名同样是 Quin Work）。
const CLI_PREFIX_PROMPT = "You are Quin Work, an interactive coding agent";

export function buildCliPrefixSection(): ContextSection {
  const content = CLI_PREFIX_PROMPT;

  return {
    name: "CLI Prefix",
    source: "cli_prefix",
    injectionTarget: "system",
    cacheHint: "stable",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
