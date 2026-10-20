import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createReplayableSession } from "../src/nativeClientSdk.js";
import { SDK_SCENARIOS, runScenario } from "../../../scripts/native-sdk/vectors.mts";
import { buildOutputs } from "../../../scripts/build-native-sdk.mts";

/**
 * 原生客户端 SDK 的参考实现与一致性向量（PRD FR-8.24）。
 *
 * 这组用例盯的是**三端会照抄的四条不变量**——它们错了，三端就会一起错，
 * 而且表现是"某一端偶尔少一行"这种没人能复现的问题：
 *   ① 快照是唯一重置点，早于快照水位的帧必须丢弃（重连后重放旧帧很常见）；
 *   ② 断档只降级不静默：进入重同步，界面据此显示"正在恢复"；
 *   ③ 命令与审批按 id 幂等（重发不得产生第二次副作用）；
 *   ④ 向量必须与参考实现逐字节一致（三端照的是向量，不是我们的记忆）。
 */

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const sdkRoot = join(repoRoot, "native", "sdk");

test("快照之后按序推进游标；早于快照水位的旧帧被丢弃，不重复追加", () => {
  const session = createReplayableSession();
  session.applySnapshot({
    logEpoch: "e1",
    rows: [{ rowId: 1, text: "hello" }],
    seq: 10,
    subscriptionId: "s1",
  });

  const applied = session.applyFrame({
    deltas: [{ append: " world", op: "row.delta", path: "text", rowId: 1 }],
    fromSeq: 10,
    logEpoch: "e1",
    subscriptionId: "s1",
    toSeq: 11,
  });
  assert.deepEqual(applied, { applied: true, gap: false });
  assert.equal(session.getState().cursor?.seq, 11);

  // 断线重连：先收到一条**早于**快照水位的旧帧（真实链路里很常见）。
  session.markDisconnected();
  session.applySnapshot({
    logEpoch: "e1",
    rows: [{ rowId: 1, text: "hello world" }],
    seq: 11,
    subscriptionId: "s1",
  });
  const stale = session.applyFrame({
    deltas: [{ append: " world", op: "row.delta", path: "text", rowId: 1 }],
    fromSeq: 10,
    logEpoch: "e1",
    subscriptionId: "s1",
    toSeq: 11,
  });
  assert.equal(stale.applied, false, "旧帧必须被拒");
  assert.equal(
    session.getState().rows[0]?.text,
    "hello world",
    "重复追加会让同一句话出现两次——这正是要防的",
  );
});

test("断档与换 epoch 都只降级不静默：进入重同步，且不应用那一帧", () => {
  for (const frame of [
    { fromSeq: 7, logEpoch: "e1", subscriptionId: "s1", toSeq: 8 },
    { fromSeq: 5, logEpoch: "e2", subscriptionId: "s1", toSeq: 6 },
    { fromSeq: 5, logEpoch: "e1", subscriptionId: "s2", toSeq: 6 },
  ]) {
    const session = createReplayableSession();
    session.applySnapshot({
      logEpoch: "e1",
      rows: [{ rowId: 1, text: "a" }],
      seq: 5,
      subscriptionId: "s1",
    });
    const result = session.applyFrame({
      deltas: [{ op: "row.appended", row: { rowId: 2, text: "b" } }],
      ...frame,
    });
    assert.equal(result.applied, false, JSON.stringify(frame));
    const state = session.getState();
    assert.equal(state.phase, "resyncing");
    assert.equal(state.needsResync, true);
    assert.deepEqual(state.rows, [{ rowId: 1, text: "a" }], "断档期间不该有半截流被画进去");
  }
});

test("没有快照就来帧：不猜初始状态（游标为 null 时任何帧都不应用）", () => {
  const session = createReplayableSession();
  const result = session.applyFrame({
    deltas: [{ op: "row.appended", row: { rowId: 1, text: "x" } }],
    fromSeq: 0,
    logEpoch: "e1",
    subscriptionId: "s1",
    toSeq: 1,
  });
  assert.equal(result.applied, false);
  assert.equal(session.getState().phase, "idle");
  assert.equal(session.getState().needsResync, true);
});

test("命令与审批按 id 幂等：重发只 +1 去重计数，不产生第二条", () => {
  const session = createReplayableSession();
  assert.equal(session.submitCommand({ body: { kind: "stop" }, commandId: "c1" }).deduplicated, 0);
  session.markDisconnected();
  assert.equal(session.submitCommand({ body: { kind: "stop" }, commandId: "c1" }).deduplicated, 1);
  assert.equal(session.settleCommand("c1"), true);
  assert.equal(session.settleCommand("c1"), false, "重复回执要当作已处理");
  assert.equal(
    session.submitCommand({ body: { kind: "stop" }, commandId: "c1" }).deduplicated,
    0,
    "结算之后再提交同 id 是一条新命令",
  );

  assert.equal(
    session.respondApproval({ decision: "allow-once", requestId: "a1" }).decision,
    "allow-once",
  );
  session.markDisconnected();
  assert.equal(
    session.respondApproval({ decision: "deny", requestId: "a1" }).decision,
    "allow-once",
    "同一次审批重发不该改决定（用户已经答过了）",
  );
});

test("一致性向量：仓库里的 vectors.json 必须与参考实现逐字节一致", async () => {
  for (const output of buildOutputs()) {
    const onDisk = await readFile(join(sdkRoot, output.file), "utf8");
    // Windows checkout 可能把 JSON 转成 CRLF；这条用例盯的是内容漂移，不是行尾风格。
    assert.equal(
      onDisk.replace(/\r\n/gu, "\n"),
      output.contents,
      `${output.file} 与参考实现不一致：跑 \`pnpm native:sdk\``,
    );
  }
});

test("向量文件本身可用：每个场景都能跑出结论，且带 phase/rows/seq 三项", async () => {
  const parsed = JSON.parse(await readFile(join(sdkRoot, "vectors.json"), "utf8")) as {
    vectors: readonly {
      expect: { needsResync: boolean; phase: string; rows: readonly unknown[]; seq: number | null };
      name: string;
    }[];
  };
  assert.equal(parsed.vectors.length, SDK_SCENARIOS.length);
  for (const vector of parsed.vectors) {
    assert.ok(vector.name.length > 0);
    assert.ok(["idle", "live", "resyncing", "closed"].includes(vector.expect.phase), vector.name);
    assert.ok(typeof vector.expect.needsResync === "boolean");
    assert.ok(Array.isArray(vector.expect.rows));
  }
  // 跑一遍手写场景，确认与生成的期望一致（防止有人手改场景却没重新生成）。
  for (const scenario of SDK_SCENARIOS) {
    const result = runScenario(scenario);
    const emitted = parsed.vectors.find((vector) => vector.name === scenario.name);
    assert.ok(emitted !== undefined, `向量里没有场景：${scenario.name}`);
    assert.equal(emitted.expect.phase, result.state.phase, scenario.name);
    assert.equal(emitted.expect.seq, result.state.cursor?.seq ?? null, scenario.name);
  }
});
