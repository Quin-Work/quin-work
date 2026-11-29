import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPromptWithWebElementContexts,
  createWebElementContextId,
  dispatchWebElementContextAddToChat,
  getWebElementContextWorkspaceKey,
  isWebElementContextAddToChatEvent,
  isWebElementContextPayload,
  isWebElementContextRemoveFromChatEvent,
  parsePromptWebElementContexts,
  WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT,
  WEB_ELEMENT_CONTEXT_REMOVE_FROM_CHAT_EVENT,
  type WebElementContextComposerAttachment,
  type WebElementContextPayload,
} from "../src/lib/webElementContext.js";

/**
 * 网页元素上下文的可观察契约，分三段：
 *
 * 1. **身份与守卫**：`workspaceIdentity?.trim() || workspacePath` 是仓库统一的身份键；
 *    事件守卫只认「同名事件 + detail 为对象」，payload 守卫只认三个非空字符串加一个数字时间戳，
 *    其余字段（含标题）允许为空；
 * 2. **prompt 序列化**：元素块追加在正文之后，字段先 trim，超长截断到 8000 字符并打标记；
 *    标签名转小写、rect 取整、标题缺省降级为 (untitled)、空的可选字段不产生对应行；
 * 3. **prompt 回解析**：块合法时正文与元素分离，并把宿主工作区回填到附件上；
 *    块不合法（缺 URL/Tag，或只是用户正文里恰好写了那个标题）时原文一字不改地交还正文，
 *    绝不吞掉用户内容，也绝不返回半截上下文。
 */

