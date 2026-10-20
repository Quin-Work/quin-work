// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { $convertFromMarkdownString, $convertToMarkdownString } from "@lexical/markdown";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  createEditor,
  type LexicalEditor,
} from "lexical";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import {
  $createMarkdownImageNode,
  $isMarkdownImageNode,
} from "@/library/preview/viewers/MarkdownImageNode.js";
import { MarkdownEditor } from "@/library/preview/viewers/MarkdownEditor.js";
import {
  MARKDOWN_EDITOR_NODES,
  MARKDOWN_EDITOR_THEME,
  MARKDOWN_TRANSFORMERS,
  normalizeMarkdownForImport,
} from "@/library/preview/viewers/markdownEditorConfig.js";
import { MarkdownSelectionToolbar } from "@/library/preview/viewers/MarkdownSelectionToolbar.js";
import { MarkdownBlockMenu } from "@/library/preview/viewers/MarkdownBlockMenu.js";
import { MarkdownBlockHandleMenu } from "@/library/preview/viewers/MarkdownBlockHandleMenu.js";
import { MarkdownOutline } from "@/library/preview/viewers/MarkdownOutline.js";
import {
  applyBlockMenuAction,
  detectSlashMenuQuery,
  filterBlockMenuItems,
} from "@/library/preview/viewers/markdownBlockMenuModel.js";
import {
  MARKDOWN_CODE_LANGUAGES,
  deleteBlock,
  duplicateBlock,
  filterMarkdownCodeLanguages,
  moveBlock,
  setCodeLanguage,
} from "@/library/preview/viewers/markdownBlockActions.js";
import { extractMarkdownOutline } from "@/library/preview/viewers/markdownOutlineModel.js";
import {
  computeToolbarAnchor,
  resolveSelectionAnchor,
  type MarkdownSelectionAnchor,
} from "@/library/preview/viewers/markdownSelectionAnchor.js";

vi.mock("@/library/libraryClipboard.js", () => ({
  writeLibraryClipboardText: vi.fn(async () => true),
}));

function createMarkdownEditor(markdown: string): LexicalEditor {
  const editor = createEditor({
    namespace: "library-markdown-test",
    nodes: [...MARKDOWN_EDITOR_NODES],
    onError: (error: Error) => {
      throw error;
    },
  });
  editor.update(
    () => {
      // 与 MarkdownEditor 使用同一条导入路径，往返断言才能覆盖真实预处理。
      $convertFromMarkdownString(
        normalizeMarkdownForImport(markdown),
        MARKDOWN_TRANSFORMERS,
      );
    },
    { discrete: true },
  );
  return editor;
}

function markdownOf(editor: LexicalEditor): string {
  return editor.getEditorState().read(() => $convertToMarkdownString(MARKDOWN_TRANSFORMERS));
}

function seedSelection(editor: LexicalEditor, text: string): void {
  editor.update(
    () => {
      const root = $getRoot();
      root.clear();
      const paragraph = $createParagraphNode();
      const textNode = $createTextNode(text);
      paragraph.append(textNode);
      root.append(paragraph);
      textNode.select(0, text.length);
    },
    { discrete: true },
  );
}

function renderToolbar(
  editor: LexicalEditor | null,
  anchor: MarkdownSelectionAnchor | null,
) {
  const onAiEdit = vi.fn();
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(MarkdownSelectionToolbar, {
        editor,
        anchor,
        onAiEdit,
        onComment: vi.fn(),
      }),
    ),
  );
  return { onAiEdit };
}

afterEach(() => {
  cleanup();
  window.getSelection()?.removeAllRanges();
  document.body.replaceChildren();
});

