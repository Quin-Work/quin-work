import assert from "node:assert/strict";
import test from "node:test";
import {
  CONVERSATION_SELECTION_MAX_TEXT_LENGTH,
  buildPromptWithConversationSelections,
  clearConversationSelectionReferenceLimitReason,
  clearConversationSelectionReferenceScope,
  createConversationSelectionReference,
  dispatchConversationSelectionAdd,
  getConversationSelectionAddEventName,
  getConversationSelectionReferenceLimitReason,
  getConversationSelectionReferenceScope,
  isConversationSelectionAddEvent,
  isConversationSelectionReference,
  parsePromptConversationSelections,
  setConversationSelectionReferenceScope,
} from "../src/lib/conversationSelectionReference.js";
import type {
  ConversationSelectionReference,
  MessageSelectionReference,
} from "../src/lib/conversationSelectionReference.js";

/**
 * 「选中一段对话/文件片段 → 随下一条消息发给模型」这条链路的共享状态与文本协议。
 *
 * 契约分三层，下面按层次分组断言：
 * 1. **文本协议**（`buildPromptWithConversationSelections` / `parsePromptConversationSelections`）——
 *    块是固定字面量、必须贴在正文末尾；历史解析只恢复 `text`/`path`，不恢复内部身份字段。
 * 2. **配额**（单条 8000 / 每作用域 8 条 / 合计 16000）——数值本身就是契约，边界值逐一钉住，
 *    并记录判定顺序：单条超长 → 重复 → 条数 → 合计。
 * 3. **作用域与事件**（`dispatchConversationSelectionAdd` 一族）——按 工作区×会话 分格，
 *    失败不写数据只记原因，每次派发都广播一个事件。
 *
 * 该模块只在 `dispatchConversationSelectionAdd` 里碰 `window`（仅 `dispatchEvent`），
 * 所以测试用一个最小 window 替身驱动真实的追加 / 去重 / 限额逻辑；断言仍然走模块真实代码路径。
 */

type SelectionAppendResult = ReturnType<typeof dispatchConversationSelectionAdd>;

interface SelectionAddEventDetail {
  targetSessionId: string | null;
  workspaceKey: string;
  reference: ConversationSelectionReference;
  result: SelectionAppendResult;
}

const dispatchedEvents: CustomEvent<SelectionAddEventDetail>[] = [];
(globalThis as unknown as { window: unknown }).window = {
  dispatchEvent: (event: Event) => {
    dispatchedEvents.push(event as CustomEvent<SelectionAddEventDetail>);
    return true;
  },
};

function messageReference(text: string, sourceRowId: number) {
  return { sourceSessionId: "session-1", sourceRowId, contentType: "user" as const, text };
}

function withId(
  reference: Omit<MessageSelectionReference, "id">,
  id: string,
): MessageSelectionReference {
  return { ...reference, id };
}

function push(
  targetSessionId: string | null,
  workspaceKey: string,
  reference: ConversationSelectionReference,
): SelectionAppendResult {
  return dispatchConversationSelectionAdd({ targetSessionId, workspaceKey, reference });
}

function scopeTexts(sessionId: string | null, workspaceKey: string): string[] {
  return getConversationSelectionReferenceScope(sessionId, workspaceKey).map((item) => item.text);
}

const USERSELECT_BLOCK = (json: string): string =>
  `x\n\n# userselect:\n\`\`\`userselect\n${json}\n\`\`\``;

test("主路径：发送时正文与选段块用空行拼接，块是固定字面量", () => {
  // 没有选段时正文原样返回，一个字符都不加
  assert.equal(buildPromptWithConversationSelections("hello", []), "hello");
  assert.equal(
    buildPromptWithConversationSelections("hi", [{ text: "a" }]),
    'hi\n\n# userselect:\n```userselect\n[{"text":"a"}]\n```',
  );
  // 正文为空时只发块，不留前导空行
  assert.equal(
    buildPromptWithConversationSelections("", [{ text: "a" }]),
    '# userselect:\n```userselect\n[{"text":"a"}]\n```',
  );
  // 多条选段按传入顺序序列化，带路径的条目先写 path 再写 text
  assert.equal(
    buildPromptWithConversationSelections("hi", [{ text: "a" }, { text: "b", path: "p" }]),
    'hi\n\n# userselect:\n```userselect\n[{"text":"a"},{"path":"p","text":"b"}]\n```',
  );
  // 正文本身已经是「正文 + 块」时再传空选段不会重复追加（幂等）
  const once = buildPromptWithConversationSelections("hi", [{ text: "a" }]);
  assert.equal(buildPromptWithConversationSelections(once, []), once);
});

