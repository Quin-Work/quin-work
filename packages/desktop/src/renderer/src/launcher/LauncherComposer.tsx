/* eslint-disable max-lines -- 启动器输入胶囊集中处理项目/斜杠建议、快捷键与听写交互。 */
import { useEffect, useMemo, useState, type KeyboardEvent, type RefObject } from "react";
import { Check, ChevronDown, FileText, Mic, Paperclip, Send, Square, X } from "lucide-react";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Textarea,
  type StandaloneTranslate,
} from "@quin/ui";
import type {
  LauncherProjectOption,
  LauncherSlashCommandOption,
  LauncherSubmitAttachment,
} from "@quin/shared";
import { DictationParticles } from "./DictationParticles.js";

export interface LauncherComposerProps {
  t: StandaloneTranslate;
  projects: LauncherProjectOption[];
  /** 当前工作区可用的斜杠命令（Host 推送；为空时显示提示文案）。 */
  slashCommands: LauncherSlashCommandOption[];
  workspacePath: string;
  onSelectWorkspace: (path: string) => void;
  text: string;
  onTextChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  attachments: LauncherSubmitAttachment[];
  onRemoveAttachment: (index: number) => void;
  dictating: boolean;
  submitting: boolean;
  mini: boolean;
  onToggleDictation: () => void;
  onPickFiles: () => void;
  onSubmit: () => void;
  /** 「不在项目中工作」使用的默认会话工作区。 */
  conversationWorkspacePath?: string;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  /** 长按听写快捷键显示文案（如右 Alt）。 */
  dictationShortcut?: string;
  /** macOS 使用 ⌘ 作为附件快捷键前缀。 */
  isMac?: boolean;
}

