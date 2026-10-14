import assert from "node:assert/strict";
import test from "node:test";
import type { CommandAck } from "@luan/shared/luan-protocol-v4";
import {
  base64ToBytes,
  createReadAloudPlayer,
  type ReadAloudAudioElement,
  type ReadAloudState,
} from "../src/v4/readAloud/readAloudPlayer.js";

/**
 * 朗读播放器（PRD-Luan-Work.md FR-14.8）在浏览器之外能钉住的部分。
 *
 * 三件真正会出错的事：
 * 1. **分段顺序**：必须按 1..N 顺序播，播完一段才要下一段（串行，不并发合成）；
 * 2. **停止要"停干净"**：停止后迟到的合成结果必须被丢弃（请求没法撤回，只能不播）；
 * 3. **失败要说得出原因**：协议拒绝、传输异常、播放失败三种都要落到 `error` 上，
 *    而不是留一个"正在播放"的假状态。
 */

interface FakeAudio extends ReadAloudAudioElement {
  endedCount: number;
}

function fakeAudioFactory(created: FakeAudio[]): () => FakeAudio {
  return () => {
    const element: FakeAudio = {
      endedCount: 0,
      onended: null,
      onerror: null,
      pause: () => {},
      play: () => {},
      src: "",
    };
    created.push(element);
    return element;
  };
}

function speakAck(text: string): CommandAck {
  return {
    commandId: `cmd-${text}`,
    result: {
      artifactId: `art-${text}`,
      audioBase64: Buffer.from(text).toString("base64"),
      byteSize: text.length,
      chars: text.length,
      cost: { unknown: true },
      mimeType: "audio/mpeg",
      providerId: "openai",
      type: "speakText",
      voice: "alloy",
    },
    revisionAtDecision: 1,
    status: "accepted",
  };
}

function playerOf(speak: (payload: { text: string }) => Promise<CommandAck>) {
  const created: FakeAudio[] = [];
  const player = createReadAloudPlayer({
    createAudio: fakeAudioFactory(created),
    createSource: () => ({ revoke: () => {}, url: "blob:test" }),
    speak: speak as never,
  });
  const states: ReadAloudState[] = [];
  player.subscribe(() => states.push(player.getSnapshot()));
  return { created, player, states };
}

/** 让排队的 promise 全部落地。 */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test("按段顺序合成并播放：第一段开播时就预取第二段，播放仍是串行", async () => {
  const spoken: string[] = [];
  const text = `${"甲".repeat(600)}。${"乙".repeat(600)}。`;
  const { created, player } = playerOf(async (payload) => {
    spoken.push(payload.text);
    return speakAck(payload.text.slice(0, 4));
  });

  player.start("row-1", text);
  await flush();
  // 预取：第一段一开播就把第二段要上（否则段间会有一次网络停顿）
  assert.equal(spoken.length, 2);
  assert.ok(spoken[0]?.startsWith("甲"));
  assert.ok(spoken[1]?.startsWith("乙"));
  assert.equal(player.getSnapshot().status, "playing");
  assert.equal(player.getSnapshot().chunkCount, 2);
  assert.equal(player.getSnapshot().chunkIndex, 1);
  // 但只有第一段真的在播——不会两条一起响
  assert.equal(created.length, 1);

  created[0]?.onended?.();
  await flush();
  assert.equal(spoken.length, 2, "第二段已经预取过，不该再请求一次");
  assert.equal(created.length, 2, "第二段接着播");
  assert.equal(player.getSnapshot().chunkIndex, 2);
  assert.equal(player.getSnapshot().rowId, "row-1");

  created[1]?.onended?.();
  await flush();
  assert.equal(player.getSnapshot().status, "idle", "全部播完回到 idle");
  assert.equal(player.getSnapshot().rowId, null);
  assert.equal(player.getSnapshot().chunkIndex, 0);
});

test("最后一段之后不再预取（不白白多花一次合成）", async () => {
  const spoken: string[] = [];
  const { created, player } = playerOf(async (payload) => {
    spoken.push(payload.text);
    return speakAck(payload.text.slice(0, 2));
  });

  player.start("row-1", "只有一段。");
  await flush();
  assert.equal(spoken.length, 1);
  created[0]?.onended?.();
  await flush();
  assert.equal(spoken.length, 1, "没有下一段就不该再请求");
  assert.equal(player.getSnapshot().status, "idle");
});