function webElementPayload(
  overrides: Partial<WebElementContextPayload> = {},
): WebElementContextPayload {
  return {
    workspacePath: "/workspace",
    pageUrl: "https://example.com/page",
    pageTitle: "示例页",
    tagName: "DIV",
    capturedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function webElementAttachment(
  overrides: Partial<WebElementContextComposerAttachment> = {},
): WebElementContextComposerAttachment {
  return {
    id: "ctx-1",
    workspacePath: "/workspace",
    pageUrl: "https://example.com/page",
    pageTitle: "",
    tagName: "SPAN",
    capturedAt: 1_700_000_000_000,
    // 编号由「加入对话」处分配（取当前最大值 + 1），提示词与截图文件名共用；
    // 单元素用例默认 1，多元素用例在 overrides 里显式递增。
    ordinal: 1,
    ...overrides,
  };
}

const FULL_ELEMENT = webElementAttachment({
  id: "ctx-full",
  workspaceIdentity: "ident-1",
  role: "button",
  accessibleName: "保存",
  selector: "#save",
  xpath: "/html/body/button[1]",
  text: "  点我保存  ",
  nearbyText: "表单底部",
  htmlExcerpt: '<span id="save">点我保存</span>',
  attributes: { id: "save", "data-kind": "plain" },
  rect: { x: 1.4, y: 2.6, width: 3.5, height: 4.5 },
  style: {
    color: "rgb(0, 0, 0)",
    backgroundColor: "#ffffff",
    fontSize: "14px",
    fontFamily: "Inter",
    fontWeight: "600",
    display: "inline-flex",
  },
});

const FULL_PROMPT = buildPromptWithWebElementContexts("请帮我改这个按钮", [FULL_ELEMENT]);

const FULL_PROMPT_MARKDOWN = [
  "请帮我改这个按钮",
  "",
  "# Web page elements:",
  "",
  "## Element 1",
  "URL: https://example.com/page",
  "Title: (untitled)",
  "Tag: span",
  "Role: button",
  "Accessible name: 保存",
  "Selector: #save",
  "XPath: /html/body/button[1]",
  'Attributes: id="save" data-kind="plain"',
  "Color: rgb(0, 0, 0)",
  "Background: #ffffff",
  "Font: 14px Inter",
  "Font weight: 600",
  "Display: inline-flex",
  "Rect: x=1, y=3, width=4, height=5",
  "",
  "Text:",
  "```",
  "点我保存",
  "```",
  "",
  "Nearby context:",
  "```",
  "表单底部",
  "```",
  "",
  "HTML excerpt:",
  "```html",
  '<span id="save">点我保存</span>',
  "```",
].join("\n");

/** 模块通过裸 window 派发事件；用一个真实 EventTarget 顶替，用完还原全局。 */
function withWindowStub(run: (target: EventTarget) => void): void {
  const globalScope = globalThis as unknown as { window?: EventTarget };
  const saved = globalScope.window;
  globalScope.window = new EventTarget();
  try {
    run(globalScope.window);
  } finally {
    if (saved === undefined) {
      delete globalScope.window;
    } else {
      globalScope.window = saved;
    }
  }
}

/** 用一段最小元素块驱动解析，避免每条断言都重写块头。 */
function parseElementItems(rawBlock: string, workspacePath = "/workspace") {
  return parsePromptWebElementContexts(`# Web page elements:\n\n${rawBlock}`, { workspacePath });
}

function parseFontLine(font: string) {
  return parseElementItems(
    [
      "## Element 1",
      "URL: https://example.com/page",
      "Title: 示例页",
      "Tag: div",
      `Font: ${font}`,
    ].join("\n"),
  ).webElementContexts[0]?.style;
}

test("新建上下文 id：每次都给出互不相同的 UUID", () => {
  const first = createWebElementContextId();
  const second = createWebElementContextId();

  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.match(second, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.notEqual(first, second);
});

test("工作区键：identity 去空白后优先，空白或缺失一律回落到路径", () => {
  assert.equal(getWebElementContextWorkspaceKey("/workspace"), "/workspace");
  assert.equal(getWebElementContextWorkspaceKey("/workspace", "  ident-1  "), "ident-1");
  assert.equal(getWebElementContextWorkspaceKey("/workspace", "ident-1"), "ident-1");
  assert.equal(getWebElementContextWorkspaceKey("/workspace", ""), "/workspace");
  assert.equal(getWebElementContextWorkspaceKey("/workspace", "   "), "/workspace");
});

test("payload 守卫：必填三串非空即通过，标题可空、identity 可省、时间戳可为零", () => {
  assert.equal(isWebElementContextPayload(webElementPayload()), true);
  assert.equal(isWebElementContextPayload(webElementPayload({ pageTitle: "" })), true);
  assert.equal(
    isWebElementContextPayload(webElementPayload({ workspaceIdentity: "ident-1" })),
    true,
  );
  assert.equal(isWebElementContextPayload(webElementPayload({ capturedAt: 0 })), true);
  assert.equal(
    isWebElementContextPayload({
      workspacePath: "/w",
      pageUrl: "u",
      pageTitle: "",
      tagName: "d",
      capturedAt: 1,
    }),
    true,
  );
});

test("payload 守卫：非对象或必填项缺失、为空、类型不符都被拒绝", () => {
  const withoutCapturedAt: Partial<WebElementContextPayload> = { ...webElementPayload() };
  delete withoutCapturedAt.capturedAt;

  assert.equal(isWebElementContextPayload(null), false);
  assert.equal(isWebElementContextPayload(undefined), false);
  assert.equal(isWebElementContextPayload("workspacePath"), false);
  assert.equal(isWebElementContextPayload({}), false);
  assert.equal(isWebElementContextPayload([]), false);
  assert.equal(isWebElementContextPayload(webElementPayload({ workspacePath: "" })), false);
  assert.equal(isWebElementContextPayload(webElementPayload({ pageUrl: "" })), false);
  assert.equal(isWebElementContextPayload(webElementPayload({ tagName: "" })), false);
  assert.equal(
    isWebElementContextPayload(webElementPayload({ pageTitle: 3 as unknown as string })),
    false,
  );
  assert.equal(
    isWebElementContextPayload(webElementPayload({ workspaceIdentity: 7 as unknown as string })),
    false,
  );
  assert.equal(isWebElementContextPayload(withoutCapturedAt), false);
});

test("加入对话事件守卫：只认同名事件且 detail 是对象，缺 detail 或 detail 非对象都不算", () => {
  const addEvent = new CustomEvent(WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT, {
    detail: webElementPayload(),
  });

  assert.equal(isWebElementContextAddToChatEvent(addEvent), true);
  assert.equal(isWebElementContextAddToChatEvent(addEvent as unknown as Event), true);
  assert.equal(
    isWebElementContextAddToChatEvent(new Event(WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT)),
    false,
  );
  assert.equal(
    isWebElementContextAddToChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT, { detail: null }),
    ),
    false,
  );
  assert.equal(
    isWebElementContextAddToChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT, { detail: "ctx-1" }),
    ),
    false,
  );
  assert.equal(
    isWebElementContextAddToChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_REMOVE_FROM_CHAT_EVENT, { detail: webElementPayload() }),
    ),
    false,
  );
});

test("移除对话事件守卫：同名事件加对象 detail 通过，两个事件名互不串认", () => {
  assert.equal(
    isWebElementContextRemoveFromChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_REMOVE_FROM_CHAT_EVENT, {
        detail: { id: "ctx-1", workspacePath: "/workspace", workspaceIdentity: "ident-1" },
      }) as unknown as Event,
    ),
    true,
  );
  assert.equal(
    isWebElementContextRemoveFromChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_REMOVE_FROM_CHAT_EVENT, {
        detail: { id: "ctx-1", workspacePath: "/workspace" },
      }) as unknown as Event,
    ),
    true,
  );
  assert.equal(
    isWebElementContextRemoveFromChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_REMOVE_FROM_CHAT_EVENT, {
        detail: null,
      }) as unknown as Event,
    ),
    false,
  );
  assert.equal(
    isWebElementContextRemoveFromChatEvent(
      new CustomEvent(WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT, {
        detail: webElementPayload(),
      }) as unknown as Event,
    ),
    false,
  );
});

