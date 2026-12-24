/**
 * slashCommandHelpers — 纯函数辅助工具，供 SlashCommandPlugin.tsx 使用
 */
import { $getRoot, $getSelection, $isRangeSelection, $isTextNode } from "lexical";
import type { AgentSummary, Locale, SkillSummary, QuinSlashCommand } from "@quin/shared";
import type { MentionItem } from "@/mentions/mentionTypes.js";
import { mapSubagentsToMentionItemsForTest } from "@/mentions/providers/subagentsMentionProvider.js";
import { mapSkillsToMentionItemsForTest } from "@/mentions/providers/skillsMentionProvider.js";
import {
  extractActivePromptInputTrigger,
  getActivePromptInputTokenTailLength,
} from "./lib/promptInputTriggers.js";
import type { PromptInputSuggestionItem } from "./lib/promptInputTriggers.js";

export interface SlashCommandPluginProps {
  container?: HTMLElement | null;
  workspacePath: string;
  workspaceIdentity?: string;
  /** 已有 Session 的 id；null/undefined 表示新建草稿，决定 Skill catalog authority。 */
  sessionId?: string | null;
  disabled?: boolean;
  excludedCommandNames?: readonly string[];
  /**
   * App 层本地命令（如 `/side`）。命令目录仍以 CLI catalog 为权威；这里只允许渲染层
   * 追加"选中即执行 UI 行为"的命令，不参与发送，也不写回 CLI 命令列表。
   */
  appCommands?: readonly AppSlashCommand[];
}

/** App 层斜杠命令：选中即执行 UI 行为（不插入 mention、不发送）。 */
export interface AppSlashCommand {
  /** 命令值（不含 `/`），如 "side"。 */
  value: string;
  /** 本地化描述，直接展示在 `/` 面板。 */
  description: string;
  /** 额外搜索关键词；应同时包含中英文别名，保证两种输入习惯都能搜到。 */
  keywords?: readonly string[];
  /** 选中命令后立即执行的 UI 行为。 */
  run: () => void;
}

const APP_SLASH_SUGGESTION_ID_PREFIX = "app-slash:";

/** 斜杠命令描述翻译函数；缺键时按 i18n 约定返回消息 id 本身。 */
export type SlashCommandDescriptionTranslator = (messageId: string) => string;

/**
 * 内建斜杠命令 → 描述消息 id。
 *
 * 覆盖 CLI 内建目录（packages/shared/src/quin-slash-command-help.ts）与 App 协议专用的
 * `/plan`；别名与规范命令共用同一文案。命令目录仍以 CLI catalog 为准，这里只在显示层
 * 做文案映射；插件/自定义命令不在表内，保持原始 description。
 */
const BUILTIN_SLASH_COMMAND_DESCRIPTION_MESSAGE_KEYS: Readonly<Record<string, string>> = {
  clear: "chat.slash.builtin.new.description",
  compact: "chat.slash.builtin.compact.description",
  continue: "chat.slash.builtin.resume.description",
  dwf: "chat.slash.builtin.dwf.description",
  effort: "chat.slash.builtin.effort.description",
  expert: "chat.slash.builtin.expert.description",
  fork: "chat.slash.builtin.fork.description",
  goal: "chat.slash.builtin.goal.description",
  help: "chat.slash.builtin.help.description",
  init: "chat.slash.builtin.init.description",
  language: "chat.slash.builtin.locale.description",
  locale: "chat.slash.builtin.locale.description",
  login: "chat.slash.builtin.login.description",
  logout: "chat.slash.builtin.logout.description",
  mcp: "chat.slash.builtin.mcp.description",
  mode: "chat.slash.builtin.mode.description",
  model: "chat.slash.builtin.model.description",
  new: "chat.slash.builtin.new.description",
  plan: "chat.slash.builtin.plan.description",
  plugin: "chat.slash.builtin.plugins.description",
  plugins: "chat.slash.builtin.plugins.description",
  resume: "chat.slash.builtin.resume.description",
  rewind: "chat.slash.builtin.rewind.description",
  skill: "chat.slash.builtin.skill.description",
  target: "chat.slash.builtin.goal.description",
  variant: "chat.slash.builtin.effort.description",
  workflow: "chat.slash.builtin.workflow.description",
};

/**
 * 把内建斜杠命令的英文描述本地化为当前 UI 语言文案。
 *
 * - 未知命令（插件、技能、用户自定义）与显式 `source: "custom"` 直接回退原始描述；
 * - 无译文（返回消息 id 本身）时同样回退，避免把键名暴露到 `/` 面板。
 */
export function localizeSlashCommandDescription(
  command: Pick<QuinSlashCommand, "name" | "description" | "source">,
  translate?: SlashCommandDescriptionTranslator,
): string {
  const original = command.description;
  if (!translate || command.source === "custom") {
    return original;
  }
  const value = normalizeSlashCommandValue(command.name).toLowerCase();
  const messageId = BUILTIN_SLASH_COMMAND_DESCRIPTION_MESSAGE_KEYS[value];
  if (!messageId) {
    return original;
  }
  const localized = translate(messageId).trim();
  if (!localized || localized === messageId) {
    return original;
  }
  return localized;
}

export interface BuildSlashSuggestionsOptions {
  /** 当前 UI 语言的翻译函数；缺省时保持 CLI 原始描述（兼容未接入 i18n 的调用方）。 */
  translate?: SlashCommandDescriptionTranslator;
}

