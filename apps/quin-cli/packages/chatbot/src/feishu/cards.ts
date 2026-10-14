import type { ChatBotCard } from "../cards.js";

/**
 * 统一卡片 → 飞书交互卡片的载荷映射（PRD-Quin-Work.md FR-16.9）。
 *
 * 只用飞书的经典卡片 schema（`config` / `header` / `elements`）：它比 2.0 schema
 * 的约束少、被所有端支持，而本模型只承载"标题 + 正文 + 链接"这个公共子集，
 * 用不到 2.0 的列布局与图表。文案一律 `lark_md`：链接与加粗在私聊/群聊两端渲染一致。
 *
 * `confirm` 卡在这里**只做展示**（按钮渲染成"回复 value"的文字行）：按钮点击要走
 * 卡片回调管线，接好之前由基座直接降级为纯文本（见 cards.ts 的 supportsCardActions），
 * 这个分支只是防御——万一上层绕过决策直接发卡，用户也仍能知道该怎么回复。
 */

/** 飞书卡片的标题条颜色：中性信息用 blue，不假装这是告警或成功。 */
const HEADER_TEMPLATE = "blue";

export function buildFeishuInteractiveCard(card: ChatBotCard): Record<string, unknown> {
  const elements: Record<string, unknown>[] = [];
  let header: Record<string, unknown> | undefined;

  switch (card.kind) {
    case "note":
      if (card.title !== undefined && card.title.trim() !== "") {
        header = {
          template: HEADER_TEMPLATE,
          title: { content: card.title, tag: "plain_text" },
          tag: "header",
        };
      }
      elements.push(markdown(card.body));
      break;
    case "artifact":
      header = {
        template: HEADER_TEMPLATE,
        title: { content: card.title, tag: "plain_text" },
        tag: "header",
      };
      elements.push(markdown(`[${card.title}](${card.url})`));
      if (card.description !== undefined && card.description.trim() !== "") {
        elements.push(markdown(card.description));
      }
      break;
    case "confirm":
      header = {
        template: HEADER_TEMPLATE,
        title: { content: card.title, tag: "plain_text" },
        tag: "header",
      };
      elements.push(markdown(card.body));
      // 防御分支：按钮回调管线接好前，按钮以文字呈现（与基座降级文案同一信息量）。
      elements.push(
        markdown(card.actions.map((action) => `· ${action.label}：回复 \`${action.value}\``).join("\n")),
      );
      break;
  }

  return {
    ...(header === undefined ? {} : { header }),
    config: { wide_screen_mode: true },
    elements,
  };
}

function markdown(content: string): Record<string, unknown> {
  return { tag: "div", text: { content, tag: "lark_md" } };
}
