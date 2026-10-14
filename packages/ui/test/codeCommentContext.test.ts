import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPromptWithCodeComments,
  CODE_COMMENT_ADD_TO_CHAT_EVENT,
  CODE_COMMENT_PREVIEW_RESTORE_BROADCAST_CHANNEL,
  CODE_COMMENT_REMOVE_BROADCAST_CHANNEL,
  CODE_COMMENT_REMOVE_FROM_CHAT_EVENT,
  dispatchCodeCommentAddToChat,
  dispatchCodeCommentRemoveFromChat,
  getCodeCommentWorkspaceKey,
  isCodeCommentAddToChatEvent,
  isCodeCommentMarkedRemoved,
  isCodeCommentPayload,
  isCodeCommentRemoveFromChatEvent,
  isCodeCommentRemovePayload,
  markCodeCommentRemoved,
  parsePromptCodeComments,
  unmarkCodeCommentRemoved,
  type CodeCommentComposerAttachment,
} from "../src/lib/codeCommentContext.js";

/**
 * 代码评论上下文的可观察契约，分三段：
 *
 * 1. **身份与移除登记**：`workspaceIdentity?.trim() || workspacePath` 是仓库统一的身份键，
 *    评论的移除登记必须按这个键隔离，否则同一个 id 在不同 workspace 之间会互相删除；
 * 2. **窗口事件**：`add-to-chat` 是可取消事件，取消结果由返回值带回；`remove-from-chat`
 *    必须先登记再派发——`PreviewPane` 在派发后立刻查询登记状态，顺序颠倒会重复入队；
 * 3. **prompt 文本往返**：评论附件序列化进 prompt 尾块再解析回来，正文和评论必须原样回到
 *    composer；解析失败时整条丢弃并保留原文，绝不吞掉用户正文。
 */

function comment(
  overrides: Partial<CodeCommentComposerAttachment> = {},
): CodeCommentComposerAttachment {
  return {
    id: "comment-1",
    workspacePath: "/workspace",
    sourcePath: "/workspace/src/editor.ts",
    sourceTitle: "editor.ts",
    startLine: 3,
    endLine: 3,
    selectedText: "const value = 1;",
    comment: "这里为什么是 1",
    ...overrides,
  };
}

/** 模块通过裸 `window` 派发事件；用一个真实 EventTarget 顶替，用完还原全局。 */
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

test("身份键：identity 去空白后优先，空白或缺失回退到路径", () => {
  assert.equal(getCodeCommentWorkspaceKey("/workspace"), "/workspace");
  assert.equal(getCodeCommentWorkspaceKey("/workspace", ""), "/workspace");
  assert.equal(getCodeCommentWorkspaceKey("/workspace", "   "), "/workspace");
  assert.equal(getCodeCommentWorkspaceKey("/workspace", "  id-7  "), "id-7");
});

test("移除登记按身份键与 id 隔离，unmark 可撤销", () => {
  const payload = { id: "remove-a", workspacePath: "/workspace", workspaceIdentity: "id-7" };

  assert.equal(isCodeCommentMarkedRemoved(payload), false);

  markCodeCommentRemoved(payload);
  assert.equal(isCodeCommentMarkedRemoved(payload), true);
  assert.equal(isCodeCommentMarkedRemoved({ ...payload, id: "remove-b" }), false);
  assert.equal(isCodeCommentMarkedRemoved({ ...payload, workspaceIdentity: "id-8" }), false);
  assert.equal(isCodeCommentMarkedRemoved({ id: "remove-a", workspacePath: "/workspace" }), false);

  unmarkCodeCommentRemoved(payload);
  assert.equal(isCodeCommentMarkedRemoved(payload), false);
});

test("纯空白 identity 与未提供 identity 命中同一条移除登记", () => {
  const withBlankIdentity = {
    id: "remove-c",
    workspacePath: "/workspace",
    workspaceIdentity: "   ",
  };

  markCodeCommentRemoved(withBlankIdentity);
  assert.equal(isCodeCommentMarkedRemoved({ id: "remove-c", workspacePath: "/workspace" }), true);
  assert.equal(
    isCodeCommentMarkedRemoved({
      id: "remove-c",
      workspacePath: "/workspace",
      workspaceIdentity: "",
    }),
    true,
  );
  assert.equal(
    isCodeCommentMarkedRemoved({
      id: "remove-c",
      workspacePath: "/workspace",
      workspaceIdentity: "id-7",
    }),
    false,
  );

  unmarkCodeCommentRemoved({ id: "remove-c", workspacePath: "/workspace" });
  assert.equal(isCodeCommentMarkedRemoved(withBlankIdentity), false);
});