test("停止：迟到的合成结果被丢弃，不播也不留在状态里", async () => {
  const created: FakeAudio[] = [];
  let resolveSpeak: ((ack: CommandAck) => void) | null = null;
  const player = createReadAloudPlayer({
    createAudio: fakeAudioFactory(created),
    createSource: () => ({ revoke: () => {}, url: "blob:test" }),
    speak: (payload) =>
      new Promise<CommandAck>((resolve) => {
        resolveSpeak = () => resolve(speakAck(payload.text));
      }),
  });

  player.start("row-1", "你好，世界。");
  await flush();
  player.stop();
  assert.equal(player.getSnapshot().status, "idle");

  resolveSpeak?.(speakAck("你好"));
  await flush();
  assert.equal(created.length, 0, "停止后不该再创建播放器");
  assert.equal(player.getSnapshot().status, "idle");
});

test("换成另一条消息：旧那条的迟到结果同样丢弃（不会两条一起响）", async () => {
  const created: FakeAudio[] = [];
  const resolvers: Array<(ack: CommandAck) => void> = [];
  const player = createReadAloudPlayer({
    createAudio: fakeAudioFactory(created),
    createSource: () => ({ revoke: () => {}, url: "blob:test" }),
    speak: (payload) =>
      new Promise<CommandAck>((resolve) => {
        resolvers.push(() => resolve(speakAck(payload.text)));
      }),
  });

  player.start("row-1", "第一条。");
  await flush();
  player.start("row-2", "第二条。");
  await flush();

  resolvers[0]?.(speakAck("第一条"));
  await flush();
  assert.equal(created.length, 0, "第一条的迟到结果不该播");

  resolvers[1]?.(speakAck("第二条"));
  await flush();
  assert.equal(created.length, 1);
  assert.equal(player.getSnapshot().rowId, "row-2");
});

test("协议拒绝：reasonCode 与那句话都留在 error 上，状态回 idle", async () => {
  const { player } = playerOf(async () => ({
    commandId: "cmd",
    message: "没有可用于「语音合成」的 provider。",
    reasonCode: "fault.command.readAloudRejected.synthesize_failed",
    revisionAtDecision: 1,
    status: "rejected",
  }));

  player.start("row-1", "念不出来。");
  await flush();
  const state = player.getSnapshot();
  assert.equal(state.status, "idle");
  assert.equal(state.error?.reasonCode, "fault.command.readAloudRejected.synthesize_failed");
  assert.match(state.error?.message ?? "", /语音合成/u);
  assert.equal(state.rowId, "row-1", "失败也要记住是哪一条，界面才知道在哪行提示");
});

test("传输异常与播放失败：分别落到 transport_failed / playback_failed", async () => {
  const failing = playerOf(async () => {
    throw new Error("socket closed");
  });
  failing.player.start("row-1", "你好。");
  await flush();
  assert.equal(failing.player.getSnapshot().error?.reasonCode, "transport_failed");

  const playFails = createReadAloudPlayer({
    createAudio: () => ({
      onended: null,
      onerror: null,
      pause: () => {},
      play: () => Promise.reject(new Error("not allowed")),
      src: "",
    }),
    createSource: () => ({ revoke: () => {}, url: "blob:test" }),
    speak: async (payload) => speakAck(payload.text),
  });
  playFails.start("row-2", "你好。");
  await flush();
  assert.equal(playFails.getSnapshot().status, "idle");
  assert.equal(playFails.getSnapshot().error?.reasonCode, "playback_failed");
});

test("空文本：直接回 idle，不产生请求也不留状态", async () => {
  let calls = 0;
  const { player } = playerOf(async (payload) => {
    calls += 1;
    return speakAck(payload.text);
  });
  player.start("row-1", "   \n ");
  await flush();
  assert.equal(calls, 0);
  assert.equal(player.getSnapshot().status, "idle");
});

test("base64 → 字节：还原原始内容（播放前唯一的一次解码）", () => {
  const bytes = new TextEncoder().encode("MP3-BYTES");
  assert.deepEqual(base64ToBytes(Buffer.from(bytes).toString("base64")), bytes);
});
