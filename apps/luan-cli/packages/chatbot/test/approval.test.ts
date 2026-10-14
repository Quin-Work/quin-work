import assert from "node:assert/strict";
import test from "node:test";
import {
  APPROVAL_ID_ALPHABET,
  APPROVAL_ID_LENGTH,
  APPROVAL_MAX_PREVIEW_CHARS,
  createChatApprovalRegistry,
  parseApprovalCommand,
  truncateApprovalPreview,
} from "../src/approval.js";

/**
 * 聊天里的工具审批（PRD-Luan-Work.md FR-15）。
 *
 * 这组用例围着四种"误批"设计（每一种都对应一个真实的越权场景）：
 *   ① 别的会话/别人来批 → 必须 forbidden；
 *   ② 重复回复翻转结果 → 必须 already_decided 且返回第一次的决定；
 *   ③ 过期后补批 → 必须 expired，绝不复活；
 *   ④ 摘要过长（可能含凭据）→ 必须截断后才进群聊。
 */

const CONVERSATION = "telegram:group:-100123";
const REQUESTER = "user-42";

function registry(overrides: { now?: () => number; ttlMs?: number; maxPending?: number } = {}) {
  let counter = 0;
  return createChatApprovalRegistry({
    newId: () => `${APPROVAL_ID_ALPHABET[counter++ % APPROVAL_ID_ALPHABET.length]}`.repeat(APPROVAL_ID_LENGTH),
    ...overrides,
  });
}

const request = (r: ReturnType<typeof registry>, toolName = "Bash", preview = "rm -rf ./dist") =>
  r.request({ conversationKey: CONVERSATION, preview, requesterId: REQUESTER, toolName });

test("请求：id 无歧义、带 TTL、摘要被裁剪；空摘要与会话键直接拒绝", () => {
  const r = registry({ now: () => 1_000 });
  const approval = request(r);
  assert.equal(approval.id.length, APPROVAL_ID_LENGTH);
  assert.equal([...approval.id].every((char) => APPROVAL_ID_ALPHABET.includes(char)), true);
  // 人眼读+手打：不能出现 0/O/1/I/L。
  assert.equal([...approval.id].some((char) => "01OIL".includes(char)), false);
  assert.equal(approval.expiresAt, 1_000 + 10 * 60 * 1000);
  assert.deepEqual(approval.allowedActions, ["allow_once", "allow_always", "deny"]);

  const long = `${"x".repeat(APPROVAL_MAX_PREVIEW_CHARS + 50)}`;
  assert.equal(truncateApprovalPreview(long).length, APPROVAL_MAX_PREVIEW_CHARS);
  assert.equal(truncateApprovalPreview(long).endsWith("…"), true);
  // 换行会被压平：群聊里多行摘要会渲染成一大块，读不出重点。
  assert.equal(truncateApprovalPreview("a\n\nb"), "a b");

  assert.throws(() => r.request({ conversationKey: CONVERSATION, preview: "   ", requesterId: REQUESTER, toolName: "Bash" }), /摘要/u);
  assert.throws(() => r.request({ conversationKey: " ", preview: "ok", requesterId: REQUESTER, toolName: "Bash" }), /会话键/u);
});

test("命令解析：approve / deny / @botname 后缀；非命令返回 null、写错返回 invalid", () => {
  const id = "AB23CD";
  assert.deepEqual(parseApprovalCommand(`/approve ${id.toLowerCase()}`), {
    action: "allow_once",
    approvalId: id,
    kind: "decision",
  });
  assert.deepEqual(parseApprovalCommand(`/deny ${id}`), { action: "deny", approvalId: id, kind: "decision" });
  // 群里多 bot 在线时平台会带 @后缀。
  assert.deepEqual(parseApprovalCommand(`/APPROVE@luan_bot ${id}`), {
    action: "allow_once",
    approvalId: id,
    kind: "decision",
  });

  // 不是审批命令 → null（交给上层当普通文本，bot 不该抢答）。
  assert.equal(parseApprovalCommand("approve AB23CD"), null);
  assert.equal(parseApprovalCommand("/status"), null);
  assert.equal(parseApprovalCommand(""), null);

  // 看起来是审批命令但写错了 → invalid（要回提示）。
  assert.equal(parseApprovalCommand("/approve").kind, "invalid");
  assert.equal(parseApprovalCommand(`/approve ${id} extra`).kind, "invalid");
  const ambiguous = parseApprovalCommand("/approve AB01CD");
  assert.equal(ambiguous.kind, "invalid");
  if (ambiguous.kind === "invalid") assert.match(ambiguous.reason, /0\/O\/1\/I\/L/u);
});

