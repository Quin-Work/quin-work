import {
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $parseSerializedNode,
  FORMAT_ELEMENT_COMMAND,
  INDENT_CONTENT_COMMAND,
  OUTDENT_CONTENT_COMMAND,
  type ElementFormatType,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import { $isCodeNode } from "@lexical/code";
import { $isMarkdownImageNode } from "@/library/preview/viewers/MarkdownImageNode.js";
import { $isMarkdownVideoNode } from "@/library/preview/viewers/MarkdownVideoNode.js";

/**
 * 代码块语言选择器的完整列表（对齐 WorkBuddy 的「搜索语言」下拉）。
 *
 * `value` 使用 Prism 的语言 id，`keywords` 仅参与搜索匹配，
 * 让用户输入 `js`、`ts`、`py` 这类常见缩写也能命中。
 */
export interface MarkdownCodeLanguageOption {
  readonly value: string;
  readonly label: string;
  readonly keywords?: string;
}

export const MARKDOWN_CODE_LANGUAGES: ReadonlyArray<MarkdownCodeLanguageOption> = [
  { value: "", label: "Plain Text", keywords: "text plaintext txt 纯文本" },
  { value: "abap", label: "ABAP" },
  { value: "apex", label: "Apex" },
  { value: "nasm", label: "Assembly", keywords: "asm nasm 汇编" },
  { value: "autohotkey", label: "AutoHotkey", keywords: "ahk" },
  { value: "autoit", label: "AutoIt" },
  { value: "bash", label: "Bash", keywords: "sh shell 终端" },
  { value: "batch", label: "Batch", keywords: "bat cmd" },
  { value: "c", label: "C" },
  { value: "csharp", label: "C#", keywords: "csharp cs" },
  { value: "cpp", label: "C++", keywords: "cplusplus" },
  { value: "clojure", label: "Clojure", keywords: "clj" },
  { value: "cmake", label: "CMake" },
  { value: "coffeescript", label: "CoffeeScript", keywords: "coffee" },
  { value: "cobol", label: "COBOL" },
  { value: "css", label: "CSS" },
  { value: "dart", label: "Dart" },
  { value: "diff", label: "Diff", keywords: "patch" },
  { value: "docker", label: "Dockerfile", keywords: "docker" },
  { value: "elixir", label: "Elixir", keywords: "ex exs" },
  { value: "erlang", label: "Erlang", keywords: "erl" },
  { value: "tex", label: "Formula (TeX)", keywords: "formula tex latex 公式" },
  { value: "fortran", label: "Fortran", keywords: "f90" },
  { value: "fsharp", label: "F#", keywords: "fsharp fs" },
  { value: "gdscript", label: "GDScript", keywords: "godot" },
  { value: "go", label: "Go", keywords: "golang" },
  { value: "gradle", label: "Gradle" },
  { value: "graphql", label: "GraphQL", keywords: "gql" },
  { value: "groovy", label: "Groovy" },
  { value: "haskell", label: "Haskell", keywords: "hs" },
  { value: "hcl", label: "HCL", keywords: "terraform" },
  { value: "html", label: "HTML" },
  { value: "htmlbars", label: "HTMLBars", keywords: "hbs handlebars" },
  { value: "http", label: "HTTP" },
  { value: "ini", label: "Ini", keywords: "cfg config" },
  { value: "java", label: "Java" },
  { value: "javascript", label: "JavaScript", keywords: "js" },
  { value: "json", label: "JSON" },
  { value: "julia", label: "Julia", keywords: "jl" },
  { value: "kotlin", label: "Kotlin", keywords: "kt kts" },
  { value: "latex", label: "LaTeX", keywords: "tex" },
  { value: "less", label: "Less" },
  { value: "liquid", label: "Liquid" },
  { value: "lisp", label: "Lisp", keywords: "elisp" },
  { value: "lua", label: "Lua" },
  { value: "makefile", label: "Makefile", keywords: "make" },
  { value: "markdown", label: "Markdown", keywords: "md" },
  { value: "matlab", label: "MATLAB" },
  { value: "nginx", label: "Nginx" },
  { value: "objectivec", label: "Objective-C", keywords: "objc" },
  { value: "ocaml", label: "OCaml", keywords: "ml" },
  { value: "glsl", label: "OpenGL Shading Language", keywords: "glsl opengl shader" },
  { value: "perl", label: "Perl", keywords: "pl" },
  { value: "php", label: "PHP" },
  { value: "powershell", label: "PowerShell", keywords: "ps1" },
  { value: "properties", label: "Properties", keywords: "prop cfg" },
  { value: "protobuf", label: "Protobuf", keywords: "proto" },
  { value: "python", label: "Python", keywords: "py" },
  { value: "r", label: "R", keywords: "rscript" },
  { value: "racket", label: "Racket", keywords: "rkt" },
  { value: "ruby", label: "Ruby", keywords: "rb" },
  { value: "rust", label: "Rust", keywords: "rs" },
  { value: "sass", label: "Sass" },
  { value: "scala", label: "Scala" },
  { value: "scheme", label: "Scheme", keywords: "scm" },
  { value: "scss", label: "SCSS" },
  { value: "shell", label: "Shell", keywords: "sh zsh" },
  { value: "sql", label: "SQL" },
  { value: "swift", label: "Swift" },
  { value: "toml", label: "TOML" },
  { value: "thrift", label: "Thrift" },
  { value: "typescript", label: "TypeScript", keywords: "ts" },
  { value: "jsx", label: "JSX" },
  { value: "tsx", label: "TSX" },
  { value: "vbnet", label: "VB.NET", keywords: "visual basic" },
  { value: "verilog", label: "Verilog", keywords: "v" },
  { value: "vhdl", label: "VHDL" },
  { value: "xml", label: "XML" },
  { value: "yaml", label: "YAML", keywords: "yml" },
  { value: "zig", label: "Zig" },
  { value: "mermaid", label: "Mermaid", keywords: "diagram 图表" },
];

/** 按标签、语言 id 与关键词匹配语言；空查询返回完整列表。 */
export function filterMarkdownCodeLanguages(
  query: string,
): ReadonlyArray<MarkdownCodeLanguageOption> {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return MARKDOWN_CODE_LANGUAGES;
  return MARKDOWN_CODE_LANGUAGES.filter((option) => {
    const haystack = `${option.label} ${option.value} ${option.keywords ?? ""}`.toLowerCase();
    return haystack.includes(keyword);
  });
}

export interface MarkdownBlockInfo {
  readonly type: string;
  readonly text: string;
  readonly language: string;
}

/** 读取顶层块的类型、文本与代码语言。 */
export function readBlockInfo(editor: LexicalEditor, blockKey: string): MarkdownBlockInfo | null {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(blockKey);
    if (!node) return null;
    return {
      type: node.getType(),
      text: node.getTextContent(),
      language: $isCodeNode(node) ? node.getLanguage() ?? "" : "",
    };
  });
}

