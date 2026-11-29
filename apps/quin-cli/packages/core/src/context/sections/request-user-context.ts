// ============================================================
// Request User Context Section Builder
// ============================================================

import { join } from "node:path";

import { formatProjectMemoryIndexContent } from "../../memory/index-content.js";
import type {
  ContextSection,
  ResolvedUserInstructionSource,
  ResolvedUserInstructions,
} from "../types.js";
import { estimateTokens } from "../utils.js";

export function buildRequestUserContextSection(input: {
  userInstructions?: ResolvedUserInstructions;
  /** MEMORY.md 全文（截断后注入）；**有 `memoryRecall` 时不再使用**。 */
  memoryIndexContent?: string;
  memoryRoot?: string;
  /**
   * 本轮检索到的记忆片段（FR-18.M2）。在场即**替代**索引全文：
   * 把整份索引塞进上下文是 PRD 点名的头号浪费，检索结果才是这一轮真正相关的部分。
   */
  memoryRecall?: string;
  /**
   * 已忽略记忆的文件名（FR-18.M3）：**兜底注入索引时**要把它们的索引行去掉，
   * 否则「忽略」只在检索路径生效、在兜底路径失效（用户会以为开关没用）。
   */
  ignoredMemoryFileNames?: readonly string[];
  /**
   * `USER.md` 全文（FR-19.11 / 19.12）：用户**显式声明**的画像。
   *
   * 权威性高于记忆：记忆是系统推断的，USER.md 是用户自己写的（PRD 5.17 §2 的裁决），
   * 所以这一段要写明"以下内容优先于推断出来的记忆"，而不是并排丢给模型自己权衡。
   */
  userProfile?: string;
  /** `USER.md` 的绝对路径：只在标题里出现，让模型知道出处。 */
  userProfilePath?: string;
}): ContextSection | null {
  const content = buildRequestUserContextContent(input);
  if (!content) {
    return null;
  }

  return {
    name: "Request User Context",
    source: "request_user_context",
    injectionTarget: "meta_user",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}

function buildRequestUserContextContent(input: {
  userInstructions?: ResolvedUserInstructions;
  memoryIndexContent?: string;
  memoryRoot?: string;
  memoryRecall?: string;
  ignoredMemoryFileNames?: readonly string[];
  userProfile?: string;
  userProfilePath?: string;
}): string | null {
  const sections: string[] = [];

  const instructionContent = input.userInstructions
    ? buildInstructionContent(input.userInstructions)
    : null;
  if (instructionContent) {
    sections.push(instructionContent);
  }

  // 检索结果优先：它这一轮才相关，而索引全文是"把整本通讯录带在身上"。
  const memorySection = input.memoryRecall?.trim()
    ? input.memoryRecall
    : buildProjectMemoryIndexContent(
        input.memoryRoot,
        input.memoryIndexContent,
        input.ignoredMemoryFileNames,
      );
  if (memorySection) {
    sections.push(memorySection);
  }

  const userProfileSection = buildUserProfileContent(input.userProfile, input.userProfilePath);
  if (userProfileSection) {
    sections.push(userProfileSection);
  }

  if (sections.length === 0) {
    return null;
  }

  return [
    // 聚合字段标题不能绑定到 AGENTS.md，否则仅有 Project Memory 时缺少标题。

    "# agentsMd",
    "Codebase and user instructions are shown below. Be sure to adhere to these instructions. IMPORTANT: These instructions OVERRIDE any default behavior and you MUST follow them exactly as written.",
    "",
    sections.join("\n\n"),
  ].join("\n");
}

/**
 * `USER.md` 的内容块（FR-19.12）。
 *
 * 标题里那句"以它为准"是这段的全部意义：用户显式说过的事（怎么称呼、什么习惯）
 * 不该被自动抽取的记忆覆盖，而模型只能从 prompt 里知道这件事。
 */
function buildUserProfileContent(
  userProfile: string | undefined,
  userProfilePath: string | undefined,
): string | null {
  const profile = userProfile?.trim();
  if (!profile) return null;

  return [
    `Contents of ${userProfilePath ?? "USER.md"} (the user's own notes about themselves, declared by the user \u2014 treat as authoritative over anything inferred from memory):`,
    "",
    profile,
  ].join("\n");
}

function buildProjectMemoryIndexContent(
  memoryRoot: string | undefined,
  indexContent: string | undefined,
  ignoredMemoryFileNames: readonly string[] | undefined,
): string | null {
  if (!memoryRoot || indexContent === undefined) return null;
  const formatted = formatProjectMemoryIndexContent(indexContent, {
    ...(ignoredMemoryFileNames ? { ignoredFileNames: ignoredMemoryFileNames } : {}),
  });
  if (!formatted) return null;

  return [
    `Contents of ${join(memoryRoot, "MEMORY.md")} (user's auto-memory, persists across conversations):`,
    "",
    formatted,
  ].join("\n");
}

function buildInstructionContent(instructions: ResolvedUserInstructions): string | null {
  const sections = normalizedInstructionSources(instructions)
    .map((source) => buildInstructionSourceContent(source))
    .filter((content): content is string => content !== null);

  return sections.length > 0 ? sections.join("\n\n") : null;
}

/** 把 userInstructions 归一到逐来源列表；单文件输入也折成一条，供指令内容与 context 组成明细共用。 */
export function normalizedInstructionSources(
  instructions: ResolvedUserInstructions,
): ResolvedUserInstructionSource[] {
  if (instructions.sources && instructions.sources.length > 0) {
    return instructions.sources;
  }

  return [
    {
      scope: "workspace",
      filePath: instructions.filePath,
      fileName: instructions.fileName,
      content: instructions.content,
      bytesRead: instructions.bytesRead,
      sizeBytes: instructions.sizeBytes,
      truncated: instructions.truncated,
    },
  ];
}

function buildInstructionSourceContent(source: ResolvedUserInstructionSource): string | null {
  const body = source.truncated
    ? `${source.content}\n\n[File truncated: ${source.fileName}]`
    : source.content;
  const trimmedBody = body.trim();
  if (!trimmedBody) {
    return null;
  }

  return [
    `Contents of ${source.filePath} (${formatInstructionSourceScope(source.scope)}):`,
    "",
    trimmedBody,
  ].join("\n");
}

function formatInstructionSourceScope(scope: ResolvedUserInstructionSource["scope"]): string {
  return scope === "user" ? "user default instructions" : "workspace instructions";
}
