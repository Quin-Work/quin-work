// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { $convertToMarkdownString } from "@lexical/markdown";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
} from "lexical";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { MarkdownViewer } from "@/library/preview/viewers/MarkdownViewer.js";
import { normalizeMarkdownInput } from "@/library/preview/viewers/markdownPreprocess.js";
import { MarkdownSelectionToolbar } from "@/library/preview/viewers/MarkdownSelectionToolbar.js";
import {
  MARKDOWN_EDITOR_NODES,
  MARKDOWN_TRANSFORMERS,
} from "@/library/preview/viewers/markdownEditorConfig.js";
import { resolveLibraryAssetName } from "@/library/preview/LibraryPreviewContext.js";
import { HtmlViewer } from "@/library/preview/viewers/HtmlViewer.js";
import { resolveLibraryCodeLanguage } from "@/library/preview/libraryCodeLanguage.js";
import {
  buildMarkdownImageSnippet,
  imageFileBase64,
  insertMarkdownImageFromFile,
  resolvePastedImageName,
} from "@/library/preview/viewers/markdownImagePaste.js";

/**
 * 编辑器在 jsdom 下不参与本文件的接线测试，用 contenteditable div 替代；
 * 只验证 MarkdownViewer 的接线（始终 WYSIWYG、自动保存）。
 */
vi.mock("@/library/preview/viewers/MarkdownEditor.js", async () => {
  const { createElement: create } = await import("react");
  type MockEditorProps = {
    initialValue: string;
    onChange(value: string): void;
    onSave(): void;
  };
  return {
    MarkdownEditor: ({ initialValue, onChange, onSave }: MockEditorProps) =>
      create(
        "div",
        {
          "data-testid": "markdown-editor",
          contentEditable: true,
          suppressContentEditableWarning: true,
          onInput: (event: { currentTarget: HTMLElement }) =>
            onChange(event.currentTarget.textContent ?? ""),
          onKeyDown: (event: {
            key: string;
            ctrlKey: boolean;
            metaKey: boolean;
            preventDefault(): void;
          }) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "s") {
              event.preventDefault();
              onSave();
            }
          },
        },
        initialValue,
      ),
  };
});

afterEach(cleanup);

describe("MarkdownViewer", () => {
  it("renders markdown and strips scripts", () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownViewer, {
          text: "# 标题\n\n**加粗**\n\n<script>alert(1)</script>",
          fileName: "a.md",
        }),
      ),
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("标题");
    expect(screen.getByText("加粗").tagName).toBe("STRONG");
    expect(screen.queryByText("alert(1)")).toBeNull();
  });

  it("支持 GFM 删除线与数学公式，并移除危险属性", () => {
    const { container } = render(
      createElement(MarkdownViewer, {
        text: "~~旧价~~\n\n公式 $a^2+b^2=c^2$\n\n<img src=\"x\" onerror=\"alert(1)\">",
        fileName: "b.md",
      }),
    );

    expect(container.querySelector("del")?.textContent).toBe("旧价");
    expect(container.querySelector(".katex")).not.toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
  });

  it("移除危险标签与 javascript: 链接（不是转义展示源码）", () => {
    const { container } = render(
      createElement(MarkdownViewer, {
        text: [
          '<iframe srcdoc="x"></iframe>',
          '<form action="/steal"><input name="q"></form>',
          "<script>alert(1)</script>",
          "[恶意链接](javascript:alert(1))",
        ].join("\n\n"),
        fileName: "danger.md",
      }),
    );

    // DOM 断言：危险元素绝不能进入渲染树。
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector("input")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    // 协议白名单生效：javascript: 链接不可点击（href 被移除）。
    expect(container.querySelector("a[href^='javascript:']")).toBeNull();
    expect(container.querySelector("a[href]")).toBeNull();
    // 原始 HTML 不能以转义文本回显；去掉 sanitize 时此处会失败。
    expect(container.textContent).not.toContain("iframe");
    expect(container.textContent).not.toContain("srcdoc");
    expect(container.textContent).not.toContain("alert(1)");
  });
});

