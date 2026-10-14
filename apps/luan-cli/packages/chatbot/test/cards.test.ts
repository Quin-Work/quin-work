import assert from "node:assert/strict";
import test from "node:test";
import {
  planChatBotCard,
  renderChatBotCardAsText,
  type ChatBotCard,
} from "../src/cards.js";
import { buildFeishuInteractiveCard } from "../src/feishu/cards.js";

/**
 * 卡片/模板抽象（FR-16.9）的决策与降级。
 *
 * 决策只有一份，八个平台才不会各降各的——这里钉住的是**顺序与口径**：
 * WhatsApp 窗口判断先于能力降级（窗口外连文本都发不出去，降级文案没有意义）；
 * confirm 卡在没有按钮回调管线时一律降级（不发点不动的假卡）；
 * 降级文案不丢信息（标题、正文、可选操作都在）。
 */

const note: ChatBotCard = { body: "任务已经跑完，结果在附件里。", kind: "note", title: "跑完了" };
const artifact: ChatBotCard = {
  description: "昨晚的构建产物",
  kind: "artifact",
  title: "report.html",
  url: "https://example.com/report.html",
};
const confirm: ChatBotCard = {
  actions: [
    { label: "允许一次", value: "1" },
    { label: "拒绝", value: "2" },
  ],
  body: "要运行 `rm -rf build`",
  kind: "confirm",
  title: "工具审批",
};

test("能力降级：不支持卡片 → 渲染成结构完整的纯文本", () => {
  const plan = planChatBotCard({
    card: confirm,
    platform: "discord",
    supportsCards: false,
  });
  assert.equal(plan.strategy, "text");
  if (plan.strategy !== "text") return;
  assert.equal(plan.reason, "cards-not-supported");
  // 降级不丢信息：标题、正文、每个按钮的 label 与回复值都在。
  assert.match(plan.text, /工具审批/u);
  assert.match(plan.text, /rm -rf build/u);
  assert.match(plan.text, /允许一次：回复 `1`/u);
  assert.match(plan.text, /拒绝：回复 `2`/u);
});

test("confirm 卡在按钮回调接线前一律降级（不发点不动的假卡）", () => {
  const plan = planChatBotCard({
    card: confirm,
    platform: "teams",
    supportsCards: true,
  });
  assert.equal(plan.strategy, "text");

  const wired = planChatBotCard({
    card: confirm,
    platform: "teams",
    supportsCardActions: true,
    supportsCards: true,
  });
  assert.equal(wired.strategy, "native");
});

test("展示类卡片在支持的平台走原生", () => {
  assert.equal(
    planChatBotCard({ card: note, platform: "feishu", supportsCards: true }).strategy,
    "native",
  );
  assert.equal(
    planChatBotCard({ card: artifact, platform: "feishu", supportsCards: true }).strategy,
    "native",
  );
});

test("WhatsApp 窗口语义先于能力降级：窗口关闭时降级文本没有意义", () => {
  // 窗口关闭 + 没有模板 → 无法投递（此时发文本也会被平台拒收）。
  const blocked = planChatBotCard({
    card: note,
    platform: "whatsapp",
    serviceWindowOpen: false,
    supportsCards: false,
  });
  assert.equal(blocked.strategy, "undeliverable");

  // 窗口关闭 + note 卡 + 已注册模板 → 改发模板。
  const templated = planChatBotCard({
    card: note,
    platform: "whatsapp",
    serviceWindowOpen: false,
    supportsCards: false,
    windowClosedTemplate: { params: [note.body], templateName: "task_update" },
  });
  assert.equal(templated.strategy, "template");
  if (templated.strategy !== "template") return;
  assert.equal(templated.template.templateName, "task_update");
  assert.deepEqual(templated.template.params, [note.body]);
  assert.equal(templated.template.languageCode, "en", "缺省语言按 WhatsApp 审核习惯给 en");

  // 非 note 卡在窗口外没有合法载体（模板塞不下按钮/链接）。
  const rich = planChatBotCard({
    card: artifact,
    platform: "whatsapp",
    serviceWindowOpen: false,
    supportsCards: true,
    windowClosedTemplate: { params: [], templateName: "task_update" },
  });
  assert.equal(rich.strategy, "undeliverable");

  // 窗口开着（或用户来过消息）→ 与其它平台同一套降级规则。
  const open = planChatBotCard({
    card: note,
    platform: "whatsapp",
    serviceWindowOpen: true,
    supportsCards: false,
  });
  assert.equal(open.strategy, "text");
});

test("降级渲染：note 与 artifact 的文本形态", () => {
  const noteText = renderChatBotCardAsText(note);
  assert.match(noteText, /^跑完了\n\n任务已经跑完/u);

  const artifactText = renderChatBotCardAsText(artifact);
  assert.match(artifactText, /report\.html：https:\/\/example\.com\/report\.html/u);
  assert.match(artifactText, /昨晚的构建产物/u);
});

test("飞书载荷：经典 schema，note 带标题条，artifact 是可点链接", () => {
  const noteCard = buildFeishuInteractiveCard(note);
  assert.deepEqual(noteCard.config, { wide_screen_mode: true });
  const noteHeader = noteCard.header as { title: { content: string }; template: string };
  assert.equal(noteHeader.title.content, "跑完了");
  assert.equal(noteHeader.template, "blue");
  const noteElements = noteCard.elements as { text: { content: string; tag: string } }[];
  assert.equal(noteElements[0]?.text.tag, "lark_md");
  assert.equal(noteElements[0]?.text.content, note.body);

  const artifactCard = buildFeishuInteractiveCard(artifact);
  const artifactElements = artifactCard.elements as { text: { content: string } }[];
  assert.match(artifactElements[0]?.text.content ?? "", /\[report\.html\]\(https:\/\/example\.com\/report\.html\)/u);
  assert.equal(artifactElements[1]?.text.content, "昨晚的构建产物");

  // 无标题的 note 不带 header（空标题条在飞书端是难看的白条）。
  const bare = buildFeishuInteractiveCard({ body: "只有一句话", kind: "note" });
  assert.equal(bare.header, undefined);
});