describe("Lexical Markdown 往返", () => {
  it("标题/列表/引用/代码/链接/加粗可逆", () => {
    const input = [
      "# 标题",
      "",
      "正文 **加粗** 与 *斜体*、~~删除~~ 和 `行内代码`。",
      "",
      "- 项目一",
      "- 项目二",
      "",
      "1. 第一步",
      "2. 第二步",
      "",
      "> 引用",
      "",
      "```js",
      "const answer = 42;",
      "```",
      "",
      "[链接](https://example.com)",
    ].join("\n");

    const editor = createMarkdownEditor(input);
    const output = markdownOf(editor);

    expect(output).toContain("# 标题");
    expect(output).toContain("**加粗**");
    expect(output).toContain("*斜体*");
    expect(output).toContain("~~删除~~");
    expect(output).toContain("`行内代码`");
    expect(output).toContain("- 项目一");
    expect(output).toContain("1. 第一步");
    expect(output).toContain("> 引用");
    expect(output).toContain("```js");
    expect(output).toContain("const answer = 42;");
    expect(output).toContain("[链接](https://example.com)");

    // 第二次转换必须稳定，证明 Lexical → Markdown 没有持续漂移。
    const secondPass = createMarkdownEditor(output);
    expect(markdownOf(secondPass)).toBe(output);
  });

  it("图片使用自定义 ImageNode 并保持 ![](src) 往返", () => {
    const input = "![shot.png](assets/shot.png)";
    const editor = createMarkdownEditor(input);

    const hasImageNode = editor.getEditorState().read(() => {
      const paragraph = $getRoot().getFirstChild();
      return (
        $isElementNode(paragraph) &&
        paragraph.getChildren().some((child) => $isMarkdownImageNode(child))
      );
    });

    expect(hasImageNode).toBe(true);
    expect(markdownOf(editor)).toBe(input);
  });

  it("图片地址中的空格会编码，且编码后仍可往返", () => {
    const editor = createEditor({
      namespace: "library-markdown-image-space-test",
      nodes: [...MARKDOWN_EDITOR_NODES],
      onError: (error: Error) => {
        throw error;
      },
    });
    editor.update(
      () => {
        const root = $getRoot();
        root.clear();
        const paragraph = $createParagraphNode();
        paragraph.append($createMarkdownImageNode("assets/my shot.png", "my shot.png"));
        root.append(paragraph);
      },
      { discrete: true },
    );

    const output = markdownOf(editor);
    expect(output).toBe("![my shot.png](assets/my%20shot.png)");
    expect(markdownOf(createMarkdownEditor(output))).toBe(output);
  });

  it("2 空格嵌套列表归一为 4 空格并保留层级", () => {
    const input = "- a\n  - b\n    - c";
    const editor = createMarkdownEditor(input);
    const output = markdownOf(editor);

    // 子项不能变成同级：b、c 应分别保留一级、二级缩进。
    expect(output).toContain("- a");
    expect(output).toContain("    - b");
    expect(output).toContain("        - c");
    expect(output).not.toContain("\n- b");

    // 规范化后的输出再次导入必须稳定。
    expect(markdownOf(createMarkdownEditor(output))).toBe(output);
  });

  it("代码围栏 info string 只保留语言，元信息不进入代码正文", () => {
    const input = [
      '```ts title="a" {1,3}',
      "const answer = 42;",
      "```",
      "",
      "```text",
      "  - 代码里的列表样式缩进不能被当作列表改写",
      "```",
    ].join("\n");
    const output = markdownOf(createMarkdownEditor(input));

    expect(output).toContain("```ts");
    expect(output).not.toContain("title=");
    expect(output).not.toContain("{1,3}");
    expect(output).toContain("const answer = 42;");
    // 围栏内以 2 空格开头的 `-` 必须原样保留，不能参与列表缩进归一。
    expect(output).toContain("  - 代码里的列表样式缩进不能被当作列表改写");
  });

  it("图片 alt 含空格或转义方括号时可稳定往返", () => {
    const cases = [
      { input: "![a b](assets/x.png)", alt: "a b" },
      { input: "![a\\]b](assets/x.png)", alt: "a]b" },
    ];

    for (const { input, alt: expectedAlt } of cases) {
      const editor = createMarkdownEditor(input);
      const alt = editor.getEditorState().read(() => {
        const paragraph = $getRoot().getFirstChild();
        if (!$isElementNode(paragraph)) return null;
        const image = paragraph.getChildren().find($isMarkdownImageNode);
        return image ? image.getAlt() : null;
      });

      expect(alt).toBe(expectedAlt);
      const output = markdownOf(editor);
      expect(output).toBe(input);
      expect(markdownOf(createMarkdownEditor(output))).toBe(output);
    }
  });

  it("任务列表导入为 CheckList 并保留勾选状态", () => {
    const editor = createMarkdownEditor("- [ ] 待办\n- [x] 已完成");
    const output = markdownOf(editor);

    expect(output).toContain("- [ ] 待办");
    expect(output).toContain("- [x] 已完成");
  });
});

