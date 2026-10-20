import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ChevronDownIcon,
  CopyIcon,
  CopyPlusIcon,
  LanguagesIcon,
  SearchIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import type { LexicalEditor } from "lexical";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";
import {
  MARKDOWN_CODE_LANGUAGES,
  deleteBlock,
  duplicateBlock,
  filterMarkdownCodeLanguages,
  readBlockInfo,
  readBlockText,
  resolveBlockKind,
  setCodeLanguage,
} from "@/library/preview/viewers/markdownBlockActions.js";

/**
 * 块工具栏（WorkBuddy blockToolbar 对齐）。
 *
 * 悬停有内容的块时出现在块上方；代码块提供语言、复制、删除，媒体块提供删除，
 * 所有块都提供块级 AI 编辑。工具条本身在 hover 区域内，不会因鼠标移入而消失。
 */
export function MarkdownBlockToolbar({
  editor,
  blockKey,
  top,
  toolbarRef,
  onAiEdit,
  onToast,
}: {
  editor: LexicalEditor;
  blockKey: string;
  /** 块顶部坐标；工具条贴在块内右上角，避免移入时跨块导致卸载。 */
  top: number;
  toolbarRef: RefObject<HTMLDivElement | null>;
  onAiEdit(text: string): void;
  onToast(message: string): void;
}) {
  const { intl } = useQuinIntl();
  const info = readBlockInfo(editor, blockKey);
  const kind = resolveBlockKind(info);
  const [language, setLanguage] = useState(info?.language ?? "");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [languageQuery, setLanguageQuery] = useState("");
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const next = readBlockInfo(editor, blockKey);
    setLanguage(next?.language ?? "");
    setLanguageOpen(false);
    setLanguageQuery("");
  }, [editor, blockKey]);

  // 打开语言菜单后聚焦搜索框；点击工具条之外或按 Escape 关闭。
  useEffect(() => {
    if (!languageOpen) return;
    const frame = requestAnimationFrame(() => searchRef.current?.focus());
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && toolbarRef.current?.contains(target)) return;
      setLanguageOpen(false);
      setLanguageQuery("");
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLanguageOpen(false);
        setLanguageQuery("");
      }
    };
    document.addEventListener("mousedown", closeOnOutside, true);
    window.addEventListener("keydown", closeOnEscape, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", closeOnOutside, true);
      window.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [languageOpen, toolbarRef]);

  const languageOptions = useMemo(
    () => filterMarkdownCodeLanguages(languageQuery),
    [languageQuery],
  );
  const currentLanguageLabel =
    MARKDOWN_CODE_LANGUAGES.find((option) => option.value === language)?.label ?? "Plain Text";

  if (!info) return null;

  const copyText = () => {
    const text = readBlockText(editor, blockKey);
    void writeLibraryClipboardText(text).then((ok) => {
      onToast(
        intl.formatMessage({ id: ok ? "library.editor.blockCopied" : "library.code.copyFailed" }),
      );
    });
  };

  const remove = () => {
    deleteBlock(editor, blockKey);
  };

  const chooseLanguage = (value: string) => {
    setLanguage(value);
    setCodeLanguage(editor, blockKey, value);
    setLanguageOpen(false);
    setLanguageQuery("");
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={intl.formatMessage({ id: "library.editor.blockToolbar" })}
      className="library-markdown-block-toolbar"
      style={{ top }}
      onMouseDown={(event) => {
        // 搜索框需要正常获得焦点，只有按钮点击才阻止编辑器失焦。
        if (event.target instanceof HTMLInputElement) return;
        event.preventDefault();
      }}
    >
      <button
        type="button"
        className="library-markdown-block-toolbar-button"
        aria-label={intl.formatMessage({ id: "library.editor.aiEdit" })}
        title={intl.formatMessage({ id: "library.editor.aiEdit" })}
        onClick={() => onAiEdit(info.text)}
      >
        <SparklesIcon className="size-3.5" />
      </button>

      {kind === "code" ? (
        <>
          <div className="relative">
            <button
              type="button"
              className="library-markdown-code-language-trigger"
              aria-label={intl.formatMessage({ id: "library.editor.codeLanguage" })}
              aria-haspopup="menu"
              aria-expanded={languageOpen}
              title={`${intl.formatMessage({ id: "library.editor.codeLanguage" })}: ${currentLanguageLabel}`}
              onClick={() => {
                setLanguageOpen((current) => {
                  if (current) setLanguageQuery("");
                  return !current;
                });
              }}
            >
              <LanguagesIcon className="size-3.5" />
              <span className="library-markdown-code-language-label">{currentLanguageLabel}</span>
              <ChevronDownIcon className="size-3" />
            </button>
            {languageOpen ? (
              <div role="menu" className="library-markdown-language-menu">
                <label className="library-markdown-language-search">
                  <SearchIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={languageQuery}
                    placeholder={intl.formatMessage({ id: "library.editor.searchLanguage" })}
                    aria-label={intl.formatMessage({ id: "library.editor.searchLanguage" })}
                    onChange={(event) => setLanguageQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        const first = languageOptions[0];
                        if (first) chooseLanguage(first.value);
                      }
                    }}
                  />
                </label>
                <div className="library-markdown-language-list">
                  {languageOptions.length === 0 ? (
                    <p className="library-markdown-language-empty">
                      {intl.formatMessage({ id: "library.editor.noLanguage" })}
                    </p>
                  ) : (
                    languageOptions.map((option) => (
                      <button
                        key={`${option.value}-${option.label}`}
                        type="button"
                        role="menuitem"
                        data-active={option.value === language || undefined}
                        className="library-markdown-language-item"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => chooseLanguage(option.value)}
                      >
                        {option.label}
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="library-markdown-block-toolbar-button"
            aria-label={intl.formatMessage({ id: "library.editor.copyBlock" })}
            title={intl.formatMessage({ id: "library.editor.copyBlock" })}
            onClick={copyText}
          >
            <CopyIcon className="size-3.5" />
          </button>
        </>
      ) : null}

      {kind === "text" ? (
        <button
          type="button"
          className="library-markdown-block-toolbar-button"
          aria-label={intl.formatMessage({ id: "library.editor.copyBlock" })}
          title={intl.formatMessage({ id: "library.editor.copyBlock" })}
          onClick={copyText}
        >
          <CopyIcon className="size-3.5" />
        </button>
      ) : null}

      <button
        type="button"
        className="library-markdown-block-toolbar-button"
        aria-label={intl.formatMessage({ id: "library.editor.duplicateBlock" })}
        title={intl.formatMessage({ id: "library.editor.duplicateBlock" })}
        onClick={() => duplicateBlock(editor, blockKey)}
      >
        <CopyPlusIcon className="size-3.5" />
      </button>
      <button
        type="button"
        className="library-markdown-block-toolbar-button is-danger"
        aria-label={intl.formatMessage({ id: "library.menu.delete" })}
        title={intl.formatMessage({ id: "library.menu.delete" })}
        onClick={remove}
      >
        <Trash2Icon className="size-3.5" />
      </button>
    </div>
  );
}