test("路径规则：路径按原样发送，只有纯空白路径会被丢掉", () => {
  assert.equal(
    buildPromptWithConversationSelections("v", [{ text: "t", path: "src/a.ts" }]),
    'v\n\n# userselect:\n```userselect\n[{"path":"src/a.ts","text":"t"}]\n```',
  );
  // 首尾空白不足以让路径消失，但也不会被 trim 掉：原样进入协议
  assert.ok(
    buildPromptWithConversationSelections("v", [{ text: "t", path: " x " }]).includes(
      '"path":" x "',
    ),
  );
  assert.equal(
    buildPromptWithConversationSelections("v", [{ text: "t", path: "   " }]),
    'v\n\n# userselect:\n```userselect\n[{"text":"t"}]\n```',
  );
});

test("主路径：发送出去的内容能被解析回同一正文与同一批选段文本", () => {
  const prompt = buildPromptWithConversationSelections("hi", [
    { text: "a" },
    { text: "b", path: "src/x.ts" },
  ]);
  const parsed = parsePromptConversationSelections(prompt);
  assert.equal(parsed.visibleContent, "hi");
  assert.deepEqual(parsed.references, [{ text: "a" }, { path: "src/x.ts", text: "b" }]);

  // 历史里只留下正文：再次解析不再有引用，且不抛错
  assert.deepEqual(parsePromptConversationSelections(parsed.visibleContent), {
    visibleContent: "hi",
    references: [],
  });
  // 正文为空时同样能还原（正文空、引用在）
  assert.deepEqual(
    parsePromptConversationSelections(buildPromptWithConversationSelections("", [{ text: "a" }])),
    {
      visibleContent: "",
      references: [{ text: "a" }],
    },
  );
  // 选段文本里的换行按 JSON 转义往返，不会被当成块边界
  const multiline = parsePromptConversationSelections(
    buildPromptWithConversationSelections("v", [{ text: "line1\nline2" }]),
  );
  assert.deepEqual(multiline.references, [{ text: "line1\nline2" }]);
});

test("边界：块必须贴在末尾，末尾空白不影响解析，块后面还有内容就整段当正文", () => {
  const prompt = buildPromptWithConversationSelections("hi", [{ text: "a" }]);
  // 合法的基准样本：末尾多几个空白仍然命中
  assert.deepEqual(parsePromptConversationSelections(`${prompt}\n\n  `), {
    visibleContent: "hi",
    references: [{ text: "a" }],
  });
  // 块不落在末尾：整段原样当正文，引用为空（宁可显示原文，也不猜半个块）
  assert.deepEqual(parsePromptConversationSelections(`${prompt}\n\ntail`), {
    visibleContent: `${prompt}\n\ntail`,
    references: [],
  });
  // 空数组合法：块被吃掉，正文留下，引用为空
  assert.deepEqual(parsePromptConversationSelections(USERSELECT_BLOCK("[]")), {
    visibleContent: "x",
    references: [],
  });
});

test("负例：新格式块只认 text/path，任何非法条目都整块降级为原文且不抛错", () => {
  // 先证明同结构的合法输入能通过，再断言非法输入被拒
  assert.deepEqual(parsePromptConversationSelections(USERSELECT_BLOCK('[{"text":"a"}]')), {
    visibleContent: "x",
    references: [{ text: "a" }],
  });

  const invalidPayloads = [
    '[{"text":1}]',
    "[null]",
    "[42]",
    '[{"text":"a","path":""}]',
    '[{"text":"a","path":" "}]',
    '[{"text":"a","id":"z"}]',
    '[{"a":1}]',
    "{oops",
    '[{"id":"z","text":"a","sourceSessionId":"s","sourceRowId":3,"contentType":"user"}]',
  ];
  for (const payload of invalidPayloads) {
    const text = USERSELECT_BLOCK(payload);
    const result = parsePromptConversationSelections(text);
    assert.deepEqual(result, { visibleContent: text, references: [] }, `payload=${payload}`);
  }
});