export function LauncherComposer(props: LauncherComposerProps) {
  const {
    t,
    projects,
    slashCommands,
    workspacePath,
    onSelectWorkspace,
    text,
    onTextChange,
    textareaRef,
    attachments,
    onRemoveAttachment,
    dictating,
    submitting,
    onToggleDictation,
    onPickFiles,
    onSubmit,
    onKeyDown,
    dictationShortcut,
    isMac = false,
    conversationWorkspacePath,
  } = props;
  const currentProject = projects.find((project) => project.path === workspacePath);
  const isConversationWorkspace =
    Boolean(conversationWorkspacePath) && workspacePath === conversationWorkspacePath;
  const hasContent = text.trim().length > 0 || attachments.length > 0;
  const dictationHint = dictationShortcut
    ? t("launcher.composer.dictationHint", {
        shortcut:
          dictationShortcut === "AltRight"
            ? t("launcher.shortcutAltRight")
            : dictationShortcut === "AltLeft"
              ? t("launcher.shortcutAltLeft")
              : dictationShortcut.replace("AltRight", "Right Alt").replace("AltLeft", "Left Alt"),
      })
    : t("launcher.dictationStart");

  // `/` 斜杠命令提示与 `@` 项目选择（@ 匹配文本末尾的 token）。
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [suggestionDismissed, setSuggestionDismissed] = useState(false);
  const atMatch = useMemo(() => /(?:^|\s)@([^\s@]*)$/.exec(text), [text]);
  const slashActive = /^\/[^\s]*$/.test(text);
  const projectSuggestions = useMemo(() => {
    if (!atMatch) return [];
    const query = (atMatch[1] ?? "").toLowerCase();
    return projects
      .filter(
        (project) =>
          project.name.toLowerCase().includes(query) || project.path.toLowerCase().includes(query),
      )
      .slice(0, 6);
  }, [atMatch, projects]);
  const slashMatches = useMemo(() => {
    if (!slashActive) return [];
    const query = text.slice(1).toLowerCase();
    return slashCommands
      .filter(
        (command) =>
          command.name.toLowerCase().includes(query) ||
          command.description.toLowerCase().includes(query),
      )
      .slice(0, 6);
  }, [slashActive, slashCommands, text]);
  const useProjectSuggestions = projectSuggestions.length > 0;
  const suggestionCount = useProjectSuggestions ? projectSuggestions.length : slashMatches.length;
  useEffect(() => {
    setActiveSuggestion(0);
    setSuggestionDismissed(false);
  }, [text]);

  const applyProjectSuggestion = (project: LauncherProjectOption) => {
    if (atMatch) {
      const atPosition = atMatch.index + atMatch[0].lastIndexOf("@");
      onTextChange(text.slice(0, atPosition).trimEnd());
    }
    onSelectWorkspace(project.path);
  };

  const applySlashCommand = (command: LauncherSlashCommandOption) => {
    onTextChange(`${command.name} `);
  };

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // 附件快捷键：macOS 为 ⌘U，其它平台为 Ctrl+U（对齐 Kimi 启动器）。
    const modifier = isMac ? event.metaKey || event.ctrlKey : event.ctrlKey || event.metaKey;
    if (
      modifier &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === "u" &&
      !event.repeat
    ) {
      event.preventDefault();
      event.stopPropagation();
      onPickFiles();
      return;
    }
    if (!suggestionDismissed && suggestionCount > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveSuggestion((index) => (index + 1) % suggestionCount);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveSuggestion((index) => (index - 1 + suggestionCount) % suggestionCount);
        return;
      }
      if ((event.key === "Enter" || event.key === "Tab") && !event.nativeEvent.isComposing) {
        if (useProjectSuggestions) {
          const project = projectSuggestions[activeSuggestion] ?? projectSuggestions[0];
          if (project) {
            event.preventDefault();
            applyProjectSuggestion(project);
            return;
          }
        } else {
          const command = slashMatches[activeSuggestion] ?? slashMatches[0];
          if (command) {
            event.preventDefault();
            applySlashCommand(command);
            return;
          }
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setSuggestionDismissed(true);
        return;
      }
    }
    // 项目切换：输入框首行按 ↑ / 末行按 ↓ 切换上一个 / 下一个项目（对齐 Kimi 启动器）。
    if (
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.repeat &&
      !event.nativeEvent.isComposing &&
      (event.key === "ArrowUp" || event.key === "ArrowDown") &&
      projects.length > 0
    ) {
      const textarea = event.currentTarget;
      const caret = textarea.selectionStart ?? text.length;
      const linkCount = text.slice(0, caret).split("\n").length;
      const canNavigate =
        event.key === "ArrowUp"
          ? linkCount === 1
          : !text.slice(caret).includes("\n");
      if (canNavigate) {
        event.preventDefault();
        const currentIndex = projects.findIndex((project) => project.path === workspacePath);
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex =
          currentIndex < 0
            ? 0
            : (currentIndex + delta + projects.length) % projects.length;
        const next = projects[nextIndex];
        if (next) onSelectWorkspace(next.path);
        return;
      }
    }
    onKeyDown(event);
  };

  return (
    <div
      data-launcher-interactive="true"
      className={`launcher-composer relative mx-auto w-[600px] rounded-[34px] border-[0.5px] border-border bg-popover/95 text-popover-foreground shadow-[0_18px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl ${
        dictating ? "launcher-dictation-ring" : ""
      }`}
      style={{ width: 600 }}
    >
      <div className="flex flex-col gap-1 px-3 py-2">
        {!suggestionDismissed && useProjectSuggestions ? (
          <div className="mx-1 mb-1 flex flex-col gap-0.5 rounded-xl border border-border bg-popover p-1">
            <div className="px-2 py-1 text-ui-sm text-foreground-subtle">
              {t("launcher.suggest.projectTitle")}
            </div>
            {projectSuggestions.map((project, index) => (
              <button
                key={project.path}
                type="button"
                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-ui-base hover:bg-hover ${
                  index === activeSuggestion ? "bg-selected" : ""
                }`}
                onMouseEnter={() => setActiveSuggestion(index)}
                onClick={() => applyProjectSuggestion(project)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{project.name}</span>
                  <span className="truncate text-ui-sm text-foreground-subtle">{project.path}</span>
                </span>
                {project.path === workspacePath ? (
                  <Check className="size-3.5 shrink-0 text-brand" />
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
        {!suggestionDismissed && !useProjectSuggestions && slashActive && slashMatches.length > 0 ? (
          <div className="mx-1 mb-1 flex flex-col gap-0.5 rounded-xl border border-border bg-popover p-1">
            {slashMatches.map((command, index) => (
              <button
                key={command.name}
                type="button"
                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-ui-base hover:bg-hover ${
                  index === activeSuggestion ? "bg-selected" : ""
                }`}
                onMouseEnter={() => setActiveSuggestion(index)}
                onClick={() => applySlashCommand(command)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{command.name}</span>
                  <span className="truncate text-ui-sm text-foreground-subtle">
                    {command.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
        {!suggestionDismissed && !useProjectSuggestions && slashActive && slashMatches.length === 0 ? (
          <div className="mx-1 mb-1 rounded-xl border border-border bg-input/40 px-3 py-2 text-ui-sm text-foreground-subtle">
            {t("launcher.suggest.slashHint")}
          </div>
        ) : null}
        {attachments.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 px-2 pt-1">
            {attachments.map((attachment, index) => (
              <span
                key={`${attachment.kind}-${index}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-input/40 py-1 ps-1 pe-1.5 text-ui-xs"
              >
                {attachment.kind === "image" ? (
                  <img
                    src={attachment.dataUrl}
                    alt={attachment.name}
                    className="size-8 rounded-md border border-border object-cover"
                  />
                ) : (
                  <span className="flex size-8 items-center justify-center rounded-md bg-muted">
                    <FileText className="size-3.5" />
                  </span>
                )}
                <span className="max-w-[120px] truncate">
                  {attachment.name || (attachment.kind === "file" ? attachment.path : "")}
                </span>
                <button
                  type="button"
                  aria-label={t("launcher.removeAttachment")}
                  title={t("launcher.removeAttachment")}
                  className="rounded p-0.5 text-foreground-subtle hover:bg-hover hover:text-foreground"
                  onClick={() => onRemoveAttachment(index)}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        <div className="flex items-end gap-1.5">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="mb-0.5 h-8 max-w-[150px] shrink-0 gap-1 px-2 text-ui-sm"
                title={t("launcher.composer.projectSwitchHint")}
              >
                <span className="truncate">
                  {currentProject?.name ||
                    (isConversationWorkspace
                      ? t("chat.empty.workOutsideProject")
                      : t("launcher.selectProject"))}
                </span>
                <ChevronDown className="size-3 text-foreground-subtle" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" side="top" className="w-80 rounded-[20px] p-1.5">
              <div className="px-2 py-1 text-ui-sm text-foreground-subtle">
                {t("launcher.projectPickerTitle")}
              </div>
              <div className="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
                {projects.map((project) => {
                  const active = project.path === workspacePath;
                  return (
                    <button
                      key={project.path}
                      type="button"
                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-ui-base hover:bg-hover ${
                        active ? "bg-selected" : ""
                      }`}
                      onClick={() => onSelectWorkspace(project.path)}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{project.name}</span>
                        <span className="truncate text-ui-sm text-foreground-subtle">{project.path}</span>
                      </span>
                      {active ? <Check className="size-3.5 shrink-0 text-brand" /> : null}
                    </button>
                  );
                })}
                {conversationWorkspacePath ? (
                  <button
                    type="button"
                    className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-ui-base hover:bg-hover ${
                      isConversationWorkspace ? "bg-selected" : ""
                    }`}
                    onClick={() => onSelectWorkspace(conversationWorkspacePath)}
                  >
                    <span className="truncate">{t("chat.empty.workOutsideProject")}</span>
                    {isConversationWorkspace ? (
                      <Check className="size-3.5 shrink-0 text-brand" />
                    ) : null}
                  </button>
                ) : null}
              </div>
            </PopoverContent>
          </Popover>


          <Textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder={dictating ? t("launcher.dictating") : t("launcher.placeholder")}
            className="min-h-[36px] flex-1 resize-none border-0 bg-transparent px-1 py-1.5 text-ui-base shadow-none focus-visible:border-0 focus-visible:ring-0"
          />

          {dictating ? (
            <div className="mb-0.5 flex items-center gap-1">
              <DictationParticles active={dictating} />
              <Button
                variant="default"
                size="icon-md"
                className="rounded-full"
                aria-label={t("launcher.dictationStop")}
                title={t("launcher.dictationStop")}
                onClick={onToggleDictation}
              >
                <Square className="size-3.5" />
              </Button>
            </div>
          ) : (
            <div className="mb-0.5 flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-md"
                className="rounded-full"
                aria-label={t("launcher.attach")}
                title={t("launcher.composer.attachHint", {
                  shortcut: isMac ? "⌘U" : "Ctrl+U",
                })}
                onClick={onPickFiles}
              >
                <Paperclip className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-md"
                className="rounded-full"
                aria-label={t("launcher.dictationStart")}
                title={dictationHint}
                onClick={onToggleDictation}
              >
                <Mic className="size-3.5" />
              </Button>
              <Button
                variant="default"
                size="icon-md"
                className="rounded-full"
                aria-label={t("launcher.send")}
                title={t("launcher.send")}
                disabled={!hasContent || submitting}
                onClick={onSubmit}
              >
                <Send className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