describe("MarkdownEditor Lexical 集成", () => {
  it("挂载为 WYSIWYG 并支持 Mod-s 立即保存", async () => {
    const onChange = vi.fn();
    const onSave = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownEditor, {
          initialValue: "# 标题\n\n正文",
          onChange,
          onSave,
          onAiEdit: vi.fn(),
          onCopyLink: vi.fn(),
          onComment: vi.fn(),
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("标题");
    });
    expect(screen.getByText("正文")).toBeTruthy();
    // 初始导入不应触发一次无意义的 onChange / 自动保存。
    expect(onChange).not.toHaveBeenCalled();

    const editable = document.querySelector('[contenteditable="true"]');
    expect(editable).not.toBeNull();
    fireEvent.keyDown(editable!, { key: "s", ctrlKey: true });
    expect(onSave).toHaveBeenCalledOnce();
  });

  it("导入的标题进入右侧文档目录", async () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownEditor, {
          initialValue: "# 第一章\n\n正文",
          onChange: vi.fn(),
          onSave: vi.fn(),
          onAiEdit: vi.fn(),
        }),
      ),
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("第一章");
    });
    const trigger = await screen.findByRole("button", { name: "文档目录" });
    fireEvent.click(trigger);
    const panel = screen.getByRole("dialog", { name: "文档目录" });
    expect(within(panel).getByRole("button", { name: "第一章" })).toBeTruthy();
  });

  it("代码块获得语法高亮 token 并保留语言", async () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownEditor, {
          initialValue: "```js\nconst answer = 42;\n```",
          onChange: vi.fn(),
          onSave: vi.fn(),
          onAiEdit: vi.fn(),
          onCopyLink: vi.fn(),
          onComment: vi.fn(),
        }),
      ),
    );

    // 初始导入发生在高亮插件注册之前；插件应主动补一次分词。
    await waitFor(() => {
      expect(document.querySelector(".library-markdown-code-block")).not.toBeNull();
      expect(document.querySelector(".library-token-keyword")).not.toBeNull();
    });
    expect(document.querySelector(".library-markdown-code-block")?.textContent).toContain(
      "const answer = 42;",
    );
    expect(MARKDOWN_EDITOR_THEME.codeHighlight?.keyword).toBe("library-token-keyword");
    expect(MARKDOWN_EDITOR_THEME.codeHighlight?.string).toBe("library-token-string");
  });
});

describe("MarkdownSelectionToolbar 选区定位", () => {
  it("相对编辑器外壳计算选区上方坐标", () => {
    const root = document.createElement("div");
    const host = document.createElement("div");
    const text = document.createElement("span");
    text.textContent = "选区";
    root.appendChild(text);
    host.appendChild(root);
    document.body.appendChild(host);

    const range = document.createRange();
    range.selectNodeContents(text);
    range.getBoundingClientRect = () =>
      ({
        x: 50,
        y: 150,
        left: 50,
        top: 150,
        right: 110,
        bottom: 170,
        width: 60,
        height: 20,
        toJSON: () => ({}),
      }) as DOMRect;
    host.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 100,
        left: 0,
        top: 100,
        right: 500,
        bottom: 500,
        width: 500,
        height: 400,
        toJSON: () => ({}),
      }) as DOMRect;

    expect(computeToolbarAnchor(range, root, host)).toEqual({
      top: 78,
      left: 168,
      placement: "below",
    });

    // 选中范围在编辑器外或已折叠时不得显示工具栏。
    const outside = document.createElement("span");
    outside.textContent = "外部";
    document.body.appendChild(outside);
    const outsideRange = document.createRange();
    outsideRange.selectNodeContents(outside);
    expect(computeToolbarAnchor(outsideRange, root, host)).toBeNull();

    const collapsed = document.createRange();
    collapsed.selectNodeContents(text);
    collapsed.collapse(true);
    expect(computeToolbarAnchor(collapsed, root, host)).toBeNull();
  });

  it("用工具栏尺寸与容器宽高钳制 top/left", () => {
    const root = document.createElement("div");
    const host = document.createElement("div");
    const text = document.createElement("span");
    text.textContent = "选区";
    root.appendChild(text);
    host.appendChild(root);
    document.body.appendChild(host);

    host.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 200,
        bottom: 120,
        width: 200,
        height: 120,
        toJSON: () => ({}),
      }) as DOMRect;
    const range = document.createRange();
    range.selectNodeContents(text);
    range.getBoundingClientRect = () =>
      ({
        x: 190,
        y: 40,
        left: 190,
        top: 40,
        right: 230,
        bottom: 60,
        width: 40,
        height: 20,
        toJSON: () => ({}),
      }) as DOMRect;

    // 水平方向按工具栏半宽留边，右缘不得越界；垂直方向贴顶时压回容器内。
    expect(
      computeToolbarAnchor(range, root, host, { width: 160, height: 40 }),
    ).toEqual({ top: 68, left: 112, placement: "below" });
  });

  it("从 window selection 读取非空 Range", () => {
    const root = document.createElement("div");
    const host = document.createElement("div");
    const text = document.createElement("span");
    text.textContent = "选区";
    root.appendChild(text);
    host.appendChild(root);
    document.body.appendChild(host);

    const range = document.createRange();
    range.selectNodeContents(text);
    range.getBoundingClientRect = () =>
      ({
        x: 20,
        y: 220,
        left: 20,
        top: 220,
        right: 60,
        bottom: 240,
        width: 40,
        height: 20,
        toJSON: () => ({}),
      }) as DOMRect;
    host.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 100,
        left: 0,
        top: 100,
        right: 400,
        bottom: 400,
        width: 400,
        height: 300,
        toJSON: () => ({}),
      }) as DOMRect;
    window.getSelection()?.addRange(range);

    expect(resolveSelectionAnchor(root, host)).toEqual({
      top: 112,
      left: 168,
      placement: "above",
    });
  });
});