test("兼容路径：旧格式块恢复完整引用（含 id 与来源），发送路径只产出 text/path", () => {
  const message = USERSELECT_BLOCK(
    '[{"id":"z","text":"a","sourceSessionId":"s","sourceRowId":3,"contentType":"user"}]',
  )
    .replace("# userselect:", "# Conversation selections:")
    .replace("```userselect", "```quin-conversation-selections");
  assert.deepEqual(parsePromptConversationSelections(message), {
    visibleContent: "x",
    references: [
      {
        id: "z",
        text: "a",
        sourceSessionId: "s",
        sourceRowId: 3,
        contentType: "user",
      },
    ],
  });

  const markdown = USERSELECT_BLOCK(
    '[{"id":"m","text":"a","contentType":"markdown","sourceKey":"k","sourceTitle":"T"}]',
  )
    .replace("# userselect:", "# Conversation selections:")
    .replace("```userselect", "```quin-conversation-selections");
  assert.deepEqual(parsePromptConversationSelections(markdown), {
    visibleContent: "x",
    references: [{ id: "m", text: "a", contentType: "markdown", sourceKey: "k", sourceTitle: "T" }],
  });

  // 发送合同不携带内部身份字段：即使给了完整引用，块里也只有 text/path
  const sent = buildPromptWithConversationSelections("v", [
    withId({ ...messageReference("a", 3), contentType: "user" }, "z"),
  ]);
  assert.equal(sent, 'v\n\n# userselect:\n```userselect\n[{"text":"a"}]\n```');
  assert.deepEqual(parsePromptConversationSelections(sent).references, [{ text: "a" }]);
});

test("负例：旧格式块里 contentType 非法时同样整块降级为原文", () => {
  // 基准：合法 contentType 能恢复
  const legal = USERSELECT_BLOCK(
    '[{"id":"z","text":"a","sourceSessionId":"s","sourceRowId":1,"contentType":"reasoning"}]',
  )
    .replace("# userselect:", "# Conversation selections:")
    .replace("```userselect", "```quin-conversation-selections");
  assert.deepEqual(parsePromptConversationSelections(legal).references.length, 1);

  const illegal = legal.replace('"contentType":"reasoning"', '"contentType":"nope"');
  assert.deepEqual(parsePromptConversationSelections(illegal), {
    visibleContent: illegal,
    references: [],
  });
});

test("边界：单条选段最长 8000 字符，8000 通过、8001 被拒且不写入", () => {
  assert.equal(CONVERSATION_SELECTION_MAX_TEXT_LENGTH, 8000);
  const ws = "single-limit";
  assert.equal(push("s", ws, messageReference("x".repeat(8000), 1)).ok, true);
  assert.deepEqual(push("s", ws, messageReference("y".repeat(8001), 2)), {
    ok: false,
    reason: "single",
  });
  assert.deepEqual(scopeTexts("s", ws), ["x".repeat(8000)]);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), "single");
});

test("注释条数不设上限：第 9 条及以后仍可追加，只受合计长度约束", () => {
  const ws = "count-limit";
  for (let index = 0; index < 12; index += 1) {
    assert.equal(push("s", ws, messageReference(`t${index}`, index + 1)).ok, true);
  }
  assert.deepEqual(scopeTexts("s", ws), [
    "t0",
    "t1",
    "t2",
    "t3",
    "t4",
    "t5",
    "t6",
    "t7",
    "t8",
    "t9",
    "t10",
    "t11",
  ]);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);
  assert.equal(scopeTexts("s", ws).length, 12);
});

test("边界：合计上限 16000，正好 16000 通过，再多一点被拒并给出 total 原因", () => {
  const ws = "total-limit";
  assert.equal(push("s", ws, messageReference("a".repeat(8000), 1)).ok, true);
  assert.equal(push("s", ws, messageReference("b".repeat(8000), 2)).ok, true);
  assert.deepEqual(push("s", ws, messageReference("c", 3)), { ok: false, reason: "total" });
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), "total");
  assert.equal(scopeTexts("s", ws).length, 2);

  // 三条 6000：单条都没超限，卡的是合计
  const ws3 = "total-limit-three";
  assert.equal(push("s", ws3, messageReference("a".repeat(6000), 1)).ok, true);
  assert.equal(push("s", ws3, messageReference("b".repeat(6000), 2)).ok, true);
  assert.deepEqual(push("s", ws3, messageReference("c".repeat(6000), 3)), {
    ok: false,
    reason: "total",
  });
});

test("判定顺序：单条超长优先于合计上限，重复引用始终成功", () => {
  const ws = "check-order";
  for (let index = 0; index < 8; index += 1) {
    push("s", ws, messageReference(`t${index}`, index + 1));
  }
  assert.equal(scopeTexts("s", ws).length, 8);
  // 已有若干条 + 超长：先报 single，而不是 total
  assert.deepEqual(push("s", ws, messageReference("x".repeat(8001), 50)), {
    ok: false,
    reason: "single",
  });
  // 重复引用：成功，条数不变，并且把上一次的失败原因清掉
  const duplicate = push("s", ws, messageReference("t0", 1));
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.ok && duplicate.duplicate, true);
  assert.equal(duplicate.ok && duplicate.references.length, 8);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);
});