test("跨窗口广播通道名与事件名是固定字符串", () => {
  assert.equal(CODE_COMMENT_ADD_TO_CHAT_EVENT, "quin:code-comment-add-to-chat");
  assert.equal(CODE_COMMENT_REMOVE_FROM_CHAT_EVENT, "quin:code-comment-remove-from-chat");
  assert.equal(CODE_COMMENT_REMOVE_BROADCAST_CHANNEL, "code-comment:remove-from-chat");
  assert.equal(CODE_COMMENT_PREVIEW_RESTORE_BROADCAST_CHANNEL, "code-comment:restore-preview");
});

test("事件守卫：类型与对象 detail 都要对，跨类型与空 detail 都不认", () => {
  const addEvent = new CustomEvent(CODE_COMMENT_ADD_TO_CHAT_EVENT, { detail: { id: "add-1" } });
  assert.equal(isCodeCommentAddToChatEvent(addEvent), true);
  assert.equal(isCodeCommentRemoveFromChatEvent(addEvent), false);

  const removeEvent = new CustomEvent(CODE_COMMENT_REMOVE_FROM_CHAT_EVENT, {
    detail: { id: "remove-1" },
  });
  assert.equal(isCodeCommentRemoveFromChatEvent(removeEvent), true);
  assert.equal(isCodeCommentAddToChatEvent(removeEvent), false);

  assert.equal(isCodeCommentAddToChatEvent(new Event(CODE_COMMENT_ADD_TO_CHAT_EVENT)), false);
  assert.equal(
    isCodeCommentAddToChatEvent(new CustomEvent(CODE_COMMENT_ADD_TO_CHAT_EVENT, { detail: null })),
    false,
  );
  assert.equal(
    isCodeCommentAddToChatEvent(new CustomEvent(CODE_COMMENT_ADD_TO_CHAT_EVENT, { detail: "x" })),
    false,
  );
  assert.equal(
    isCodeCommentRemoveFromChatEvent(new CustomEvent("quin:other", { detail: {} })),
    false,
  );
});

test("add-to-chat 广播：可取消事件，只有被取消时返回 true", () => {
  withWindowStub((target) => {
    let capturedEvent: Event | null = null;
    let capturedDetail: unknown = null;
    target.addEventListener(CODE_COMMENT_ADD_TO_CHAT_EVENT, (event) => {
      capturedEvent = event;
      capturedDetail = (event as CustomEvent).detail;
    });

    const payload = comment({ id: "add-payload-1" });
    assert.equal(dispatchCodeCommentAddToChat(payload), false);
    assert.equal(capturedEvent?.type, CODE_COMMENT_ADD_TO_CHAT_EVENT);
    assert.equal(capturedEvent?.cancelable, true);
    assert.deepEqual(capturedDetail, payload);
  });

  withWindowStub((target) => {
    target.addEventListener(CODE_COMMENT_ADD_TO_CHAT_EVENT, (event) => event.preventDefault());
    assert.equal(dispatchCodeCommentAddToChat(comment({ id: "add-payload-2" })), true);
  });
});

test("remove 广播：先登记再派发，detail 原样带出", () => {
  withWindowStub((target) => {
    const payload = {
      id: "remove-dispatch",
      workspacePath: "/workspace",
      workspaceIdentity: "  id-7  ",
    };
    let seenDetail: unknown = null;
    let markedAtDispatch: boolean | null = null;
    target.addEventListener(CODE_COMMENT_REMOVE_FROM_CHAT_EVENT, (event) => {
      seenDetail = (event as CustomEvent).detail;
      markedAtDispatch = isCodeCommentMarkedRemoved(payload);
    });

    dispatchCodeCommentRemoveFromChat(payload);

    assert.equal(markedAtDispatch, true);
    assert.deepEqual(seenDetail, payload);
    assert.equal(isCodeCommentMarkedRemoved(payload), true);
    assert.equal(isCodeCommentMarkedRemoved({ ...payload, id: "remove-other" }), false);

    unmarkCodeCommentRemoved(payload);
  });
});