test("决定：允许/拒绝都生效，且第一次决定即终态（重复回复不翻转）", () => {
  const r = registry();
  const approved = request(r);
  const decision = r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: approved.id, conversationKey: CONVERSATION });
  assert.equal(decision.kind, "approved");
  assert.equal(r.pending().length, 0);

  // 再来一次 deny：必须返回 already_decided 且带**第一次**的决定——否则"先拒绝再批准"就是提权路径。
  const again = r.decide({ action: "deny", actorId: REQUESTER, approvalId: approved.id, conversationKey: CONVERSATION });
  assert.equal(again.kind, "already_decided");
  if (again.kind === "already_decided") assert.equal(again.firstAction, "allow_once");

  const denied = request(r);
  const refused = r.decide({ action: "deny", actorId: REQUESTER, approvalId: denied.id, conversationKey: CONVERSATION });
  assert.equal(refused.kind, "denied");
  const flip = r.decide({ action: "allow_always", actorId: REQUESTER, approvalId: denied.id, conversationKey: CONVERSATION });
  assert.equal(flip.kind, "already_decided");
  if (flip.kind === "already_decided") assert.equal(flip.firstAction, "deny");
});

test("越权：别的会话或别人来批一律 forbidden（id 泄漏不等于审批权）", () => {
  const r = registry();
  const approval = request(r);
  const otherConversation = r.decide({
    action: "allow_once",
    actorId: REQUESTER,
    approvalId: approval.id,
    conversationKey: "telegram:group:-999",
  });
  assert.equal(otherConversation.kind, "forbidden");

  const otherActor = r.decide({
    action: "allow_once",
    actorId: "someone-else",
    approvalId: approval.id,
    conversationKey: CONVERSATION,
  });
  assert.equal(otherActor.kind, "forbidden");

  // 两次越权都不该消费掉这个审批：发起人仍然可以决定。
  assert.equal(r.pending().length, 1);
  assert.equal(
    r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: approval.id, conversationKey: CONVERSATION }).kind,
    "approved",
  );
});

test("过期：TTL 之后回复返回 expired，绝不补批", () => {
  let now = 1_000;
  const r = registry({ now: () => now });
  const approval = request(r);
  now += 10 * 60 * 1000 + 1;
  const late = r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: approval.id, conversationKey: CONVERSATION });
  assert.equal(late.kind, "expired");
  // 过期不是"没发生过"：调用方据此把工具调用判为拒绝，而不是继续等待。
  assert.equal(r.pending().length, 1);
});

test("未知 id：返回 unknown（打错与伪造同样处理）", () => {
  const r = registry();
  assert.equal(
    r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: "ZZZZZZ", conversationKey: CONVERSATION }).kind,
    "unknown",
  );
});

test("白名单：请求可以只允许某些动作（例如运维只批「这一次」）", () => {
  const r = registry();
  const approval = r.request({
    allowedActions: ["allow_once", "deny"],
    conversationKey: CONVERSATION,
    preview: "deploy",
    requesterId: REQUESTER,
    toolName: "Bash",
  });
  const always = r.decide({ action: "allow_always", actorId: REQUESTER, approvalId: approval.id, conversationKey: CONVERSATION });
  assert.equal(always.kind, "forbidden");
  assert.equal(
    r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: approval.id, conversationKey: CONVERSATION }).kind,
    "approved",
  );
});

test("上限：挂起数有界，且只淘汰**未决定**的请求（已决定的要留给 already_decided）", () => {
  const r = registry({ maxPending: 2 });
  const first = request(r, "Bash", "one");
  assert.equal(r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: first.id, conversationKey: CONVERSATION }).kind, "approved");

  const second = request(r, "Bash", "two");
  const third = request(r, "Bash", "three");
  // 已决定的那条仍在表里（能回答 already_decided），未决定的两条把上限填满。
  assert.equal(
    r.decide({ action: "deny", actorId: REQUESTER, approvalId: first.id, conversationKey: CONVERSATION }).kind,
    "already_decided",
  );

  const fourth = request(r, "Bash", "four");
  assert.equal(fourth.preview, "four");
  // 被淘汰的是最早的**未决定**请求：它变成 unknown（而不是静默批准）。
  const evicted = [second, third].filter(
    (candidate) => r.decide({ action: "allow_once", actorId: REQUESTER, approvalId: candidate.id, conversationKey: CONVERSATION }).kind === "unknown",
  );
  assert.equal(evicted.length, 1);
});