describe("MarkdownViewer 外链", () => {
  it("点击 http(s) 链接交给 openExternalUrl，且不使用 target=_blank", () => {
    const openExternalUrl = vi.fn();
    const { container } = render(
      createElement(MarkdownViewer, {
        text: "[示例](https://example.com/a)",
        fileName: "a.md",
        openExternalUrl,
      }),
    );

    const link = container.querySelector("a");
    expect(link).not.toBeNull();
    expect(link?.getAttribute("target")).toBeNull();
    expect(link?.getAttribute("rel")).toBeNull();

    fireEvent.click(link!);
    expect(openExternalUrl).toHaveBeenCalledWith("https://example.com/a");
  });

  it("相对链接被拦截，不交给平台打开", () => {
    const openExternalUrl = vi.fn();
    const { container } = render(
      createElement(MarkdownViewer, {
        text: "[另一个文件](./other.md)",
        fileName: "a.md",
        openExternalUrl,
      }),
    );

    fireEvent.click(container.querySelector("a")!);
    expect(openExternalUrl).not.toHaveBeenCalled();
  });
});

describe("MarkdownViewer 始终 WYSIWYG", () => {
  it("不再渲染编辑/预览切换，始终出现可编辑内容并自动保存", async () => {
    const onSave = vi.fn(async () => undefined);
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownViewer, {
          text: "初始内容",
          fileName: "a.md",
          onSave,
        }),
      ),
    );

    // 有 onSave 时直接进入编辑器，没有模式切换按钮。
    expect(screen.queryByRole("button", { name: "编辑" })).toBeNull();
    expect(screen.queryByRole("button", { name: "预览" })).toBeNull();
    const editor = await screen.findByTestId("markdown-editor");
    expect(editor.getAttribute("contenteditable")).toBe("true");
    // 编辑器旁不渲染 ReactMarkdown 预览。
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();

    editor.textContent = "# 新标题";
    fireEvent.input(editor);

    // 800ms 防抖后自动保存，无需切回预览。
    await waitFor(() => expect(onSave).toHaveBeenCalledWith("# 新标题"), {
      timeout: 2500,
    });
  });

  it("保存失败时显示 library.saveFailed 提示", async () => {
    const onSave = vi.fn(async () => {
      throw new Error("disk full");
    });
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(MarkdownViewer, {
          text: "初始内容",
          fileName: "a.md",
          onSave,
        }),
      ),
    );

    const editor = await screen.findByTestId("markdown-editor");
    editor.textContent = "新内容";
    fireEvent.input(editor);

    expect((await screen.findByRole("alert", {}, { timeout: 2500 })).textContent).toContain(
      "保存失败，请重试",
    );
  });
});