describe("MarkdownSelectionToolbar 渲染与命令", () => {
  it("只有 editor 与锚点同时存在时才渲染，并只保留 WorkBuddy 动作", () => {
    const editor = createMarkdownEditor("");
    seedSelection(editor, "选区");

    renderToolbar(editor, null);
    expect(screen.queryByRole("toolbar")).toBeNull();
    cleanup();

    renderToolbar(null, { top: 20, left: 20 });
    expect(screen.queryByRole("toolbar")).toBeNull();
    cleanup();

    renderToolbar(editor, { top: 20, left: 20 });
    expect(screen.getByRole("toolbar")).toBeTruthy();

    // WorkBuddy 悬浮工具栏：AI 编辑 | 块类型 | 字符格式 | 链接/行内代码 | 颜色 | 评论。
    for (const label of [
      "AI 编辑",
      "块类型",
      "加粗",
      "斜体",
      "下划线",
      "删除线",
      "链接",
      "行内代码",
      "文字颜色",
      "评论",
    ]) {
      expect(screen.getByRole("button", { name: label })).toBeTruthy();
    }
    // 旧动作已移除，不能以任何形式常驻。
    for (const label of [
      "增加缩进",
      "减少缩进",
      "复制链接",
      "创建副本",
      "复制",
      "剪切",
      "删除",
    ]) {
      expect(screen.queryByRole("button", { name: label })).toBeNull();
    }
  });

  it("加粗通过 Lexical Selection API 修改 Markdown", () => {
    const editor = createMarkdownEditor("");
    seedSelection(editor, "选中文本");
    renderToolbar(editor, { top: 20, left: 20 });

    fireEvent.click(screen.getByRole("button", { name: "加粗" }));

    expect(markdownOf(editor)).toBe("**选中文本**");
  });

  it("下划线在编辑器内可见，但写回 Markdown 时降级且不丢文本", () => {
    const editor = createMarkdownEditor("");
    seedSelection(editor, "带下划线");
    renderToolbar(editor, { top: 20, left: 20 });

    fireEvent.click(screen.getByRole("button", { name: "下划线" }));

    expect(
      editor.getEditorState().read(() => $getRoot().getAllTextNodes()[0]?.hasFormat("underline")),
    ).toBe(true);
    // Markdown 没有下划线语法：导出为纯文本，但文本不能丢。
    expect(markdownOf(editor)).toBe("带下划线");
  });

  it("链接菜单把选区包成 Markdown 链接，并拒绝危险协议", () => {
    const editor = createMarkdownEditor("");
    seedSelection(editor, "示例");
    renderToolbar(editor, { top: 20, left: 20 });

    fireEvent.click(screen.getByRole("button", { name: "链接" }));
    const input = screen.getByRole("textbox", { name: "链接" });
    fireEvent.change(input, { target: { value: "example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "应用" }));
    expect(markdownOf(editor)).toBe("[示例](https://example.com)");

    cleanup();
    const unsafeEditor = createMarkdownEditor("");
    seedSelection(unsafeEditor, "危险");
    renderToolbar(unsafeEditor, { top: 20, left: 20 });
    fireEvent.click(screen.getByRole("button", { name: "链接" }));
    fireEvent.change(screen.getByRole("textbox", { name: "链接" }), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "应用" }));
    expect(screen.getByRole("alert").textContent).toContain("http(s)");
    expect(markdownOf(unsafeEditor)).toBe("危险");
  });

  it("AI 编辑调用现有回调", () => {
    const editor = createMarkdownEditor("");
    seedSelection(editor, "选中文本");
    const callbacks = renderToolbar(editor, { top: 20, left: 20 });

    fireEvent.click(screen.getByRole("button", { name: "AI 编辑" }));
    expect(callbacks.onAiEdit).toHaveBeenCalledWith("选中文本");
  });
});

describe("宽松 Markdown 兼容", () => {
  it("去掉强调标记内部的空白，避免 WYSIWYG 残留星号", () => {
    const editor = createMarkdownEditor("🤖 **WorkBuddy资料库全新升级 **🤖 ddd");
    expect(markdownOf(editor)).toContain("**WorkBuddy资料库全新升级**");
    expect(markdownOf(editor)).not.toContain("升级 **");
  });
});

describe("扩展块（表格/公式/高亮/折叠/分栏）", () => {
  it("GFM 表格往返为表格块", () => {
    const editor = createMarkdownEditor(
      ["| 名称 | 数量 |", "| --- | --- |", "| A | 1 |", "| B | 2 |"].join("\n"),
    );
    const markdown = markdownOf(editor);
    expect(markdown).toContain("| 名称 | 数量 |");
    expect(markdown).toContain("| A | 1 |");
  });

  it("公式、高亮块、折叠块与分栏均可往返", () => {
    const equation = markdownOf(createMarkdownEditor("$$\nE = mc^2\n$$"));
    expect(equation).toContain("$$\nE = mc^2\n$$");

    const callout = markdownOf(createMarkdownEditor("> [!TIP]\n> 提示内容"));
    expect(callout).toContain("> [!TIP]");
    expect(callout).toContain("> 提示内容");

    const toggle = markdownOf(
      createMarkdownEditor("<details>\n<summary>标题</summary>\n\n内容\n\n</details>"),
    );
    expect(toggle).toContain("<summary>标题</summary>");
    expect(toggle).toContain("内容");

    const columns = markdownOf(
      createMarkdownEditor(
        [
          '<div data-quin-columns="2">',
          "<div data-quin-column>",
          "第一栏",
          "</div>",
          "<div data-quin-column>",
          "第二栏",
          "</div>",
          "</div>",
        ].join("\n"),
      ),
    );
    expect(columns).toContain('data-quin-columns="2"');
    expect(columns).toContain("第一栏");
    expect(columns).toContain("第二栏");
  });
});

describe("视频块与块级操作", () => {
  it("HTML video 块可反向导入并稳定导出", () => {
    const editor = createMarkdownEditor('<video src="assets/clip.mp4"></video>');
    expect(markdownOf(editor)).toContain('<video src="assets/clip.mp4"></video>');
  });

  it("按斜杠偏移删除触发文本并保留前缀", () => {
    const editor = createMarkdownEditor("前缀 /h2");
    const blockKey = editor
      .getEditorState()
      .read(() => $getRoot().getFirstChild()?.getKey() ?? "");
    expect(applyBlockMenuAction(editor, blockKey, "h2", true, 3)).toBe("applied");
    expect(markdownOf(editor)).toBe("## 前缀 ");
  });

  it("支持移动、复制、删除与代码语言切换", () => {
    const editor = createMarkdownEditor("第一段\n\n第二段");
    const keys = editor.getEditorState().read(() =>
      $getRoot().getChildren().map((node) => node.getKey()),
    );
    moveBlock(editor, keys[0]!, keys[1]!, "after");
    expect(markdownOf(editor)).toBe("第二段\n\n第一段");

    duplicateBlock(editor, keys[0]!);
    expect(markdownOf(editor).match(/第一段/gu)).toHaveLength(2);

    deleteBlock(editor, keys[1]!);
    expect(markdownOf(editor)).not.toContain("第二段");

    const codeEditor = createMarkdownEditor("```\nconst a = 1;\n```");
    const codeKey = codeEditor
      .getEditorState()
      .read(() => $getRoot().getFirstChild()?.getKey() ?? "");
    setCodeLanguage(codeEditor, codeKey, "typescript");
    expect(markdownOf(codeEditor)).toContain("```typescript");
  });
});

describe("斜杠菜单与块菜单", () => {
  it("取光标前最后一个 /、query 不超 20 且光标在文末", () => {
    expect(detectSlashMenuQuery("/", 1)).toBe("");
    expect(detectSlashMenuQuery("/h", 2)).toBe("h");
    expect(detectSlashMenuQuery("/h", 1)).toBeNull();
    expect(detectSlashMenuQuery("a/b", 3)).toBe("b");
    expect(detectSlashMenuQuery("正文/", 3)).toBe("");
    expect(detectSlashMenuQuery("正文/h1", 5)).toBe("h1");
    expect(detectSlashMenuQuery("/h 标题", 5)).toBeNull();
    expect(detectSlashMenuQuery(`/${"a".repeat(20)}`, 21)).toBe("a".repeat(20));
    expect(detectSlashMenuQuery(`/${"a".repeat(21)}`, 22)).toBeNull();
  });

  it("支持中英文过滤", () => {
    expect(filterBlockMenuItems("h3").map((item) => item.id)).toEqual(["h3"]);
    expect(filterBlockMenuItems("标题").map((item) => item.id)).toEqual([
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
    ]);
    expect(filterBlockMenuItems("图片").map((item) => item.id)).toEqual(["image"]);
    expect(filterBlockMenuItems("视频").map((item) => item.id)).toEqual(["video"]);
    expect(filterBlockMenuItems("表格").map((item) => item.id)).toEqual(["table"]);
    expect(filterBlockMenuItems("公式").map((item) => item.id)).toEqual(["equation"]);
    expect(filterBlockMenuItems("折叠").map((item) => item.id)).toEqual(["toggle"]);
    expect(filterBlockMenuItems("分栏").map((item) => item.id)).toEqual(["columns"]);
    expect(filterBlockMenuItems("表情").map((item) => item.id)).toEqual(["emoji"]);
    expect(filterBlockMenuItems("task").map((item) => item.id)).toEqual(["check"]);
    expect(filterBlockMenuItems("分割").map((item) => item.id)).toEqual(["divider"]);
  });

  it("选择动作会清掉斜杠并转换当前块", () => {
    const editor = createMarkdownEditor("/");
    const blockKey = editor
      .getEditorState()
      .read(() => $getRoot().getFirstChild()?.getKey() ?? "");
    expect(applyBlockMenuAction(editor, blockKey, "h2", true)).toBe("applied");
    expect(editor.getEditorState().read(() => $getRoot().getFirstChild()?.getType())).toBe(
      "heading",
    );
  });

  it("列表、分割线与占位动作都有明确结果", () => {
    const listEditor = createMarkdownEditor("条目");
    const listKey = listEditor
      .getEditorState()
      .read(() => $getRoot().getFirstChild()?.getKey() ?? "");
    expect(applyBlockMenuAction(listEditor, listKey, "bullet", false)).toBe("applied");
    expect(markdownOf(listEditor)).toBe("- 条目");

    const dividerEditor = createMarkdownEditor("分隔");
    const dividerKey = dividerEditor
      .getEditorState()
      .read(() => $getRoot().getFirstChild()?.getKey() ?? "");
    expect(applyBlockMenuAction(dividerEditor, dividerKey, "divider", false)).toBe("applied");
    expect(markdownOf(dividerEditor)).toContain("---");

    const placeholderEditor = createMarkdownEditor("/");
    const placeholderKey = placeholderEditor
      .getEditorState()
      .read(() => $getRoot().getFirstChild()?.getKey() ?? "");
    expect(applyBlockMenuAction(placeholderEditor, placeholderKey, "image", true)).toBe(
      "placeholder",
    );
    expect(markdownOf(placeholderEditor)).toBe("");
  });

  it("块菜单组件支持过滤、键盘选择与 Escape", () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownBlockMenu, {
          query: "h3",
          position: { top: 10, left: 10 },
          onSelect,
          onClose,
        }),
      ),
    );

    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(1);
    expect(items[0]?.textContent).toContain("标题 3");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "h3" }));

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("无匹配项时不渲染菜单项", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownBlockMenu, {
          query: "完全不存在的块",
          position: { top: 10, left: 10 },
          onSelect: vi.fn(),
          onClose: vi.fn(),
        }),
      ),
    );
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0);
    expect(screen.getByText("没有匹配的块")).toBeTruthy();
  });
});

