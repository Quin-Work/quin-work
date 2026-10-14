import type { ChatBotPlatform } from "./types.js";

/**
 * 卡片/模板抽象（PRD-Luan-Work.md FR-16.9，P0）。
 *
 * 八个平台的"富消息"差异极大：Teams 有 Adaptive Card、飞书/Lark 有交互卡片、
 * WhatsApp 在 24 小时客服窗口外**只能发预注册模板**（免费文本会被平台直接拒收）。
 * 上层（runtime、审批、产物回传）因此只做两件事：
 * - 用统一的 `ChatBotCard` 表达"想发一张什么卡"；
 * - 用 {@link planChatBotCard} 拿到**投递策略**：原生卡片 / 降级纯文本 / 模板消息 / 无法投递。
 *
 * 平台差异仍然关在适配器里：这里不做任何平台载荷的拼装（那是各适配器 `sendCard` 的事），
 * 基座只负责**决策与降级文案**——决策只有一份，八个平台才不会各降各的。
 *
 * 降级是**如实的降级**：按钮变成"回复 value"的文字指引，而不是把按钮文案混进正文
 * 让用户以为点得动。降级文案里绝不丢信息：标题、正文、可选操作都在。
 */

/** 卡片上的一段结构化正文。 */
export interface ChatBotCardSection {
  readonly title?: string | undefined;
  readonly body: string;
}

/** 卡片上的一个操作按钮。降级为文本时渲染成「回复 `<value>`」的指引。 */
export interface ChatBotCardAction {
  readonly label: string;
  /** 用户降级路径下要回复的原串（审批流里就是 `1` / `2` 这类编号）。 */
  readonly value: string;
}

/** 跨平台公共子集的卡片。平台特有能力（轮播、图片组…）不进这个模型——那是适配器的事。 */
export type ChatBotCard =
  | ({ readonly kind: "note" } & ChatBotCardSection)
  /** 产物/链接卡：标题可点，附一句说明。 */
  | {
      readonly kind: "artifact";
      readonly title: string;
      readonly url: string;
      readonly description?: string | undefined;
    }
  /** 交互卡：正文加一组按钮（审批、确认……）。 */
  | {
      readonly kind: "confirm";
      readonly title: string;
      readonly body: string;
      readonly actions: readonly ChatBotCardAction[];
    };

/** 窗口关闭后可用的平台预注册模板消息（WhatsApp HSM 等）。 */
export interface ChatBotTemplateMessage {
  readonly templateName: string;
  /** BCP-47 语言标签；WhatsApp 模板按语言审核，缺省 `en`。 */
  readonly languageCode?: string | undefined;
  /** 模板占位符按序取值。 */
  readonly params: readonly string[];
}

/** 卡片投递策略：调用方按 `strategy` 分派，不再自己猜平台能不能发卡。 */
export type ChatBotCardPlan =
  /** 平台支持原生卡片：适配器按自己的载荷拼装并发送。 */
  | { readonly strategy: "native" }
  /** 降级为纯文本：`text` 已按卡片内容渲染好，直接走普通发送。 */
  | { readonly strategy: "text"; readonly text: string; readonly reason: "cards-not-supported" }
  /** 窗口关闭（WhatsApp 语义）：改发预注册模板。 */
  | {
      readonly strategy: "template";
      readonly template: ChatBotTemplateMessage;
      readonly reason: "service-window-closed";
    }
  /** 无法投递：窗口关闭且没有可用模板——免费文本此时也会被平台拒收。 */
  | { readonly strategy: "undeliverable"; readonly reason: "no-template-outside-window" };

export interface PlanChatBotCardInput {
  readonly platform: ChatBotPlatform;
  readonly card: ChatBotCard;
  /** 平台是否具备原生**展示类**卡片能力（note / artifact；适配器 capabilities 声明）。 */
  readonly supportsCards: boolean;
  /**
   * 卡片上的**按钮**能不能回传到会话（Teams 的 action submit、飞书卡片回调…）。
   * 展示类卡片只需要"发出去"，按钮卡片还需要"点回来"的回调管线——今天是
   * `false`（还没有平台接好回调），所以 confirm 卡一律降级成"回复编号"的文本，
   * 决不会发一张点不动的假卡。
   */
  readonly supportsCardActions?: boolean | undefined;
  /**
   * 会话窗口是否开放（WhatsApp 的 24h 客服窗口语义：窗口内用户最近来过消息）。
   * 只有 whatsapp 消费这个字段；其它平台传不传都是 `native`/`text` 二选一。
   */
  readonly serviceWindowOpen?: boolean | undefined;
  /** 窗口关闭时可用的已注册模板；缺省 = 没有模板（→ `undeliverable`）。 */
  readonly windowClosedTemplate?: ChatBotTemplateMessage | undefined;
}

/**
 * 卡片投递决策（纯函数）。
 *
 * 顺序即语义：**先看平台能力，再看窗口**。WhatsApp 在窗口关闭时即使配了 `sendCard`
 * 也发不出去免费文本——所以窗口判断必须先于"能不能发卡"的降级，否则会把
 * "降级文本"发给一个必然拒收的端点。
 */
export function planChatBotCard(input: PlanChatBotCardInput): ChatBotCardPlan {
  const windowClosed =
    input.platform === "whatsapp" && input.serviceWindowOpen !== true;
  if (windowClosed) {
    // 窗口外的模板必须是**文本可表达**的：卡片里带按钮/链接的富内容塞不进模板占位符，
    // 所以模板路径只承接 note 卡；其它卡在窗口外等于没有合法载体。
    const template = input.windowClosedTemplate;
    if (template && input.card.kind === "note") {
      return {
        strategy: "template",
        template: {
          languageCode: "en",
          ...template,
          params: template.params,
        },
        reason: "service-window-closed",
      };
    }
    return { strategy: "undeliverable", reason: "no-template-outside-window" };
  }
  if (!input.supportsCards) {
    return {
      strategy: "text",
      text: renderChatBotCardAsText(input.card),
      reason: "cards-not-supported",
    };
  }
  // 展示类卡片发得出去就行；confirm 卡的按钮要靠回调管线收回来，接好之前一律降级。
  if (input.card.kind === "confirm" && input.supportsCardActions !== true) {
    return {
      strategy: "text",
      text: renderChatBotCardAsText(input.card),
      reason: "cards-not-supported",
    };
  }
  return { strategy: "native" };
}

/**
 * 卡片 → 纯文本的统一降级渲染。
 *
 * 交互按钮渲染成「回复 `<value>`」的指引——降级后用户仍然知道有哪些选择、
 * 怎么表达选择，而不是看到一排点不动的按钮名。
 */
export function renderChatBotCardAsText(card: ChatBotCard): string {
  const lines: string[] = [];
  switch (card.kind) {
    case "note":
      if (card.title !== undefined && card.title.trim() !== "") {
        lines.push(card.title, "");
      }
      lines.push(card.body);
      break;
    case "artifact":
      lines.push(`${card.title}：${card.url}`);
      if (card.description !== undefined && card.description.trim() !== "") {
        lines.push(card.description);
      }
      break;
    case "confirm":
      lines.push(card.title, "", card.body, "");
      for (const action of card.actions) {
        lines.push(`· ${action.label}：回复 \`${action.value}\``);
      }
      break;
  }
  return lines.join("\n").trim();
}