/** 在上方插入一个空段落并聚焦。 */
export function insertBlockAbove(editor: LexicalEditor, blockKey: string): void {
  editor.update(
    () => {
      const block = $getNodeByKey(blockKey);
      if (!$isElementNode(block)) return;
      const paragraph = $createParagraphNode();
      block.insertBefore(paragraph);
      paragraph.selectStart();
    },
    { discrete: true },
  );
  editor.focus();
}

/** 在下方插入一个空段落并聚焦。 */
export function insertBlockBelow(editor: LexicalEditor, blockKey: string): void {
  editor.update(
    () => {
      const block = $getNodeByKey(blockKey);
      if (!$isElementNode(block)) return;
      const paragraph = $createParagraphNode();
      block.insertAfter(paragraph);
      paragraph.selectStart();
    },
    { discrete: true },
  );
  editor.focus();
}

/** 深拷贝节点（含 children），保留代码语言/图片/视频等全部属性。 */
function cloneNodeDeep(node: LexicalNode): LexicalNode {
  const clone = $parseSerializedNode(node.exportJSON());
  if ($isElementNode(node) && $isElementNode(clone)) {
    for (const child of node.getChildren()) clone.append(cloneNodeDeep(child));
  }
  return clone;
}

/** 复制当前块到下方，并选中副本末尾。 */
export function duplicateBlock(editor: LexicalEditor, blockKey: string): void {
  editor.update(
    () => {
      const block = $getNodeByKey(blockKey);
      if (!$isElementNode(block)) return;
      const clone = cloneNodeDeep(block);
      block.insertAfter(clone);
      if ($isElementNode(clone)) {
        clone.setIndent(block.getIndent());
        clone.selectEnd();
      }
    },
    { discrete: true },
  );
  editor.focus();
}