describe("文档目录", () => {
  it("提取 H1-H6 并跳过围栏代码与空标题", () => {
    const markdown = [
      "# 第一章",
      "",
      "```ts",
      "# 代码注释不是标题",
      "```",
      "",
      "## 第二节 ##",
      "####### 不是标题",
      "### ",
      "### 深层",
    ].join("\n");
    expect(extractMarkdownOutline(markdown)).toEqual([
      { index: 0, level: 1, text: "第一章" },
      { index: 1, level: 2, text: "第二节" },
      { index: 2, level: 3, text: "深层" },
    ]);
  });

  it("点击标题回调带出索引", () => {
    const onSelect = vi.fn();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownOutline, {
          items: [
            { index: 0, level: 1, text: "第一章" },
            { index: 1, level: 2, text: "第二节" },
          ],
          activeIndex: 0,
          onSelect,
        }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "文档目录" }));
    fireEvent.click(screen.getByRole("button", { name: "第二节" }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ index: 1 }));
  });

  it("无标题时不渲染目录", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownOutline, { items: [], activeIndex: null, onSelect: vi.fn() }),
      ),
    );
    expect(screen.queryByLabelText("文档目录")).toBeNull();
  });
});

describe("块菜单与手柄菜单", () => {
  it("斜杠/加号菜单顶部是块类型宫格，下方保留基础块列表", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownBlockMenu, {
          query: "",
          position: { top: 10, left: 10 },
          onSelect: vi.fn(),
          onClose: vi.fn(),
        }),
      ),
    );

    expect(document.querySelector(".library-markdown-block-picker")).not.toBeNull();
    expect(screen.getByText("基础块")).toBeTruthy();
    expect(screen.getAllByText("文本").length).toBeGreaterThan(0);
    expect(screen.getByText("/wb")).toBeTruthy();
    expect(screen.getByText("/bt1")).toBeTruthy();
  });

  it("缩进和对齐以右侧飞出的二级菜单展示", () => {
    const editor = createMarkdownEditor("对齐测试");
    const blockKey = editor.getEditorState().read(() => $getRoot().getFirstChild()!.getKey());
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownBlockHandleMenu, {
          editor,
          blockKey,
          position: { top: 10, left: 10 },
          onClose: vi.fn(),
          onAiEdit: vi.fn(),
          onComment: vi.fn(),
          onToast: vi.fn(),
        }),
      ),
    );

    fireEvent.click(screen.getByRole("menuitem", { name: /缩进和对齐/u }));
    expect(document.querySelector(".library-markdown-block-handle-flyout")).not.toBeNull();
    expect(screen.getByText("增加缩进")).toBeTruthy();
    expect(screen.getByText("居中对齐")).toBeTruthy();
  });
});

describe("代码块语言搜索", () => {
  it("覆盖 WorkBuddy 下拉中的语言", () => {
    const labels = MARKDOWN_CODE_LANGUAGES.map((option) => option.label);
    for (const expected of [
      "Plain Text",
      "Formula (TeX)",
      "Assembly",
      "COBOL",
      "HTMLBars",
      "OpenGL Shading Language",
      "Properties",
      "TOML",
      "Thrift",
      "TypeScript",
    ]) {
      expect(labels).toContain(expected);
    }
  });

  it("按标签、语言 id 与缩写搜索", () => {
    expect(filterMarkdownCodeLanguages("to").map((option) => option.label)).toEqual(
      expect.arrayContaining(["TOML", "AutoHotkey", "AutoIt"]),
    );
    expect(filterMarkdownCodeLanguages("py").map((option) => option.value)).toContain("python");
    expect(filterMarkdownCodeLanguages("ts").map((option) => option.value)).toEqual(
      expect.arrayContaining(["typescript", "tsx"]),
    );
    expect(filterMarkdownCodeLanguages("搜索不到的语言")).toEqual([]);
  });
});