describe("MarkdownViewer 图片解析", () => {
  it("assets 相对路径经 resolveImageSrc 解析并以 data URL 渲染", async () => {
    const resolveImageSrc = vi.fn(async () => "data:image/png;base64,QUJD");
    const { container } = render(
      createElement(MarkdownViewer, {
        text: "![x](assets/a.png)",
        fileName: "a.md",
        resolveImageSrc,
      }),
    );

    await waitFor(() => expect(resolveImageSrc).toHaveBeenCalledWith("assets/a.png"));
    await waitFor(() => {
      expect(container.querySelector("img")?.src).toBe("data:image/png;base64,QUJD");
    });
  });

  it("http(s) 与 data 地址直接透传，不调用解析函数", () => {
    const resolveImageSrc = vi.fn(async (src: string) => src);
    const { container } = render(
      createElement(MarkdownViewer, {
        text: [
          "![a](https://example.com/a.png)",
          "![b](data:image/png;base64,QUJD)",
        ].join("\n\n"),
        fileName: "a.md",
        resolveImageSrc,
      }),
    );

    const sources = [...container.querySelectorAll("img")].map((image) =>
      image.getAttribute("src"),
    );
    expect(sources).toEqual(["https://example.com/a.png", "data:image/png;base64,QUJD"]);
    expect(resolveImageSrc).not.toHaveBeenCalled();
  });

  it("src 变化时立即清空旧结果，过期的异步结果不回写", async () => {
    let resolveFirst: ((value: string) => void) | undefined;
    const resolveImageSrc = vi.fn(
      (src: string) =>
        new Promise<string>((resolve) => {
          if (src === "assets/a.png") resolveFirst = resolve;
        }),
    );
    const { container, rerender } = render(
      createElement(MarkdownViewer, {
        text: "![a](assets/a.png)",
        fileName: "a.md",
        resolveImageSrc,
      }),
    );

    await waitFor(() => expect(resolveImageSrc).toHaveBeenCalledWith("assets/a.png"));
    await act(async () => {
      resolveFirst?.("data:image/png;base64,OLD");
    });
    expect(container.querySelector("img")?.src).toBe("data:image/png;base64,OLD");

    rerender(
      createElement(MarkdownViewer, {
        key: "second",
        text: "![b](assets/b.png)",
        fileName: "a.md",
        resolveImageSrc,
      }),
    );
    await waitFor(() => expect(resolveImageSrc).toHaveBeenCalledWith("assets/b.png"));
    await waitFor(() => {
      expect(container.querySelector("img")?.getAttribute("src")).toBe("assets/b.png");
    });

    // 旧图请求晚到也不能覆盖新图。
    await act(async () => {
      resolveFirst?.("data:image/png;base64,LATE");
    });
    expect(container.querySelector("img")?.getAttribute("src")).toBe("assets/b.png");
  });
});

describe("Markdown 图片粘贴", () => {
  it("按文件名与 assets 相对路径生成图片语法", () => {
    expect(buildMarkdownImageSnippet("shot.png", "assets/shot.png")).toBe(
      "![shot.png](assets/shot.png)",
    );
  });

  it("转义 alt 文本中的方括号与反斜杠，避免破坏语法", () => {
    expect(buildMarkdownImageSnippet("a[1]\\b.png", "assets/a_1__b.png")).toBe(
      "![a\\[1\\]\\\\b.png](assets/a_1__b.png)",
    );
  });

  it("从 File 读取 base64，并为无名/无扩展名文件补全名称", async () => {
    const png = new File([new Uint8Array([65, 66, 67])], "", { type: "image/png" });
    expect(await imageFileBase64(png)).toBe("QUJD");
    expect(resolvePastedImageName(png)).toBe("pasted-image.png");

    const jpeg = new File([new Uint8Array([1])], "截图", { type: "image/jpeg" });
    expect(resolvePastedImageName(jpeg)).toBe("截图.jpg");

    const named = new File([new Uint8Array([1])], "custom.webp", { type: "image/png" });
    expect(resolvePastedImageName(named)).toBe("custom.webp");
  });

  it("完整链路：调用 writeAsset 后把 assets 语法插入编辑器", async () => {
    const dispatch = vi.fn();
    const focus = vi.fn();
    const view = {
      state: { selection: { main: { from: 3, to: 5 } } },
      dispatch,
      focus,
    };
    const writeAsset = vi.fn(async () => "assets/shot.png");
    const file = new File([new Uint8Array([65, 66, 67])], "shot.png", {
      type: "image/png",
    });

    await expect(insertMarkdownImageFromFile({ file, view, writeAsset })).resolves.toBe(true);

    expect(writeAsset).toHaveBeenCalledWith("QUJD", "shot.png");
    const snippet = "![shot.png](assets/shot.png)";
    expect(dispatch).toHaveBeenCalledWith({
      changes: { from: 3, to: 5, insert: snippet },
      selection: { anchor: 3 + snippet.length },
    });
    expect(focus).toHaveBeenCalledOnce();
  });

  it("writeAsset 失败或抛错时返回 false 且不插入任何内容", async () => {
    const makeView = () => {
      const dispatch = vi.fn();
      return { view: { state: { selection: { main: { from: 0, to: 0 } } }, dispatch, focus: vi.fn() }, dispatch };
    };
    const file = new File([new Uint8Array([1])], "broken.png", { type: "image/png" });

    const rejected = makeView();
    await expect(
      insertMarkdownImageFromFile({
        file,
        view: rejected.view,
        writeAsset: async () => {
          throw new Error("disk full");
        },
      }),
    ).resolves.toBe(false);
    expect(rejected.dispatch).not.toHaveBeenCalled();

    const empty = makeView();
    await expect(
      insertMarkdownImageFromFile({
        file,
        view: empty.view,
        writeAsset: async () => null,
      }),
    ).resolves.toBe(false);
    expect(empty.dispatch).not.toHaveBeenCalled();
  });
});

