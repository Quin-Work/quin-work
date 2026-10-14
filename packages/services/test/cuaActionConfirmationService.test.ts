import assert from "node:assert/strict";
import test from "node:test";
import { CUA_ACTION_CONFIRMATION_CHANNEL } from "@luan/shared";
import { createCuaActionConfirmationService } from "../src/cua-permission-broker/cuaActionConfirmationService.js";

/**
 * 动作前确认（PRD FR-7.7）：没授权的写动作**当场问一次**，而不是只回一句"拒绝"。
 *
 * 用例盯的是"人不在时会怎样"——这是自动化的常态：
 * 超时即拒绝、上限不再排队、广播只在新待确认时发一次，以及"是否命中"的返回值可信。
 */

const app = { exePath: String.raw`C:\Apps\Editor.exe`, name: "记事本", processId: 42 };
const request = {
  id: "p",
  isReadOnly: false,
  method: "click",
  params: { x: 820, y: 460 },
  targetApp: app,
};

function harness(options: { readonly timeoutMs?: number; readonly maxPending?: number } = {}) {
  const broadcasts: { channel: string; payload: unknown }[] = [];
  let clock = 1_000;
  const service = createCuaActionConfirmationService({
    broadcast: {
      async send(message) {
        broadcasts.push(message);
      },
    },
    defaultTimeoutMs: options.timeoutMs ?? 5_000,
    ...(options.maxPending === undefined ? {} : { maxPending: options.maxPending }),
    now: () => clock,
    randomId: (() => {
      let n = 0;
      return () => `id-${++n}`;
    })(),
  });
  return {
    advance(ms: number) {
      clock += ms;
    },
    broadcasts,
    service,
  };
}

test("允许一次：答复能解开等待，并向界面广播了一条待确认（含预览）", async () => {
  const h = harness();
  const waiting = h.service.requestConfirmation({ request });

  // 广播在"挂起之后"发出：界面收到时 listPending 一定能查到它。
  await new Promise((resolve) => setTimeout(resolve, 0));
  const pending = await h.service.listPending();
  assert.equal(pending.length, 1);
  assert.equal(pending[0]?.id, "id-1");
  assert.match(pending[0]?.preview?.summary ?? "", /记事本/u);
  assert.deepEqual(
    h.broadcasts.map((entry) => entry.channel),
    [CUA_ACTION_CONFIRMATION_CHANNEL],
  );

  assert.equal(await h.service.respond({ decision: "allow-once", id: "id-1" }), true);
  assert.deepEqual(
    await waiting,
    { allowed: true },
    "允许一次必须原样不带 rememberAlways——带上就等于悄悄记住了",
  );
  assert.deepEqual(await h.service.listPending(), [], "答复过的不该继续挂着");
});

test("始终允许：放行，并把「记住」带出去由宿主写授权表（这一层不写设置）", async () => {
  const h = harness();
  const waiting = h.service.requestConfirmation({ request });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await h.service.respond({ decision: "allow-always", id: "id-1" });
  assert.deepEqual(
    await waiting,
    { allowed: true, rememberAlways: true },
    "界面点了始终允许，宿主必须能知道该记一条授权",
  );
});

test("拒绝：明确拒绝的说法原样带回（不能变成「没发生」）", async () => {
  const h = harness();
  const waiting = h.service.requestConfirmation({ request });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await h.service.respond({ decision: "deny", id: "id-1" });
  const decision = await waiting;
  assert.equal(decision.allowed, false);
  assert.match(decision.reason ?? "", /拒绝/u);
});

test("超时：人不在就不做（fail-closed）", async () => {
  const h = harness({ timeoutMs: 30 });
  const decision = await h.service.requestConfirmation({ request });
  assert.equal(decision.allowed, false);
  assert.match(decision.reason ?? "", /超时/u);
  assert.deepEqual(await h.service.listPending(), []);
});

test("过期即不在列表里（TTL 与审批编号同一条道理）", async () => {
  const h = harness({ timeoutMs: 1_000 });
  const waiting = h.service.requestConfirmation({ request });
  await new Promise((resolve) => setTimeout(resolve, 0));
  h.advance(2_000);
  assert.deepEqual(await h.service.listPending(), []);
  await waiting.catch(() => undefined);
});

test("上限：待确认堆满时不再排队（排队等于无限期挂住 agent）", async () => {
  const h = harness({ maxPending: 1, timeoutMs: 10_000 });
  const first = h.service.requestConfirmation({ request });
  await new Promise((resolve) => setTimeout(resolve, 0));

  const second = await h.service.requestConfirmation({ request });
  assert.equal(second.allowed, false);
  assert.match(second.reason ?? "", /待确认/u);

  await h.service.respond({ decision: "deny", id: "id-1" });
  await first;
});

test("答复未知/已处理的编号：返回 false（界面据此显示「已处理」而不是假装成功）", async () => {
  const h = harness();
  assert.equal(await h.service.respond({ decision: "allow-once", id: "nope" }), false);
});