test("不变量：被拒的选段不写入，原因按作用域记录、被覆盖、并在成功后清除", () => {
  const ws = "reason-lifecycle";
  assert.equal(push("s", ws, messageReference("keep", 1)).ok, true);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);

  assert.deepEqual(push("s", ws, messageReference("x".repeat(8001), 2)), {
    ok: false,
    reason: "single",
  });
  assert.deepEqual(scopeTexts("s", ws), ["keep"]);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), "single");

  // 成功追加一次后原因被清除，数据保留
  assert.equal(push("s", ws, messageReference("next", 3)).ok, true);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);
  assert.deepEqual(scopeTexts("s", ws), ["keep", "next"]);

  // 合计长度超限时新的失败写出 total，覆盖旧原因
  assert.equal(push("s", ws, messageReference("b".repeat(8000), 100)).ok, true);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);
  assert.deepEqual(push("s", ws, messageReference("c".repeat(8000), 101)), {
    ok: false,
    reason: "total",
  });
  assert.equal(scopeTexts("s", ws).length, 3);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), "total");

  // 只清原因，不清数据
  clearConversationSelectionReferenceLimitReason("s", ws);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);
  assert.equal(scopeTexts("s", ws).length, 3);

  // 清空作用域后配额重新可用
  clearConversationSelectionReferenceScope("s", ws);
  assert.deepEqual(getConversationSelectionReferenceScope("s", ws), []);
  assert.equal(getConversationSelectionReferenceLimitReason("s", ws), null);
  assert.equal(push("s", ws, messageReference("fresh", 1)).ok, true);
});

test("不变量：选段按 工作区 × 会话 分作用域，不同格的引用与原因互不可见", () => {
  push("s1", "ws-a", withId(messageReference("a", 1), "r1"));
  assert.deepEqual(scopeTexts("s1", "ws-a"), ["a"]);
  assert.deepEqual(scopeTexts("s2", "ws-a"), []);
  assert.deepEqual(scopeTexts("s1", "ws-b"), []);

  // 失败原因只挂在命中的那一格
  assert.deepEqual(push("s1", "ws-a", messageReference("x".repeat(8001), 2)), {
    ok: false,
    reason: "single",
  });
  assert.equal(getConversationSelectionReferenceLimitReason("s1", "ws-a"), "single");
  assert.equal(getConversationSelectionReferenceLimitReason("s2", "ws-a"), null);
  assert.equal(getConversationSelectionReferenceLimitReason("s1", "ws-b"), null);

  // 写入空数组等价于清空该格
  setConversationSelectionReferenceScope("s1", "ws-b", []);
  setConversationSelectionReferenceScope("s1", "ws-a", []);
  assert.deepEqual(getConversationSelectionReferenceScope("s1", "ws-a"), []);
});

test("边界：草稿作用域用 __draft__ 占位，与字面量同名会话共用一格", () => {
  const ws = "ws-draft";
  assert.equal(push(null, ws, messageReference("d", 1)).ok, true);
  assert.deepEqual(scopeTexts(null, ws), ["d"]);
  // null 会话与字符串 __draft__ 落在同一个 key 上
  assert.deepEqual(scopeTexts("__draft__", ws), ["d"]);
  clearConversationSelectionReferenceScope("__draft__", ws);
  assert.deepEqual(scopeTexts(null, ws), []);
});

test("不变量：去重只看来源与文本，不看 id；行号、类型、文本任一不同都算新选段", () => {
  const ws = "dedupe-message";
  assert.equal(push("s", ws, withId(messageReference("dup", 5), "AAA")).ok, true);
  const sameText = push("s", ws, withId(messageReference("dup", 5), "BBB"));
  assert.equal(sameText.ok && sameText.duplicate, true);
  assert.equal(sameText.ok && sameText.references.length, 1);
  // 库里保留第一次写入的那个对象（含它自带的 id）
  assert.equal(getConversationSelectionReferenceScope("s", ws)[0]?.id, "AAA");

  assert.equal(push("s", ws, withId(messageReference("dup", 6), "C")).ok, true);
  assert.equal(
    push("s", ws, withId({ ...messageReference("dup", 5), contentType: "assistant" }, "D")).ok,
    true,
  );
  assert.equal(push("s", ws, withId(messageReference("dup ", 5), "E")).ok, true);
  assert.equal(scopeTexts("s", ws).length, 4);

  const wsMd = "dedupe-markdown";
  assert.equal(
    push("s", wsMd, {
      id: "m1",
      contentType: "markdown",
      sourceKey: "k",
      sourceTitle: "T",
      text: "md",
    }).ok,
    true,
  );
  const markdownDuplicate = push("s", wsMd, {
    id: "m2",
    contentType: "markdown",
    sourceKey: "k",
    sourceTitle: "T2",
    text: "md",
  });
  assert.equal(markdownDuplicate.ok && markdownDuplicate.duplicate, true);
  assert.equal(
    push("s", wsMd, {
      id: "m3",
      contentType: "markdown",
      sourceKey: "k2",
      sourceTitle: "T",
      text: "md",
    }).ok,
    true,
  );
  assert.equal(scopeTexts("s", wsMd).length, 2);
});