test("payload 校验：缺 sourcePath 或行号非有限数一律拒绝，空正文仍合法", () => {
  const legal = {
    workspacePath: "/workspace",
    sourcePath: "/workspace/src/editor.ts",
    sourceTitle: "editor.ts",
    startLine: 3,
    endLine: 3,
    selectedText: "const value = 1;",
    comment: "这里为什么是 1",
  };

  assert.equal(isCodeCommentPayload(legal), true);
  assert.equal(isCodeCommentPayload({ ...legal, workspaceIdentity: "id-7" }), true);
  assert.equal(isCodeCommentPayload({ ...legal, selectedText: "", comment: "" }), true);

  assert.equal(isCodeCommentPayload({ ...legal, sourcePath: undefined }), false);
  assert.equal(isCodeCommentPayload({ ...legal, sourcePath: "" }), false);
  assert.equal(isCodeCommentPayload({ ...legal, sourceTitle: "" }), false);
  assert.equal(isCodeCommentPayload({ ...legal, startLine: Number.NaN }), false);
  assert.equal(isCodeCommentPayload({ ...legal, endLine: Number.POSITIVE_INFINITY }), false);
  assert.equal(isCodeCommentPayload({ ...legal, startLine: "3" }), false);
  assert.equal(isCodeCommentPayload({ ...legal, workspaceIdentity: null }), false);
  assert.equal(isCodeCommentPayload(null), false);
});

test("remove payload 校验：id 与 workspacePath 必须是非空字符串", () => {
  const legal = { id: "remove-a", workspacePath: "/workspace" };

  assert.equal(isCodeCommentRemovePayload(legal), true);
  assert.equal(isCodeCommentRemovePayload({ ...legal, workspaceIdentity: "" }), true);

  assert.equal(isCodeCommentRemovePayload({ ...legal, id: "" }), false);
  assert.equal(isCodeCommentRemovePayload({ ...legal, workspacePath: "" }), false);
  assert.equal(isCodeCommentRemovePayload({ ...legal, id: 1 }), false);
  assert.equal(isCodeCommentRemovePayload({ ...legal, workspaceIdentity: null }), false);
  assert.equal(isCodeCommentRemovePayload("remove-a"), false);
});

test("prompt 组装：无附件时只回显正文并去掉首尾空白", () => {
  assert.equal(buildPromptWithCodeComments("  hello  ", []), "hello");
  assert.equal(buildPromptWithCodeComments("   ", []), "");
  assert.equal(buildPromptWithCodeComments("", []), "");
  assert.equal(buildPromptWithCodeComments("a\n\nb", []), "a\n\nb");

  const built = buildPromptWithCodeComments("", [comment()]);
  assert.equal(built.startsWith("# Code comments:\n\n## Comment 1\n"), true);
  assert.equal(
    buildPromptWithCodeComments("  hello  ", [comment()]).startsWith("hello\n\n# Code comments:"),
    true,
  );
});

test("评论块字段：File 取 sourcePath、单行行号不成区间、评论与选中文本去首尾空白", () => {
  const built = buildPromptWithCodeComments("please fix", [comment()]);

  assert.equal(
    built,
    [
      "please fix",
      "",
      "# Code comments:",
      "",
      "## Comment 1",
      "File: /workspace/src/editor.ts",
      "Side: R",
      "Lines: 3",
      "Selected text:",
      "```",
      "const value = 1;",
      "```",
      "Comment:",
      "这里为什么是 1",
    ].join("\n"),
  );

  const padded = buildPromptWithCodeComments("", [
    comment({
      selectedText: "  const value = 1;  ",
      comment: "  这里为什么是 1  ",
      startLine: 5,
      endLine: 9,
    }),
  ]);
  assert.equal(padded.includes("Lines: 5-9"), true);
  assert.equal(padded.endsWith("Comment:\n这里为什么是 1"), true);
});

test("往返：正文与评论原样回来，id 由序号与行号重建，重复序列化结果稳定", () => {
  const built = buildPromptWithCodeComments("please fix", [comment({ id: "composer-comment-9" })]);
  const parsed = parsePromptCodeComments(built, { workspacePath: "/target" });

  assert.equal(parsed.visibleContent, "please fix");
  assert.equal(parsed.codeCommentAttachments.length, 1);
  const [attachment] = parsed.codeCommentAttachments;
  assert.ok(attachment);
  assert.equal(attachment.id, "parsed-code-comment-1-3-3");
  assert.equal(attachment.workspacePath, "/target");
  assert.equal("workspaceIdentity" in attachment, false);
  assert.equal(attachment.sourcePath, "/workspace/src/editor.ts");
  assert.equal(attachment.sourceTitle, "editor.ts");
  assert.equal(attachment.startLine, 3);
  assert.equal(attachment.endLine, 3);
  assert.equal(attachment.selectedText, "const value = 1;");
  assert.equal(attachment.comment, "这里为什么是 1");

  const rebuilt = buildPromptWithCodeComments(parsed.visibleContent, parsed.codeCommentAttachments);
  assert.equal(rebuilt, built);
});

