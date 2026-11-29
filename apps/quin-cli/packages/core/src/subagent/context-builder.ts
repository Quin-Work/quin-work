import type { Model, ModelInputMessage } from "@quin/contracts";
import { ContextBuilder } from "../context/builder.js";
import {
  buildContextMetaUserBody,
  buildSkillsMetaUserBody,
  type ContextBuilderConfig,
  type ContextBuildResult,
  type ContextSection,
  type EnvInfo,
} from "../context/index.js";
import { buildCliPrefixSection } from "../context/sections/cli-prefix.js";
import { buildCurrentDateSection } from "../context/sections/current-date.js";
import { buildRequestUserContextSection } from "../context/sections/request-user-context.js";
import { buildSkillsSection } from "../context/sections/skills.js";
import { TOTAL_TOKENS_SYSTEM_LINE } from "../context/total-tokens.js";
import { estimateTokens } from "../context/utils.js";
import { buildSubagentCommonNotes, buildSubagentEnvironmentContext } from "./system-prompt.js";

export interface SubagentContextBuilderConfig {
  agentPrompt: string;
  currentDate?: string;
  envInfo: EnvInfo;
  model?: Model;
  skillMetadataBudget?: number;
  skills?: ContextBuilderConfig["skills"];
  userInstructions?: ContextBuilderConfig["userInstructions"];
  /**
   * 主 agent 的身份（FR-19.14）：子代理**默认继承**助手名与称呼。
   *
   * 与 workflowActor 不冲突：那条路径走主 ContextBuilder 的第三条分支，
   * 自己的 name/persona 由 `buildWorkflowActorIdentitySection` 负责，不经过这里。
   */
  identity?: ContextBuilderConfig["identity"];
}

const EPHEMERAL_CACHE_CONTROL = { type: "ephemeral" as const };

export class SubagentContextBuilder extends ContextBuilder {
  private subagentConfig: SubagentContextBuilderConfig;

  constructor(config: SubagentContextBuilderConfig) {
    super(toBaseContextBuilderConfig(config));
    this.subagentConfig = config;
  }

  override setEnvInfo(envInfo: EnvInfo): this {
    this.subagentConfig = {
      ...this.subagentConfig,
      envInfo,
    };
    return this;
  }

  override build(): ContextBuildResult {
    const sections = buildSubagentContextSections(this.subagentConfig);
    const orderedSections = orderSubagentSections(sections);
    const totalChars = orderedSections.reduce((sum, section) => sum + section.chars, 0);
    const totalTokens = orderedSections.reduce((sum, section) => sum + section.tokens, 0);
    const systemSections = orderedSections.filter(
      (section) => section.injectionTarget === "system",
    );
    // 逐段标记会耗尽缓存断点额度，导致对话末尾标记被丢弃；正文合并时保留各段自带的换行。
    const systemMessages = [
      systemSections.filter((section) => section.source === "cli_prefix"),
      systemSections.filter((section) => section.source !== "cli_prefix"),
    ]
      .filter((group) => group.length > 0)
      .map(
        (group): ModelInputMessage => ({
          role: "system",
          content: group.map((section) => section.content).join(""),
          cacheControl: EPHEMERAL_CACHE_CONTROL,
        }),
      );
    const skillsContent = buildSkillsMetaUserBody(
      orderedSections.filter(
        (section) => section.injectionTarget === "meta_user" && section.source === "skills",
      ),
    );
    const contextContent = buildContextMetaUserBody(
      orderedSections.filter(
        (section) => section.injectionTarget === "meta_user" && section.source !== "skills",
      ),
    );

    return {
      sections: orderedSections,
      totalChars,
      totalTokens,
      systemMessages,
      metaUserAttachments: [
        ...(skillsContent
          ? [
              {
                source: "skills_listing" as const,
                content: skillsContent,
              },
            ]
          : []),
        ...(contextContent
          ? [
              {
                source: "context_prefix" as const,
                content: contextContent,
              },
            ]
          : []),
      ],
    };
  }
}

/**
 * 子代理继承的助手名与称呼（FR-19.14）。
 *
 * 只写"名字 + 怎么称呼用户"两件事：子代理的**行为**由它自己的 agentPrompt 决定，
 * 把主 agent 的完整人设灌进去会让"这个子代理是谁"变得含糊。
 * 称呼按"已配置才出现"处理——不编造称呼是全局规则，子代理也不例外。
 */