test("主路径：每次派发都广播同名事件，detail.result 与返回值一致", () => {
  const ws = "events";
  const before = dispatchedEvents.length;
  const reference = withId(messageReference("a", 1), "r1");
  const result = push("s", ws, reference);
  assert.equal(result.ok, true);
  assert.equal(dispatchedEvents.length, before + 1);
  const successEvent = dispatchedEvents[dispatchedEvents.length - 1]!;
  assert.equal(successEvent.type, getConversationSelectionAddEventName());
  assert.equal(successEvent.detail.targetSessionId, "s");
  assert.equal(successEvent.detail.workspaceKey, ws);
  assert.equal(successEvent.detail.reference, reference);
  assert.deepEqual(successEvent.detail.result, result);

  // 失败也广播，detail.result 带 reason
  const failed = push("s", ws, messageReference("x".repeat(8001), 2));
  assert.deepEqual(failed, { ok: false, reason: "single" });
  assert.equal(dispatchedEvents.length, before + 2);
  assert.deepEqual(dispatchedEvents[dispatchedEvents.length - 1]!.detail.result, {
    ok: false,
    reason: "single",
  });

  // 事件名是派发方与 composer 监听方共同依赖的字面量
  assert.equal(getConversationSelectionAddEventName(), "quin:conversation-selection-add");
  // 判定只认同名 CustomEvent：普通 Event 不算，别的类型也不算
  assert.equal(
    isConversationSelectionAddEvent(new CustomEvent(getConversationSelectionAddEventName())),
    true,
  );
  assert.equal(
    isConversationSelectionAddEvent(new Event(getConversationSelectionAddEventName())),
    false,
  );
  assert.equal(isConversationSelectionAddEvent(new CustomEvent("quin:other")), false);
});

test("主路径：工厂每次生成新的 uuid，其余字段原样保留", () => {
  const input = messageReference("t", 7);
  const first = createConversationSelectionReference(input);
  const second = createConversationSelectionReference(input);
  assert.match(first.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(first.id, second.id);
  assert.deepEqual({ ...first, id: "id" }, { ...input, id: "id" });

  const markdown = createConversationSelectionReference({
    contentType: "markdown",
    sourceKey: "k",
    sourceTitle: "T",
    text: "t",
  });
  assert.equal(markdown.contentType, "markdown");
  assert.match(
    markdown.id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
});

test("守卫：字段齐全且类型正确的引用才认，未知 contentType 与缺字段一律不认", () => {
  // 基准：三种内容类型的合法引用
  assert.equal(
    isConversationSelectionReference({
      id: "z",
      text: "a",
      sourceSessionId: "s",
      sourceRowId: 3,
      contentType: "user",
    }),
    true,
  );
  assert.equal(
    isConversationSelectionReference({
      id: "z",
      text: "a",
      sourceSessionId: "s",
      sourceRowId: 3,
      contentType: "tool",
    }),
    true,
  );
  assert.equal(
    isConversationSelectionReference({
      id: "m",
      text: "a",
      contentType: "markdown",
      sourceKey: "k",
      sourceTitle: "T",
    }),
    true,
  );

  const invalid: unknown[] = [
    null,
    undefined,
    "user",
    42,
    {},
    { id: "z", text: "a", contentType: "nope", sourceSessionId: "s", sourceRowId: 3 },
    { id: "z", text: "a", contentType: "user", sourceSessionId: "s" },
    { id: "z", text: "a", contentType: "user", sourceRowId: 3 },
    { id: "z", text: "a", contentType: "user", sourceSessionId: "s", sourceRowId: "3" },
    { text: "a", contentType: "user", sourceSessionId: "s", sourceRowId: 3 },
    { id: "z", text: 1, contentType: "user", sourceSessionId: "s", sourceRowId: 3 },
    { id: "m", text: "a", contentType: "markdown", sourceKey: "k" },
    { id: "m", text: "a", contentType: "markdown", sourceTitle: "T" },
  ];
  for (const value of invalid) {
    assert.equal(isConversationSelectionReference(value), false, JSON.stringify(value));
  }
});