test("构建：没有元素上下文时只返回去掉首尾空白的正文", () => {
  assert.equal(buildPromptWithWebElementContexts("", []), "");
  assert.equal(buildPromptWithWebElementContexts("   \n  ", []), "");
  assert.equal(buildPromptWithWebElementContexts("  请看一下  \n", []), "请看一下");
});

test("构建：单个元素按固定字段顺序落到正文之后的元素块，标签小写、rect 取整、文本 trim", () => {
  assert.equal(FULL_PROMPT, FULL_PROMPT_MARKDOWN);
});

test("构建：可选字段为空时不产生对应行，标题缺省降级为 (untitled)", () => {
  const prompt = buildPromptWithWebElementContexts("", [
    webElementAttachment({
      attributes: {},
      style: {},
      text: "   ",
      nearbyText: "",
      htmlExcerpt: undefined,
      rect: undefined,
    }),
  ]);

  assert.equal(
    prompt,
    [
      "# Web page elements:",
      "",
      "## Element 1",
      "URL: https://example.com/page",
      "Title: (untitled)",
      "Tag: span",
    ].join("\n"),
  );
});

test("构建：只有字体家族时输出单段 Font 行，其余样式字段仍不出现", () => {
  const prompt = buildPromptWithWebElementContexts("", [
    webElementAttachment({ style: { fontFamily: "Inter" } }),
  ]);

  assert.match(prompt, /^Font: Inter$/m);
  assert.equal(/^Color:/m.test(prompt), false);
  assert.equal(/^Background:/m.test(prompt), false);
  assert.equal(/^Font weight:/m.test(prompt), false);
  assert.equal(/^Display:/m.test(prompt), false);
});

test("构建：多个元素按出现顺序编号，条目之间以空行分隔", () => {
  const prompt = buildPromptWithWebElementContexts("", [
    webElementAttachment({ tagName: "DIV" }),
    webElementAttachment({ id: "ctx-2", tagName: "A", ordinal: 2 }),
  ]);

  assert.equal(
    prompt,
    [
      "# Web page elements:",
      "",
      "## Element 1",
      "URL: https://example.com/page",
      "Title: (untitled)",
      "Tag: div",
      "",
      "## Element 2",
      "URL: https://example.com/page",
      "Title: (untitled)",
      "Tag: a",
    ].join("\n"),
  );
});