describe("resolveLibraryAssetName", () => {
  it("只接受 assets/ 与 ./assets/，拒绝根相对与远程地址", () => {
    expect(resolveLibraryAssetName("assets/a.png")).toBe("a.png");
    expect(resolveLibraryAssetName("./assets/a.png")).toBe("a.png");
    expect(resolveLibraryAssetName("/assets/a.png")).toBeNull();
    expect(resolveLibraryAssetName("../assets/a.png")).toBeNull();
    expect(resolveLibraryAssetName("https://example.com/assets/a.png")).toBeNull();
  });
});

describe("normalizeMarkdownInput", () => {
  it("截断超长重复字符", () => {
    const text = normalizeMarkdownInput("a".repeat(500));
    // 保留 200 个原字符 + 省略提示，不能继续膨胀到 500。
    expect(text.startsWith("a".repeat(200))).toBe(true);
    expect(text).toContain("chars omitted");
    expect(text.length).toBeLessThan(500);
  });

  it("把 LaTeX 括号语法归一为 $ 语法", () => {
    expect(normalizeMarkdownInput("\\[a+b\\]")).toContain("$$a+b$$");
    expect(normalizeMarkdownInput("\\(a+b\\)")).toContain("$a+b$");
  });

  it("为紧贴段落的分隔线补空行，避免误判 setext 标题", () => {
    expect(normalizeMarkdownInput("段落\n---\n后文")).toBe("段落\n\n---\n后文");
  });

  it("fenced code 内的公式括号、分隔线与超长重复字符保持原样", () => {
    const fenced = ["```text", "\\(x\\)", "\\[y\\]", "---", "z".repeat(300), "```"].join("\n");
    expect(normalizeMarkdownInput(fenced)).toBe(fenced);
  });

  it("inline code 内的公式括号与超长重复字符保持原样", () => {
    const inline = `\`\\(x\\)\` 与 \`\\[y\\]\` 与 \`---\` 与 \`${"z".repeat(300)}\``;
    expect(normalizeMarkdownInput(`说明：${inline}`)).toBe(`说明：${inline}`);
  });

  it("fenced code 之外的正文仍正常预处理", () => {
    const input = "段落\n---\n```\n\\(x\\)\n---\n```\n\\[z\\]";
    const output = normalizeMarkdownInput(input);
    expect(output).toContain("段落\n\n---");
    expect(output).toContain("```\n\\(x\\)\n---\n```");
    expect(output).toContain("$$z$$");
  });

  it("含 inline code 的段落后的分隔线也会补空行", () => {
    expect(normalizeMarkdownInput("段落 `code`\n---\n后文")).toBe("段落 `code`\n\n---\n后文");
  });
});

/**
 * Lexical 工具栏测试：用 headless editor 验证「选区 → 命令 → Markdown」链路，
 * 不再依赖源码编辑器的 view/state 结构。
 */
function createToolbarEditor(text: string): LexicalEditor {
  const editor = createEditor({
    namespace: "library-markdown-viewer-toolbar",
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
      const textNode = $createTextNode(text);
      paragraph.append(textNode);
      root.append(paragraph);
      textNode.select(0, text.length);
    },
    { discrete: true },
  );
  return editor;
}