export function buildAppSlashCommandSuggestions(
  commands: readonly AppSlashCommand[],
): PromptInputSuggestionItem[] {
  return commands.flatMap((command) => {
    const value = normalizeSlashCommandValue(command.value);
    if (!value) {
      return [];
    }
    return [
      {
        id: `${APP_SLASH_SUGGESTION_ID_PREFIX}${value}`,
        trigger: "/",
        value,
        label: `/${value}`,
        description: command.description,
        keywords: [...new Set([value, command.description, ...(command.keywords ?? [])])],
      },
    ];
  });
}

export function isAppSlashCommandSuggestion(suggestion: PromptInputSuggestionItem): boolean {
  return suggestion.id.startsWith(APP_SLASH_SUGGESTION_ID_PREFIX);
}

/**
 * `/side` 门禁：草稿态没有父 session 可挂 child，辅助对话自身不允许再开辅助对话，
 * 只读与手机 viewport 与固定入口保持一致地隐藏。
 */
export function shouldOfferSideSlashCommand(options: {
  isDraft: boolean;
  selectionSideChat: boolean;
  readOnly: boolean;
  isMobileViewport: boolean;
}): boolean {
  return (
    !options.isDraft && !options.selectionSideChat && !options.readOnly && !options.isMobileViewport
  );
}

export function normalizeSlashCommandValue(name: string): string {
  // Quin Agent 在远端可能直接返回 "/init" 作为命令名。
  // UI 的 value 需要去掉前导斜杠，否则插入 markdown 时会变成 "//init"，并影响 / 面板匹配。
  return name.trim().replace(/^\/+/, "");
}

export function buildSlashSuggestions(
  commands: QuinSlashCommand[],
  options: BuildSlashSuggestionsOptions = {},
): PromptInputSuggestionItem[] {
  return commands.flatMap((command) => {
    const value = normalizeSlashCommandValue(command.name);
    // UI 曾同时维护内建白名单、GLM `/goal` fallback 和 v4 追加目录，
    // CLI catalog 丢失时仍会显示部分命令，掩盖 `/init` 与自定义命令缺失。命令发现
    // 统一以 CLI protocol catalog 为权威，UI 不再追加命令或维护内建白名单。
    if (!value) {
      return [];
    }
    const description = localizeSlashCommandDescription(command, options.translate);
    return [
      {
        id: `slash:${value}`,
        trigger: "/",
        value,
        label: command.inputHint?.trim() || `/${value}`,
        description,
        // 关键词同时保留原始英文描述与当前语言译文：中文输入与英文命令名都能搜到。
        keywords: [
          ...new Set([
            value,
            command.name,
            command.description,
            description,
            command.inputHint ?? "",
          ]),
        ],
      },
    ];
  });
}

export function buildSubagentSuggestions(
  agents: Array<
    Pick<
      AgentSummary,
      "id" | "name" | "description" | "path" | "scope" | "source" | "enabled" | "modelSelection"
    >
  >,
): PromptInputSuggestionItem[] {
  return mapSubagentsToMentionItemsForTest(agents).map((item) =>
    mapSubagentMentionItemToSuggestion(item),
  );
}

export function buildSkillSuggestions(
  skills: Array<
    Pick<SkillSummary, "id" | "name" | "description" | "path" | "scope" | "pluginName">
  >,
  locale?: Locale,
): PromptInputSuggestionItem[] {
  return mapSkillsToMentionItemsForTest(skills, locale).map((item) => ({
    id: item.id,
    trigger: "/",
    value: item.value,
    label: `$${item.value}`,
    description: item.description,
    keywords: [...new Set([...(item.keywords ?? []), "skill", "skills", item.value])],
    data: item.data,
  }));
}

function mapSubagentMentionItemToSuggestion(item: MentionItem): PromptInputSuggestionItem {
  return {
    id: item.id,
    trigger: "/",
    value: item.value,
    label: item.label,
    description: item.description,
    keywords: [...new Set([...(item.keywords ?? []), "subagent", "agent"])],
    data: item.data,
  };
}

export function replaceActiveSlashToken(
  textBeforeCursor: string,
  textAfterCursor: string,
  replacementToken: string,
) {
  const activeTrigger = extractActivePromptInputTrigger(textBeforeCursor);
  if (!activeTrigger || activeTrigger.trigger !== "/") {
    return null;
  }

  const tokenStart = textBeforeCursor.length - activeTrigger.query.length - 1;
  const tailLength = getActivePromptInputTokenTailLength(
    activeTrigger,
    textAfterCursor,
    replacementToken,
  );
  const prefix = textBeforeCursor.slice(0, tokenStart);
  const suffix = textAfterCursor.slice(tailLength);
  return {
    cursorOffset: prefix.length + replacementToken.length + 1,
    text: `${prefix}${replacementToken} ${suffix}`,
  };
}

export function getTextAroundCursor() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
    return null;
  }

  const anchor = selection.anchor;
  if (anchor.type !== "text") {
    return {
      textAfterCursor: "",
      textBeforeCursor: $getRoot().getTextContent(),
    };
  }

  const node = anchor.getNode();
  if (!$isTextNode(node)) {
    return null;
  }

  const textContent = node.getTextContent();
  return {
    textAfterCursor: textContent.slice(anchor.offset),
    textBeforeCursor: textContent.slice(0, anchor.offset),
  };
}