test("多附件：顺序与序号 id 保持，行区间展开为 start-end，身份全程透传", () => {
  const built = buildPromptWithCodeComments("a\n\nb", [
    comment(),
    comment({
      id: "comment-2",
      sourcePath: "/workspace/src/toolbar.ts",
      sourceTitle: "toolbar.ts",
      startLine: 5,
      endLine: 9,
    }),
  ]);
  const parsed = parsePromptCodeComments(built, {
    workspacePath: "/target",
    workspaceIdentity: "id-7",
  });

  assert.equal(parsed.visibleContent, "a\n\nb");
  assert.deepEqual(
    parsed.codeCommentAttachments.map((item) => item.id),
    ["parsed-code-comment-1-3-3", "parsed-code-comment-2-5-9"],
  );
  assert.deepEqual(
    parsed.codeCommentAttachments.map((item) => [item.startLine, item.endLine]),
    [
      [3, 3],
      [5, 9],
    ],
  );
  assert.deepEqual(
    parsed.codeCommentAttachments.map((item) => item.sourceTitle),
    ["editor.ts", "toolbar.ts"],
  );
  assert.deepEqual(
    parsed.codeCommentAttachments.map((item) => item.workspaceIdentity),
    ["id-7", "id-7"],
  );
});

test("行号文本：L 前缀与空格容错，非法行号整条丢弃且正文原样保留", () => {
  const renderItem = (lines: string, fileLine = "File: /workspace/src/editor.ts") =>
    [
      "q",
      "",
      "# Code comments:",
      "",
      "## Comment 1",
      fileLine,
      "Side: R",
      `Lines: ${lines}`,
      "Selected text:",
      "```",
      "const value = 1;",
      "```",
      "Comment:",
      "注意这里",
    ].join("\n");
  const rangeOf = (content: string) =>
    parsePromptCodeComments(content, { workspacePath: "/workspace" }).codeCommentAttachments.map(
      (item) => [item.startLine, item.endLine],
    );

  assert.deepEqual(rangeOf(renderItem("3")), [[3, 3]]);
  assert.deepEqual(rangeOf(renderItem("L3")), [[3, 3]]);
  assert.deepEqual(rangeOf(renderItem("3-9")), [[3, 9]]);
  assert.deepEqual(rangeOf(renderItem("L3-L9")), [[3, 9]]);
  assert.deepEqual(rangeOf(renderItem("3 - L9")), [[3, 9]]);

  const badLines = renderItem("abc");
  assert.deepEqual(rangeOf(badLines), []);
  assert.deepEqual(parsePromptCodeComments(badLines, { workspacePath: "/workspace" }), {
    visibleContent: badLines,
    codeCommentAttachments: [],
  });

  const badFile = renderItem("3", "Side: R");
  assert.deepEqual(parsePromptCodeComments(badFile, { workspacePath: "/workspace" }), {
    visibleContent: badFile,
    codeCommentAttachments: [],
  });

  assert.deepEqual(parsePromptCodeComments("没有评论块", { workspacePath: "/workspace" }), {
    visibleContent: "没有评论块",
    codeCommentAttachments: [],
  });
});

test("文件名回退：无 sourcePath 时用 sourceTitle，Windows 反斜杠路径只取末段做标题", () => {
  const withoutPath = buildPromptWithCodeComments("", [comment({ sourcePath: undefined })]);
  assert.equal(withoutPath.includes("File: editor.ts"), true);
  const parsedWithoutPath = parsePromptCodeComments(withoutPath, { workspacePath: "/workspace" });
  assert.equal(parsedWithoutPath.visibleContent, "");
  assert.equal(parsedWithoutPath.codeCommentAttachments[0]?.sourcePath, "editor.ts");
  assert.equal(parsedWithoutPath.codeCommentAttachments[0]?.sourceTitle, "editor.ts");

  const windowsPath = ["C:", "workspace", "src", "editor.ts"].join("\\");
  const parsedWindows = parsePromptCodeComments(
    buildPromptWithCodeComments("", [comment({ sourcePath: windowsPath })]),
    { workspacePath: "/workspace" },
  );
  assert.equal(parsedWindows.codeCommentAttachments[0]?.sourcePath, windowsPath);
  assert.equal(parsedWindows.codeCommentAttachments[0]?.sourceTitle, "editor.ts");
});