function renderToolbar(editor: LexicalEditor) {
  const onAiEdit = vi.fn();
  render(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(MarkdownSelectionToolbar, {
        editor,
        anchor: { top: 20, left: 20 },
        onAiEdit,
      }),
    ),
  );
  return { onAiEdit };
}

function toolbarMarkdown(editor: LexicalEditor): string {
  return editor.getEditorState().read(() => $convertToMarkdownString(MARKDOWN_TRANSFORMERS));
}

describe("MarkdownSelectionToolbar", () => {
  it("applies bold through the Lexical selection API", () => {
    const boldEditor = createToolbarEditor("文本");
    renderToolbar(boldEditor);
    fireEvent.click(screen.getByRole("button", { name: "加粗" }));
    expect(toolbarMarkdown(boldEditor)).toBe("**文本**");
  });

  it("passes the selected text to AI edit", () => {
    const editor = createToolbarEditor("选中文本");
    const { onAiEdit } = renderToolbar(editor);
    fireEvent.click(screen.getByRole("button", { name: "AI 编辑" }));
    expect(onAiEdit).toHaveBeenCalledWith("选中文本");
  });
});

describe("resolveLibraryCodeLanguage", () => {
  it("覆盖常见扩展名并忽略大小写", () => {
    expect(resolveLibraryCodeLanguage("ts")).toBe("typescript");
    expect(resolveLibraryCodeLanguage("TSX")).toBe("tsx");
    expect(resolveLibraryCodeLanguage("h")).toBe("c");
    expect(resolveLibraryCodeLanguage("hpp")).toBe("cpp");
    expect(resolveLibraryCodeLanguage("yml")).toBe("yaml");
    expect(resolveLibraryCodeLanguage("py")).toBe("python");
  });

  it("覆盖补充的代码扩展名", () => {
    expect(resolveLibraryCodeLanguage("styl")).toBe("stylus");
    expect(resolveLibraryCodeLanguage("m")).toBe("matlab");
    expect(resolveLibraryCodeLanguage("graphql")).toBe("graphql");
    expect(resolveLibraryCodeLanguage("gql")).toBe("graphql");
    expect(resolveLibraryCodeLanguage("proto")).toBe("proto");
    expect(resolveLibraryCodeLanguage("scala")).toBe("scala");
    expect(resolveLibraryCodeLanguage("ex")).toBe("elixir");
    expect(resolveLibraryCodeLanguage("exs")).toBe("elixir");
    expect(resolveLibraryCodeLanguage("erl")).toBe("erlang");
    expect(resolveLibraryCodeLanguage("pas")).toBe("pascal");
    expect(resolveLibraryCodeLanguage("vb")).toBe("vb");
    expect(resolveLibraryCodeLanguage("asm")).toBe("asm");
    expect(resolveLibraryCodeLanguage("diff")).toBe("diff");
    expect(resolveLibraryCodeLanguage("patch")).toBe("diff");
    expect(resolveLibraryCodeLanguage("svelte")).toBe("svelte");
    expect(resolveLibraryCodeLanguage("astro")).toBe("astro");
    expect(resolveLibraryCodeLanguage("xhtml")).toBe("html");
    expect(resolveLibraryCodeLanguage("mhtml")).toBe("html");
  });

  it("未知扩展名回落为 text", () => {
    expect(resolveLibraryCodeLanguage("unknown")).toBe("text");
    expect(resolveLibraryCodeLanguage("")).toBe("text");
  });
});

describe("HtmlViewer", () => {
  it("使用 sandbox 空字符串的 iframe 渲染 HTML", () => {
    render(createElement(HtmlViewer, { text: "<h1>hi</h1>", fileName: "a.html" }));

    const frame = screen.getByTitle("a.html") as HTMLIFrameElement;
    expect(frame.tagName).toBe("IFRAME");
    // sandbox="" 同时禁用脚本、表单与同源访问。
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.srcdoc).toBe("<h1>hi</h1>");
    // 不向远程子资源泄露来源页面地址。
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  });
});
