import assert from "node:assert/strict";
import test from "node:test";
import {
  conversationShareContentBlockSchema,
  decodeConversationShareContentBlocks,
  supportsConversationShareContent,
} from "../src/conversation-share-content.js";

function workflowBlock(overrides: Record<string, unknown> = {}) {
  return {
    id: "share-content-1",
    type: "workflow",
    version: 1,
    product_turn_id: "share-product-turn-1",
    fallback_row_id: 1,
    captured_at: 0,
    resource_ids: [],
    payload: { name: "示例工作流", completion: true, artifacts: [] },
    ...overrides,
  };
}

function toolBlock(resourceIds: string[], images: { resource_id: string; mime_type: string }[]) {
  return {
    id: "share-content-2",
    type: "tool-presentation",
    version: 1,
    product_turn_id: "share-product-turn-2",
    fallback_row_id: 2,
    captured_at: 0,
    resource_ids: resourceIds,
    payload: { images },
  };
}

test("conversation-share-content 接受最小 workflow 块", () => {
  assert.equal(conversationShareContentBlockSchema.safeParse(workflowBlock()).success, true);
});

test("conversation-share-content: version 1 不允许文本预览，必须升到 version 2", () => {
  const artifact = { id: "a1", title: "t", version: 1, kind: "markdown", preview_text: "hi" };
  const block = workflowBlock({
    payload: { name: "wf", completion: true, artifacts: [artifact] },
  });

  assert.equal(conversationShareContentBlockSchema.safeParse(block).success, false);
  assert.equal(conversationShareContentBlockSchema.safeParse({ ...block, version: 2 }).success, true);
});

test("conversation-share-content: tool-presentation 的媒体引用必须与 resource_ids 完全一致", () => {
  const image = { resource_id: "share-artifact-1", mime_type: "image/png" };

  assert.equal(
    conversationShareContentBlockSchema.safeParse(toolBlock(["share-artifact-1"], [image])).success,
    true,
  );
  assert.equal(conversationShareContentBlockSchema.safeParse(toolBlock([], [image])).success, false);
  assert.equal(
    conversationShareContentBlockSchema.safeParse(
      toolBlock(["share-artifact-1", "share-artifact-2"], [image]),
    ).success,
    false,
  );
});

test("conversation-share-content: 拒绝内部 URI、原型键与超深 JSON", () => {
  const withItem = (item: unknown) =>
    workflowBlock({
      payload: {
        name: "wf",
        completion: true,
        artifacts: [
          {
            id: "a1",
            title: "t",
            version: 1,
            kind: "table",
            items: [{ sequence: 0, siteId: "s1", ordinal: 0, item }],
          },
        ],
      },
    });

  assert.equal(conversationShareContentBlockSchema.safeParse(withItem({ ok: true })).success, true);
  assert.equal(
    conversationShareContentBlockSchema.safeParse(withItem("quin-artifact://share/x")).success,
    false,
  );
  assert.equal(
    conversationShareContentBlockSchema.safeParse(withItem("javascript:alert(1)")).success,
    false,
  );
  // 对象字面量的 `__proto__:` 设的是原型而非自有键，必须用 JSON.parse 制造真正的自有键。
  assert.equal(
    conversationShareContentBlockSchema.safeParse(withItem(JSON.parse('{"__proto__":{"a":1}}')))
      .success,
    false,
  );

  let deep: Record<string, unknown> = {};
  for (let i = 0; i < 20; i += 1) deep = { nested: deep };
  assert.equal(conversationShareContentBlockSchema.safeParse(withItem(deep)).success, false);
});

test("conversation-share-content: 读端独立解码丢弃认不出的块", () => {
  const decoded = decodeConversationShareContentBlocks([
    workflowBlock(),
    { type: "unknown-block", payload: {} },
    null,
  ]);

  assert.equal(decoded.length, 1);
  assert.equal(decoded[0]?.type, "workflow");
  assert.deepEqual(decodeConversationShareContentBlocks(undefined), []);
});

test("conversation-share-content: 按 content_block_versions 协商能力", () => {
  assert.equal(supportsConversationShareContent({}), false);
  assert.equal(supportsConversationShareContent({ content_block_versions: { workflow: 1 } }), true);
  assert.equal(
    supportsConversationShareContent({ content_block_versions: { workflow: 1 } }, "workflow", 2),
    false,
  );
  assert.equal(
    supportsConversationShareContent({ content_block_versions: { workflow: 2 } }, "workflow", 2),
    true,
  );
  assert.equal(
    supportsConversationShareContent(
      { content_block_versions: { "tool-presentation": 1 } },
      "tool-presentation",
    ),
    true,
  );
});
