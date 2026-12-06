// ============================================================
// Context Builder Types
// ============================================================

import type {
  EnvInfo,
  Model,
  ModelInputMessage,
  ProjectContext,
  ResolvedUserInstructions,
  SkillLoadOutcome,
  UserInstructionsOptions,
} from "@quin/contracts";
import type { AutoCompactPolicyConfig } from "../compact/index.js";
import type { AgentProfile } from "../subagent/profile.js";
import type { UserPersona } from "./sections/user-persona.js";

export type {
  EnvInfo,
  PackageManager,
  ProjectContext,
  ProjectType,
  ResolvedUserInstructionSource,
  ResolvedUserInstructions,
  UserInstructionsOptions,
} from "@quin/contracts";
export type { UserPersona, UserPersonaAutonomy, UserPersonaTone } from "./sections/user-persona.js";

// -----------------------------------------------
// Context Source
// -----------------------------------------------

export type ContextSource =
  | "cli_prefix" // CLI / 产品身份前缀
  | "identity" // Agent 基础描述
  | "env_info" // 环境信息 (cwd, platform, git repo boolean)
  | "system_context" // git snapshot context
  | "skills" // 可用 skills
  | "tools" // 工具定义
  | "request_user_context" // request-level user context provider-visible 组合块
  | "memory" // 长期 memory read path
  | "current_date" // 当前日期
  | "custom_system_prompt" // 自定义 stable system body
  | "workflow_actor_identity" // 动态工作流子代理身份：契约 + persona 叠加
  | "subagent_inherited_identity" // 子代理继承的助手名与称呼（FR-19.14）
  | "subagent_agent_prompt" // 子 agent 专属身份/任务 prompt
  | "subagent_notes" // 子 agent 通用操作提醒
  | "subagent_environment" // 子 agent 环境和模型上下文
  | "dynamic_behavior" // 动态行为边界
  | "session_guidance" // 当前可用内置能力指导
  | "output_style" // 输出风格
  | "context_management" // 长上下文管理提示
  | "finishing_work" // 收尾行为：任务未完成前不无故停下
  | "memory_notes" // 记忆与笔记的保存规则（没有 Memory 目录时也发，段内自述适用条件）
  | "total_tokens" // 固定的 token 预算行（开关打开时才发）
  | "user_persona" // 称呼与身份（N7）：称呼、语气、行为策略
  | "desktop_context"; // Quin Desktop 渲染与交互协议

export type ContextInjectionTarget = "system" | "meta_user";

export type ContextCacheHint = "stable" | "dynamic";

export type PresentationSurface = "terminal" | "quin_desktop";

// -----------------------------------------------
// Context Section
// -----------------------------------------------

export interface ContextSection {
  name: string; // 人类可读的 section 名称
  source: ContextSource; // 来源标识
  injectionTarget: ContextInjectionTarget; // 注入位置
  cacheHint: ContextCacheHint; // 缓存稳定性提示
  chars: number; // 字符数
  tokens: number; // 估算 token 数
  content: string; // 完整内容
  preview: string; // 前 100 字符预览
}

export type ContextMetaUserAttachmentSource = "skills_listing" | "context_prefix";

export interface ContextMetaUserAttachment {
  source: ContextMetaUserAttachmentSource;
  content: string;
}

// -----------------------------------------------
// Context Build Result
// -----------------------------------------------

export interface ContextBuildResult {
  sections: ContextSection[];
  totalChars: number;
  totalTokens: number;
  systemMessages: ModelInputMessage[]; // ContextBuilder 只组装 system messages
  metaUserAttachments: ContextMetaUserAttachment[]; // 未包裹 <system-reminder> 的 meta user body
}

export interface OutputStylePromptConfig {
  name: string;
  prompt: string;
  keepCodingInstructions?: boolean;
}

// -----------------------------------------------
// Context Builder Config
// -----------------------------------------------

export interface ContextBuilderConfig {
  workingDirectory: string;
  /** 附加工作目录：环境 prompt 只做静态列表投影，不参与快照或增量公告。 */
  additionalDirectories?: readonly string[];
  envInfo: EnvInfo;
  /** 当前步骤的执行对象，不进入 Context Source 或持久化环境快照。 */
  model?: Model;
  presentationSurface?: PresentationSurface;
  genUiOutputDirectory?: string;
  currentDate?: string;
  userInstructions?: ResolvedUserInstructions;
  projectContext?: ProjectContext;
  memoryRoot?: string;
  memoryIndexContent?: string;
  /** 本轮检索到的记忆片段；在场时替代 `memoryIndexContent`（FR-18.M2）。 */
  memoryRecall?: string;
  /** 已忽略记忆的文件名：兜底注入索引时去掉它们的索引行（FR-18.M3）。 */
  ignoredMemoryFileNames?: readonly string[];
  skills?: SkillLoadOutcome;
  agentProfiles?: readonly AgentProfile[];
  embeddedSearchEnabled?: boolean;
  skillMetadataBudget?: number;
  customSystemPrompt?: string;
  /**
   * 动态工作流子代理（workflow child）的身份输入。在场即走 builder 的第三条路径：
   * 基座段（CLI prefix、安全行、Harness、memory）+ 工作流子代理契约 + persona 叠加，
   * 而不是像 `customSystemPrompt` 那样整段替换。与 `customSystemPrompt` 互斥。
   */
  workflowActor?: WorkflowActorContext;
  outputStyle?: OutputStylePromptConfig;
  /** token 预算提醒：true 时 system 末尾带固定的 `<total_tokens>` 行（缺省不发）。 */
  totalTokensReminder?: boolean;
  compact?: AutoCompactPolicyConfig;
  guidanceToolNames?: readonly string[];
  /** 称呼与身份（N7）：称呼、语气、行为策略。缺席即不注入这一段。 */
  persona?: UserPersona;
  /**
   * 身份文件的注入输入（PRD-Quin-Work.md FR-19.11）。
   *
   * `persona` 是**设置项**（优先级最高），这里是**文件**（`~/.quin/identity/*.md`）：
   * 名字与自我介绍的最终取值由装配层按「设置 > 文件 > 默认」合并好后放进来，
   * core 不再自己读盘，也不做优先级判断——它只负责把这两样写进 prompt。
   */
  identity?: AgentIdentityPromptConfig;
}

/** 身份文件驱动的注入输入；全部字段可缺席（缺席即不注入对应内容）。 */
export interface AgentIdentityPromptConfig {
  /** 助手名（FR-19.1）。缺席时身份段保持原来的通用措辞。 */
  assistantName?: string;
  /** IDENTITY.md 正文（自我介绍），原样附在身份段开头。 */
  selfIntroduction?: string;
  /** SOUL.md 的人设名与正文（FR-19.3）：`config.outputStyle` 缺席时作为输出风格使用。 */
  soulName?: string;
  soulPrompt?: string;
  /** USER.md 正文（用户画像）：与记忆索引并列注入 meta_user 段。 */
  userProfile?: string;
  /** USER.md 的绝对路径；只在 meta_user 段的标题里出现（让模型知道出处）。 */
  userProfilePath?: string;
}

/**
 * 工作流子代理的身份输入：有效名（匿名缺席）、作者写的 persona system prompt（可缺席）。
 * 没有工具档位：每个子代理都有完整工作工具集，契约只有一份文本。
 */
export interface WorkflowActorContext {
  name?: string;
  persona?: string;
}

export type ContextUserInstructionsRequest = UserInstructionsOptions;
