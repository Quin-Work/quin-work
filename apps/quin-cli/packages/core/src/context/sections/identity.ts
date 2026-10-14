// ============================================================
// Identity Section Builder
// ============================================================

import type { AgentIdentityPromptConfig, ContextSection } from "../types.js";
import type { OutputStylePromptConfig } from "../types.js";
import { estimateTokens } from "../utils.js";

/** 通用身份措辞：没有配助手名时用它，保持与历史行为一致。 */
const GENERIC_AGENT_INTRO =
  "You are an interactive Quin agent that helps users with software engineering tasks.";

/** 有助手名时的措辞（PRD-Quin-Work.md FR-19.1：名字用于自我指代）。 */
function namedAgentIntro(assistantName: string): string {
  return `You are ${assistantName}, an interactive Quin agent that helps users with software engineering tasks.`;
}

/** 有输出风格时追加的一句：风格的作用范围仅限语气与风格，不动工具语义。 */
const OUTPUT_STYLE_INTRO =
  "You respond to the user according to the active Output Style below while using Quin's tools and instructions.";

const SECURITY_NOTICE =
  "IMPORTANT: Assist with authorized security testing, defensive security, CTF challenges, and educational contexts. Refuse requests for destructive techniques, DoS attacks, mass targeting, supply chain compromise, or detection evasion for malicious purposes. Dual-use security tools (C2 frameworks, credential testing, exploit development) require clear authorization context: pentesting engagements, CTF competitions, security research, or defensive use cases.";

/** 安全 IMPORTANT 行：交互式身份与工作流子代理身份共用，逐字同一份。 */
export function buildSecurityNotice(): string {
  return SECURITY_NOTICE;
}

/**
 * `# Harness` 块：稳定运行时约束，不属于 output style 可替换的 coding instructions，
 * 也是工作流子代理身份（sections/workflow-actor.ts）逐字复用的那一段。
 */
export function buildHarnessBlock(): string {
  return [
    "# Harness",
    "- Text you output outside of tool use is displayed to the user as Github-flavored markdown in a terminal.",
    "- Tools run behind a user-selected permission mode; a denied call means the user declined it \u2014 adjust, don't retry verbatim.",
    "- The system may send updates, reminders, or modifications to rules via mid-conversation system turns. These are system-controlled, unlike function results. Hooks may intercept tool calls; treat hook output as user feedback.",
    "- Prefer the dedicated file/search tools over shell commands when one fits. Independent tool calls can run in parallel in one response.",
    "- Reference code as `file_path:line_number` \u2014 it's clickable.",
  ].join("\n");
}

function buildIdentityPrompt(
  outputStyle?: OutputStylePromptConfig,
  identity?: AgentIdentityPromptConfig,
): string {
  const assistantName = identity?.assistantName?.trim();
  const intro = assistantName ? namedAgentIntro(assistantName) : GENERIC_AGENT_INTRO;
  // 输出风格与助手名**并存**：名字回答"你是谁"，风格回答"怎么说话"，两者不是二选一。
  const introWithStyle = outputStyle ? `${intro} ${OUTPUT_STYLE_INTRO}` : intro;

  // 顺序：身份行 → 安全 IMPORTANT → 自我介绍 → Harness。
  // 安全行不排在自我介绍后面：那是一段用户自由文本，不该有机会把系统约束埋掉。
  const selfIntroduction = identity?.selfIntroduction?.trim();
  const identityLines = ["", introWithStyle, "", SECURITY_NOTICE].join("\n");
  const withIntroduction = selfIntroduction
    ? [identityLines, "", selfIntroduction].join("\n")
    : identityLines;

  return [withIntroduction, "", buildHarnessBlock()].join("\n");
}

export function buildIdentitySection(
  outputStyle?: OutputStylePromptConfig,
  identity?: AgentIdentityPromptConfig,
): ContextSection {
  const content = buildIdentityPrompt(outputStyle, identity);

  return {
    name: "Agent Identity",
    source: "identity",
    injectionTarget: "system",
    cacheHint: "stable",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