export function buildSubagentIdentityInheritance(
  identity: { assistantName?: string; userAddress?: string } | undefined,
): string | null {
  const assistantName = identity?.assistantName?.trim();
  if (!assistantName) return null;

  const userAddress = identity?.userAddress?.trim();
  const lines = [
    `You work as ${assistantName} for this task (name inherited from the main agent's identity).`,
  ];
  if (userAddress) {
    lines.push(`Address the user as 「${userAddress}」 when you address them directly.`);
  }
  return lines.join("\n");
}

export function createSubagentContextBuilder(
  config: SubagentContextBuilderConfig,
): SubagentContextBuilder {
  return new SubagentContextBuilder(config);
}

function buildSubagentContextSections(config: SubagentContextBuilderConfig): ContextSection[] {
  const sections: ContextSection[] = [buildCliPrefixSection()];
  const agentPrompt = config.agentPrompt.trimEnd();
  if (agentPrompt) {
    sections.push(
      createSubagentSection({
        name: "Subagent Agent Prompt",
        source: "subagent_agent_prompt",
        cacheHint: "stable",
        // 空 prompt 不是语义段，不能让左边界单独成为 system block。
        // Quin by design：Subagent agent prompt 自带相对 CLI prefix 的单换行左边界。
        content: `\n${agentPrompt}`,
      }),
    );
  }

  sections.push(
    createSubagentSection({
      name: "Subagent Notes",
      source: "subagent_notes",
      cacheHint: "stable",
      // Quin by design：后续 Subagent system block 统一自带双换行左边界。
      content: `\n\n${buildSubagentCommonNotes()}`,
    }),
    // 固定的 token 预算行紧跟 Notes，是子 agent system 的倒数第二段（环境段之前）。
    createSubagentSection({
      name: "Total Tokens",
      source: "total_tokens",
      cacheHint: "stable",
      content: `\n\n${TOTAL_TOKENS_SYSTEM_LINE}`,
    }),
    createSubagentSection({
      name: "Subagent Environment",
      source: "subagent_environment",
      cacheHint: "dynamic",
      content: `\n\n${buildSubagentEnvironmentContext({
        agentPrompt: config.agentPrompt,
        envInfo: config.envInfo,
        model: config.model,
      })}`,
    }),
  );

  const inheritedIdentity = buildSubagentIdentityInheritance(config.identity);
  if (inheritedIdentity) {
    sections.push(
      createSubagentSection({
        name: "Subagent Inherited Identity",
        source: "subagent_inherited_identity",
        cacheHint: "stable",
        content: `\n\n${inheritedIdentity}`,
      }),
    );
  }

  const requestUserContextSection = buildRequestUserContextSection({
    userInstructions: config.userInstructions,
    userProfile: config.identity?.userProfile,
    userProfilePath: config.identity?.userProfilePath,
  });
  if (requestUserContextSection) {
    sections.push(requestUserContextSection);
  }
  const currentDateSection = buildCurrentDateSection(config.currentDate);
  if (currentDateSection) {
    sections.push(currentDateSection);
  }
  if (config.skills) {
    const skillsSection = buildSkillsSection({
      outcome: config.skills,
      metadataBudget: config.skillMetadataBudget,
    });
    if (skillsSection) {
      sections.push(skillsSection);
    }
  }

  return sections;
}

function orderSubagentSections(sections: ContextSection[]): ContextSection[] {
  return [
    ...sections.filter((section) => section.injectionTarget === "system"),
    ...sections.filter((section) => section.injectionTarget === "meta_user"),
  ];
}

function createSubagentSection(input: {
  name: string;
  source: ContextSection["source"];
  cacheHint: ContextSection["cacheHint"];
  content: string;
}): ContextSection {
  return {
    ...input,
    injectionTarget: "system",
    chars: input.content.length,
    tokens: estimateTokens(input.content),
    preview: input.content.slice(0, 100),
  };
}

function toBaseContextBuilderConfig(config: SubagentContextBuilderConfig): ContextBuilderConfig {
  return {
    workingDirectory: config.envInfo.cwd,
    envInfo: config.envInfo,
    model: config.model,
    currentDate: config.currentDate,
    skillMetadataBudget: config.skillMetadataBudget,
    skills: config.skills,
  };
}