/** 删除块；若删空文档则补一个空段落。 */
export function deleteBlock(editor: LexicalEditor, blockKey: string): void {
  editor.update(
    () => {
      const block = $getNodeByKey(blockKey);
      if (!block) return;
      const previous = block.getPreviousSibling();
      const next = block.getNextSibling();
      block.remove();
      if ($getRoot().getChildrenSize() === 0) {
        $getRoot().append($createParagraphNode()).selectStart();
        return;
      }
      if ($isElementNode(previous)) previous.selectEnd();
      else if ($isElementNode(next)) next.selectStart();
      else $getRoot().selectEnd();
    },
    { discrete: true },
  );
  editor.focus();
}

/** 拖拽排序：把 source 移到 target 前/后。 */
export function moveBlock(
  editor: LexicalEditor,
  sourceKey: string,
  targetKey: string,
  position: "before" | "after",
): void {
  if (sourceKey === targetKey) return;
  editor.update(
    () => {
      const source = $getNodeByKey(sourceKey);
      const target = $getNodeByKey(targetKey);
      if (!$isElementNode(source) || !$isElementNode(target)) return;
      if (position === "before") target.insertBefore(source);
      else target.insertAfter(source);
      source.selectEnd();
    },
    { discrete: true },
  );
}

/** 增加/减少当前选区块缩进。 */
export function indentBlock(editor: LexicalEditor, delta: 1 | -1): void {
  editor.dispatchCommand(
    delta > 0 ? INDENT_CONTENT_COMMAND : OUTDENT_CONTENT_COMMAND,
    undefined,
  );
}

/** 设置当前块对齐方式（左/中/右/两端）。 */
export function alignBlock(editor: LexicalEditor, format: ElementFormatType): void {
  editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, format);
}

/** 读取块当前对齐方式，供缩进/对齐子菜单勾选当前项。 */
export function readBlockAlignment(
  editor: LexicalEditor,
  blockKey: string,
): ElementFormatType {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(blockKey);
    return $isElementNode(node) ? node.getFormatType() : "left";
  });
}

/** 设置代码块语言（空串表示纯文本）。 */
export function setCodeLanguage(editor: LexicalEditor, blockKey: string, language: string): void {
  editor.update(
    () => {
      const node = $getNodeByKey(blockKey);
      if (!$isCodeNode(node)) return;
      node.setLanguage(language || undefined);
      for (const child of node.getChildren()) child.markDirty();
    },
    { discrete: true },
  );
}

/** 读取块文本，供复制或块级 AI 编辑使用。 */
export function readBlockText(editor: LexicalEditor, blockKey: string): string {
  return editor.getEditorState().read(() => $getNodeByKey(blockKey)?.getTextContent() ?? "");
}

/** 块是否为图片/视频等媒体，决定是否显示媒体工具项。 */
export function isMediaBlock(node: LexicalNode | null | undefined): boolean {
  return $isMarkdownImageNode(node) || $isMarkdownVideoNode(node);
}

export type MarkdownBlockKind = "code" | "media" | "text";

/** 工具条按块类型切换展示项。 */
export function resolveBlockKind(info: MarkdownBlockInfo | null): MarkdownBlockKind {
  if (!info) return "text";
  if (info.type === "code") return "code";
  if (info.type === "markdown-image" || info.type === "markdown-video") return "media";
  return "text";
}