test("构建：属性行按 JSON 转义，值里的引号不会撑破元素块", () => {
  const prompt = buildPromptWithWebElementContexts("", [
    webElementAttachment({ attributes: { id: "save", "data-kind": 'a"b' } }),
  ]);

  assert.match(prompt, /^Attributes: id="save" data-kind="a\\"b"$/m);
});

test("构建：恰好 8000 字符的字段原样保留，超出后截到 8000 并追加截断标记", () => {
  const exact = "y".repeat(8000);

  const kept = buildPromptWithWebElementContexts("", [webElementAttachment({ text: exact })]);
  assert.equal(kept.includes("[truncated]"), false);
  assert.equal(kept.split("\n").includes(exact), true);

  const over = buildPromptWithWebElementContexts("", [webElementAttachment({ text: `${exact}y` })]);
  const fenced = /Text:\n```\n([\s\S]*?)\n```/.exec(over)?.[1];
  assert.equal(fenced?.length, 8000 + "\n\n[truncated]".length);
  assert.equal(fenced?.startsWith(exact), true);
  assert.equal(fenced?.endsWith("[truncated]"), true);
  assert.equal(fenced?.includes("y".repeat(8001)), false);
});

test("解析：往返后正文与元素分离，元素按宿主工作区回填", () => {
  const parsed = parsePromptWebElementContexts(FULL_PROMPT, {
    workspacePath: "/workspace-2",
    workspaceIdentity: "ident-2",
  });

  assert.equal(parsed.visibleContent, "请帮我改这个按钮");
  assert.equal(parsed.webElementContexts.length, 1);

  const element = parsed.webElementContexts[0];
  assert.equal(element?.id, "parsed-web-element-1-span");
  assert.equal(element?.workspacePath, "/workspace-2");
  assert.equal(element?.workspaceIdentity, "ident-2");
  assert.equal(element?.pageUrl, "https://example.com/page");
  assert.equal(element?.pageTitle, "");
  assert.equal(element?.tagName, "span");
  assert.equal(element?.role, "button");
  assert.equal(element?.accessibleName, "保存");
  assert.equal(element?.selector, "#save");
  assert.equal(element?.xpath, "/html/body/button[1]");
  assert.equal(element?.text, "点我保存");
  assert.equal(element?.nearbyText, "表单底部");
  assert.equal(element?.htmlExcerpt, '<span id="save">点我保存</span>');
  assert.deepEqual(element?.style, {
    color: "rgb(0, 0, 0)",
    backgroundColor: "#ffffff",
    fontSize: "14px",
    fontFamily: "Inter",
    fontWeight: "600",
    display: "inline-flex",
  });
  assert.equal(element?.capturedAt, 0);
});

test("解析：没有元素块的正文原样返回，不产生任何上下文", () => {
  const plain = "先改一下登录按钮的间距";
  const parsed = parsePromptWebElementContexts(plain, { workspacePath: "/workspace" });

  assert.equal(parsed.visibleContent, plain);
  assert.deepEqual(parsed.webElementContexts, []);

  const inlineMention = "文档里提到 # Web page elements: 这个标题";
  assert.equal(
    parsePromptWebElementContexts(inlineMention, { workspacePath: "/workspace" }).visibleContent,
    inlineMention,
  );
});

test("解析：块里没有任何带 URL 与 Tag 的条目时按普通正文处理，整段原文不丢", () => {
  const prose = "# Web page elements:\n\n这个功能会把你选中的元素附到消息上\n";
  const parsed = parsePromptWebElementContexts(prose, { workspacePath: "/workspace" });

  assert.equal(parsed.visibleContent, prose);
  assert.deepEqual(parsed.webElementContexts, []);
});

test("解析：合法条目与残缺条目混排时只保留合法条目，id 序号仍按原始位置", () => {
  const parsed = parseElementItems(
    [
      "## Element 1",
      "Title: 缺少 URL 的条目",
      "Tag: div",
      "",
      "## Element 2",
      "URL: https://example.com/kept",
      "Title: 保留我",
      "Tag: p",
    ].join("\n"),
  );

  assert.equal(parsed.webElementContexts.length, 1);
  assert.equal(parsed.visibleContent, "");

  const element = parsed.webElementContexts[0];
  assert.equal(element?.id, "parsed-web-element-2-p");
  assert.equal(element?.tagName, "p");
  assert.equal(element?.pageTitle, "保留我");
  assert.equal(element?.style, undefined);
});

test("解析：标题占位 (untitled) 还原为空标题，时间戳一律归零", () => {
  const parsed = parseElementItems(
    ["## Element 1", "URL: https://example.com/page", "Title: (untitled)", "Tag: div"].join("\n"),
  );

  assert.equal(parsed.webElementContexts.length, 1);
  assert.equal(parsed.webElementContexts[0]?.pageTitle, "");
  assert.equal(parsed.webElementContexts[0]?.capturedAt, 0);
});

test("解析：编号缺失的历史元素头仍按单条目解析，标签名保持原文", () => {
  const parsed = parseElementItems(
    ["## Element", "URL: https://example.com/page", "Title: 旧格式", "Tag: DIV"].join("\n"),
  );

  assert.equal(parsed.webElementContexts.length, 1);
  assert.equal(parsed.webElementContexts[0]?.tagName, "DIV");
  assert.equal(parsed.webElementContexts[0]?.id, "parsed-web-element-1-DIV");
  assert.equal(parsed.webElementContexts[0]?.pageTitle, "旧格式");
});

test("解析：Font 行拆成尺寸与家族，拆不出尺寸时整行当作家族", () => {
  assert.deepEqual(parseFontLine("14px Inter"), { fontSize: "14px", fontFamily: "Inter" });
  assert.deepEqual(parseFontLine("1.5rem Inter, sans-serif"), {
    fontSize: "1.5rem",
    fontFamily: "Inter, sans-serif",
  });
  assert.deepEqual(parseFontLine("Inter"), { fontFamily: "Inter" });
  assert.deepEqual(parseFontLine("14px"), { fontFamily: "14px" });
});

test("派发加入对话事件：window 收到同名事件，detail 原样携带采集到的 payload", () => {
  withWindowStub((target) => {
    const received: Event[] = [];
    target.addEventListener(WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT, (event) => {
      received.push(event);
    });

    const payload = webElementPayload({ workspaceIdentity: "ident-1" });
    dispatchWebElementContextAddToChat(payload);

    assert.equal(received.length, 1);
    const dispatched = received[0];
    assert.equal(dispatched?.type, WEB_ELEMENT_CONTEXT_ADD_TO_CHAT_EVENT);
    assert.equal(isWebElementContextAddToChatEvent(dispatched as Event), true);
    assert.equal((dispatched as CustomEvent<WebElementContextPayload>).detail, payload);
    assert.equal(isWebElementContextRemoveFromChatEvent(dispatched as Event), false);
  });
});
