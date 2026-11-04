import assert from "node:assert/strict";
import test from "node:test";
import {
  createPetStateMachine,
  initialPetMachineState,
  petMachineReducer,
  resolveWakeFollowUp,
  type PetBridge,
  type PetStateMachineHandlers,
} from "../src/renderer/src/desktop-pet/usePetStateMachine.js";

test("intro 优先于 task", () => {
  const state = petMachineReducer(initialPetMachineState, {
    type: "task-changed",
    runningCount: 1,
    completionToken: 0,
  });
  const next = petMachineReducer(state, { type: "intro-complete" });
  assert.equal(next.baseMode, "idle");
  assert.equal(next.taskPhase, "start");
});

test("任务结束先标记收尾请求，由循环计时补满后再进入 end", () => {
  let state = {
    ...initialPetMachineState,
    baseMode: "idle" as const,
    taskPhase: "loop" as const,
    taskRunningCount: 1,
  };
  state = petMachineReducer(state, { type: "task-changed", runningCount: 0, completionToken: 1 });
  assert.equal(state.taskPhase, "loop");
  assert.equal(state.taskEndRequested, true);
  assert.equal(state.celebratePending, true);
});

test("completionToken 增加才庆祝：error 与陈旧快照不庆祝", () => {
  const base = {
    ...initialPetMachineState,
    baseMode: "idle" as const,
    taskPhase: "idle" as const,
    taskRunningCount: 0,
    taskCompletionToken: 2,
  };

  // error 收尾不增加 token：即使运行计数从 1 变 0 也不庆祝。
  const errorEnded = petMachineReducer(
    { ...base, taskRunningCount: 1 },
    { type: "task-changed", runningCount: 0, completionToken: 2 },
  );
  assert.equal(errorEnded.celebratePending, false);

  // attention→completed：运行计数恒为 0，token 增加即庆祝。
  const attentionCompleted = petMachineReducer(base, {
    type: "task-changed",
    runningCount: 0,
    completionToken: 3,
  });
  assert.equal(attentionCompleted.celebratePending, true);
  assert.equal(attentionCompleted.taskCompletionToken, 3);

  // 陈旧/重复快照 token 不变：已消费的庆祝不会再次触发。
  const stale = petMachineReducer(
    { ...attentionCompleted, celebratePending: false },
    { type: "task-changed", runningCount: 0, completionToken: 3 },
  );
  assert.equal(stale.celebratePending, false);
});

test("并发任务：A 完成而 B 仍运行时挂起庆祝，B 收尾仍会播放礼花", () => {
  const base = {
    ...initialPetMachineState,
    baseMode: "idle" as const,
    taskPhase: "loop" as const,
    taskRunningCount: 2,
    taskCompletionToken: 0,
  };

  // A 完成（token+1），B 仍在 running：完成边沿不能丢。
  let state = petMachineReducer(base, {
    type: "task-changed",
    runningCount: 1,
    completionToken: 1,
  });
  assert.equal(state.taskRunningCount, 1);
  assert.equal(state.taskCompletionToken, 1);
  assert.equal(state.celebratePending, true);

  // B 之后 error 收尾：token 不变，但已挂起的庆祝仍保留，收尾时会播放。
  state = petMachineReducer(state, {
    type: "task-changed",
    runningCount: 0,
    completionToken: 1,
  });
  assert.equal(state.taskRunningCount, 0);
  assert.equal(state.taskEndRequested, true);
  assert.equal(state.celebratePending, true);
});

test("任务启动分支同样承接并发完成边沿", () => {
  // intro 期间 A 已完成、B 仍在运行：状态机尚未进入 task loop，启动时也必须记住庆祝。
  const state = petMachineReducer(
    { ...initialPetMachineState, taskPhase: "idle", taskRunningCount: 0, taskCompletionToken: 0 },
    { type: "task-changed", runningCount: 1, completionToken: 1 },
  );
  assert.equal(state.taskPhase, "start");
  assert.equal(state.celebratePending, true);
});

test("睡眠唤醒请求在 loop 中挂起", () => {
  let state = { ...initialPetMachineState, sleepPhase: "loop" as const };
  state = petMachineReducer(state, { type: "wake-requested" });
  assert.equal(state.wakePending, true);
  assert.equal(state.sleepPhase, "loop");
  state = petMachineReducer(state, { type: "loop-completed" });
  assert.equal(state.sleepPhase, "end");
});

test("reduced-motion 时 intro 立即完成", () => {
  let state = { ...initialPetMachineState, reducedMotion: true };
  state = petMachineReducer(state, { type: "boot" });
  assert.equal(state.baseMode, "idle");
});

interface MachineHarness {
  machine: ReturnType<typeof createPetStateMachine>;
  calls: {
    walkStarted: number;
    walkEnded: number;
    sleepPhases: Array<"start" | "loop" | "end">;
    sleepEnded: number;
    plays: string[];
    /** 引导完成上报次数：用来验证「整段播完才落盘」。 */
    introComplete: number;
  };
}

/**
 * 用注入的 mock bridge 构造状态机，避免依赖 window.desktopPet。
 * 默认跳过 intro；需要验证引导序列时显式传入 `introCompleted: false`。
 */
function createMachineHarness(
  options: { introCompleted: boolean; reducedMotion: boolean } = {
    introCompleted: true,
    reducedMotion: false,
  },
): MachineHarness {
  const calls: MachineHarness["calls"] = {
    walkStarted: 0,
    walkEnded: 0,
    sleepPhases: [],
    sleepEnded: 0,
    plays: [],
    introComplete: 0,
  };
  const bridge: PetBridge = {
    introStarted: () => {},
    completeIntro: () => {},
    walkStarted: () => {
      calls.walkStarted += 1;
    },
    walkEnded: () => {
      calls.walkEnded += 1;
    },
    sleepPhase: async (_generation, phase) => {
      calls.sleepPhases.push(phase);
      return true;
    },
    sleepEnded: async () => {
      calls.sleepEnded += 1;
      return true;
    },
  };
  const handlers: PetStateMachineHandlers = {
    onPlay: async (animation) => {
      calls.plays.push(animation);
    },
    onIntroComplete: () => {
      calls.introComplete += 1;
    },
    // 与 PetStage 的生产接线一致：睡眠上报经由 bridge。
    onSleepPhase: (generation, phase) => bridge.sleepPhase(generation, phase),
    onSleepEnded: (generation) => bridge.sleepEnded(generation),
  };
  const machine = createPetStateMachine(handlers, options, bridge);
  return { machine, calls };
}

/** 让已 resolve 的 Promise 链跑完；setImmediate 不在 mock 的 setTimeout 范围内。 */
function flushAsync(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/** 按顺序匹配子序列：允许目标键之间存在其它播放键（如循环重复）。 */
function assertSubsequence(actual: readonly string[], expected: readonly string[]): void {
  let cursor = 0;
  for (const value of actual) {
    if (value === expected[cursor]) cursor += 1;
    if (cursor === expected.length) return;
  }
  assert.fail(
    `期望按顺序包含 [${expected.join(", ")}]，实际播放序列为 [${actual.join(", ")}]`,
  );
}

test("interact 取消走动并上报 walkEnded", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestWalk("right");
  assert.equal(machine.getState().idlePhase, "walking");
  assert.equal(calls.walkStarted, 1);

  machine.interact();
  assert.equal(calls.walkEnded, 1);
  assert.equal(machine.getState().idlePhase, "standing");

  // 旧走动的 10s 计时已在 bump 时清除，推进时间不应再次上报 walkEnded。
  t.mock.timers.tick(10_000);
  await flushAsync();
  assert.equal(calls.walkEnded, 1);
  assert.equal(machine.getState().idlePhase, "standing");
  machine.dispose();
});

test("updateWalkDirection 只切换行走行，不重置走动时长", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestWalk("right");
  assert.equal(calls.plays.at(-1), "running-right");
  // 触边反向：主进程下发新方向后只换行，不上报 walkEnded。
  machine.updateWalkDirection("left");
  assert.equal(calls.plays.at(-1), "running-left");
  assert.equal(calls.walkEnded, 0);

  // 原 10s 计时不受影响：9s 时仍在走动，满 10s 才收尾。
  t.mock.timers.tick(9_000);
  await flushAsync();
  assert.equal(calls.walkEnded, 0);
  assert.equal(machine.getState().idlePhase, "walking");
  t.mock.timers.tick(1_000);
  await flushAsync();
  assert.equal(calls.walkEnded, 1);
  assert.equal(machine.getState().idlePhase, "standing");
  machine.dispose();
});

test("睡眠 loop 中唤醒在下一周期收尾", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestSleep();
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "start");

  // 播完 sleep-start（sleeping 行 2520ms = 7×300 + 420）进入 loop。
  t.mock.timers.tick(2_520);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "loop");
  assert.deepEqual(calls.sleepPhases, ["start", "loop"]);

  // loop 中交互只挂起唤醒，等当前 loop 周期走完再进入 end。
  machine.interact();
  assert.equal(machine.getState().wakePending, true);
  assert.equal(machine.getState().sleepPhase, "loop");

  t.mock.timers.tick(2_520);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "end");
  assert.equal(machine.getState().wakePending, false);

  // 醒来先播 waving 行（700ms = 3×140 + 280），再彻底结束睡眠回 idle。
  t.mock.timers.tick(700);
  await flushAsync();
  assert.equal(calls.sleepEnded, 1);
  assert.equal(machine.getState().sleepPhase, "awake");
  assert.deepEqual(calls.sleepPhases, ["start", "loop", "end"]);
  assert.equal(calls.plays.at(-1), "idle");
  // 唤醒顺序：waving 在 idle 之前。
  assertSubsequence(calls.plays, ["sleeping", "waving", "idle"]);
  machine.dispose();
});

test("引导序列依次播放 jumping → waving → idle，整段播完才上报完成", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness({
    introCompleted: false,
    reducedMotion: false,
  });
  machine.boot();
  await flushAsync();
  assert.equal(machine.getState().baseMode, "intro");
  assert.equal(calls.plays[0], "jumping");

  // jumping 行 840ms = 4×140 + 280；播完后只切到 waving，完成标记还不能落盘。
  t.mock.timers.tick(840);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "waving");
  assert.equal(calls.introComplete, 0);
  assert.equal(machine.getState().baseMode, "intro");
  assert.equal(machine.getState().introCompleted, false);

  // waving 行 700ms = 3×140 + 280；整段播完才标记完成并回到 idle。
  t.mock.timers.tick(700);
  await flushAsync();
  assert.equal(machine.getState().baseMode, "idle");
  assert.equal(machine.getState().introCompleted, true);
  assert.equal(calls.introComplete, 1);
  assert.deepEqual(calls.plays, ["jumping", "waving", "idle"]);
  assertSubsequence(calls.plays, ["jumping", "waving", "idle"]);
  machine.dispose();
});

test("引导期间到达的任务不打断整段播放，完成标记仍在 waving 之后", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness({
    introCompleted: false,
    reducedMotion: false,
  });
  machine.boot();
  await flushAsync();

  // jumping 播放中来了任务：只记录状态，不抢跑任务序列。
  machine.notifyTaskState(1, 0);
  assert.equal(calls.introComplete, 0);
  assert.equal(calls.plays.includes("review"), false);

  t.mock.timers.tick(840); // jumping 播完
  await flushAsync();
  assert.equal(calls.introComplete, 0);
  assert.equal(calls.plays.includes("review"), false);

  t.mock.timers.tick(700); // waving 播完
  await flushAsync();
  assert.equal(calls.introComplete, 1);
  // 引导完整播放后才让位给任务：紧接 waving 进入 review。
  assertSubsequence(calls.plays, ["jumping", "waving", "review"]);
  assert.equal(machine.getState().baseMode, "idle");
  machine.dispose();
});

test("唤醒接续目标按 waiting > failed > task > idle 排优先级", () => {
  const base = {
    attentionCount: 0,
    failedPending: false,
    taskRunningCount: 0,
    taskPhase: "idle" as const,
  };
  assert.equal(resolveWakeFollowUp(base), "idle");
  assert.equal(resolveWakeFollowUp({ ...base, taskRunningCount: 1 }), "task");
  assert.equal(
    resolveWakeFollowUp({ ...base, failedPending: true, taskRunningCount: 1 }),
    "failed",
  );
  assert.equal(
    resolveWakeFollowUp({
      ...base,
      attentionCount: 1,
      failedPending: true,
      taskRunningCount: 1,
    }),
    "waiting",
  );
  // 收尾阶段的任务不再重新拉起任务序列，直接回 idle。
  assert.equal(
    resolveWakeFollowUp({ ...base, taskRunningCount: 1, taskPhase: "loop" }),
    "idle",
  );
});

test("任务开始播放 review，随后进入 running 循环", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  machine.notifyTaskState(1, 0);
  await flushAsync();
  assert.deepEqual(calls.plays.slice(startIndex), ["review"]);

  // review 行 1030ms = 5×150 + 280。
  t.mock.timers.tick(1_030);
  await flushAsync();
  assert.deepEqual(calls.plays.slice(startIndex), ["review", "running"]);
  machine.dispose();
});

test("任务完成边沿播放庆祝 jumping", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.notifyTaskState(1, 0);
  await flushAsync();
  t.mock.timers.tick(1_030); // review 行播完
  await flushAsync();
  assert.ok(calls.plays.includes("running"));

  const completeIndex = calls.plays.length;
  machine.notifyTaskState(0, 1);
  await flushAsync();

  // 先走完当前 running 周期（820ms），再补满一个 loop 周期（820ms）。
  t.mock.timers.tick(820);
  await flushAsync();
  t.mock.timers.tick(820);
  await flushAsync();
  // task-end 的 review 行 1030ms。
  t.mock.timers.tick(1_030);
  await flushAsync();
  // 庆祝 jumping 行 840ms。
  t.mock.timers.tick(840);
  await flushAsync();

  assertSubsequence(calls.plays.slice(completeIndex), ["review", "jumping"]);
  assert.equal(machine.getState().taskPhase, "idle");
  machine.dispose();
});

test("走动按方向播放 running-left / running-right，结束回 idle", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  machine.requestWalk("left");
  assert.equal(calls.plays.at(-1), "running-left");
  assert.equal(machine.getState().idlePhase, "walking");
  // 走动总时长 10s，与图集行走行周期无关。
  t.mock.timers.tick(10_000);
  await flushAsync();
  assert.equal(machine.getState().idlePhase, "standing");
  assert.equal(calls.plays.at(-1), "idle");

  machine.requestWalk("right");
  assert.equal(calls.plays.at(-1), "running-right");
  t.mock.timers.tick(10_000);
  await flushAsync();
  assert.equal(machine.getState().idlePhase, "standing");
  assert.deepEqual(calls.plays.slice(startIndex), [
    "running-left",
    "idle",
    "running-right",
    "idle",
  ]);
  machine.dispose();
});

test("睡眠播放 sleeping，唤醒收尾后回到 idle", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  machine.requestSleep();
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "start");
  assert.ok(calls.plays.slice(startIndex).includes("sleeping"));

  machine.interact();
  assert.equal(machine.getState().wakePending, true);

  // 播完 sleep-start（sleeping 行 2520ms = 7×300 + 420）后在 end 收尾。
  t.mock.timers.tick(2_520);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "end");

  // sleep-end 的 waving 行（700ms）播完后彻底醒来。
  t.mock.timers.tick(700);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "awake");
  assert.equal(calls.plays.at(-1), "idle");
  assertSubsequence(calls.plays.slice(startIndex), ["sleeping", "waving", "idle"]);
  machine.dispose();
});

test("勿扰生效时不触发走动与睡眠，结束后恢复", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  // 与 PetStage 一致：勿扰状态随任务状态广播一起下发。
  machine.notifyTaskState(0, 0, true);
  machine.requestWalk("right");
  machine.requestSleep();
  assert.equal(machine.getState().idlePhase, "standing");
  assert.equal(machine.getState().sleepPhase, "awake");
  assert.equal(calls.walkStarted, 0);
  assert.deepEqual(calls.sleepPhases, []);

  // 结束勿扰后入口门控解除，走动恢复正常。
  machine.notifyTaskState(0, 0, false);
  machine.requestWalk("right");
  assert.equal(machine.getState().idlePhase, "walking");
  assert.equal(calls.walkStarted, 1);
  machine.dispose();
});

test("attention 进入 waiting，且优先于 running", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  // 同时存在运行中任务与 attention：只播 waiting，不播任务序列。
  machine.notifyTaskState(1, 0, false, 1, 0);
  await flushAsync();
  assert.equal(machine.getState().attentionCount, 1);
  assert.deepEqual(calls.plays.slice(startIndex), ["waiting"]);

  // waiting 行 1010ms 一轮；任务继续跑但 attention 未清零时仍保持 waiting。
  t.mock.timers.tick(1_010);
  await flushAsync();
  machine.notifyTaskState(1, 0, false, 1, 0);
  await flushAsync();
  assert.equal(calls.plays.includes("review"), false);
  assert.equal(calls.plays.includes("running"), false);
  machine.dispose();
});

test("attention 清零后回到 running，无任务时回到 idle", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  machine.notifyTaskState(0, 0, false, 1, 0);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "waiting");

  // 清零但仍有任务在跑：等当前 waiting 周期结束，进入 review → running。
  machine.notifyTaskState(1, 0, false, 0, 0);
  t.mock.timers.tick(1_010);
  await flushAsync();
  assertSubsequence(calls.plays.slice(startIndex), ["waiting", "review"]);
  t.mock.timers.tick(1_030);
  await flushAsync();
  assert.ok(calls.plays.includes("running"));
  machine.dispose();
});

test("attention 清零且无任务时回到 idle", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.notifyTaskState(0, 0, false, 1, 0);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "waiting");

  t.mock.timers.tick(1_010);
  await flushAsync();
  machine.notifyTaskState(0, 0, false, 0, 0);
  await flushAsync();
  t.mock.timers.tick(1_010);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "idle");
  machine.dispose();
});

test("错误边沿播放一次 failed 后回 idle，同一 token 不重播", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.notifyTaskState(0, 0, false, 0, 1);
  await flushAsync();
  assert.equal(calls.plays.filter((key) => key === "failed").length, 1);

  // failed 行 1220ms = 7×140 + 240，播完回 idle。
  t.mock.timers.tick(1_220);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "idle");

  // 陈旧 token 重复广播：不再重播 failed。
  machine.notifyTaskState(0, 0, false, 0, 1);
  await flushAsync();
  assert.equal(calls.plays.filter((key) => key === "failed").length, 1);
  machine.dispose();
});

test("错误边沿后若仍有任务在跑，播完 failed 回到 running", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  machine.notifyTaskState(1, 0, false, 0, 1);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "failed");

  t.mock.timers.tick(1_220);
  await flushAsync();
  assertSubsequence(calls.plays.slice(startIndex), ["failed", "review"]);
  t.mock.timers.tick(1_030);
  await flushAsync();
  assert.ok(calls.plays.includes("running"));
  machine.dispose();
});

test("waiting 优先于 failed；attention 清零后再补播失败", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  // 同一帧出现 attention 与错误边沿：先 waiting，失败边沿保留。
  machine.notifyTaskState(0, 0, false, 1, 1);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "waiting");
  assert.equal(calls.plays.includes("failed"), false);
  assert.equal(machine.getState().failedPending, true);

  t.mock.timers.tick(1_010);
  await flushAsync();
  machine.notifyTaskState(0, 0, false, 0, 1);
  await flushAsync();
  t.mock.timers.tick(1_010);
  await flushAsync();
  assertSubsequence(calls.plays.slice(startIndex), ["waiting", "failed"]);
  machine.dispose();
});

test("完成边沿与错误边沿同时变化时互不吞掉", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();
  const startIndex = calls.plays.length;

  // completionToken 与 errorToken 同一帧各 +1：先播 failed，再补庆祝 jumping。
  machine.notifyTaskState(0, 1, false, 0, 1);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "failed");

  t.mock.timers.tick(1_220);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "jumping");

  t.mock.timers.tick(840);
  await flushAsync();
  assert.equal(calls.plays.at(-1), "idle");
  assert.equal(calls.plays.filter((key) => key === "failed").length, 1);
  assert.equal(calls.plays.filter((key) => key === "jumping").length, 1);
  assertSubsequence(calls.plays.slice(startIndex), ["failed", "jumping"]);
  machine.dispose();
});

test("睡眠中收到 attention 会唤醒并切换到 waiting", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestSleep();
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "start");

  // 播完 sleep-start 进入 loop。
  t.mock.timers.tick(2_520);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "loop");

  machine.notifyTaskState(0, 0, false, 1, 0);
  assert.equal(machine.getState().wakePending, true);

  // 当前 sleeping 循环结束后进入 end，先播 waving 再切换到 waiting。
  t.mock.timers.tick(2_520);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "end");
  t.mock.timers.tick(700);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "awake");
  assert.equal(calls.plays.at(-1), "waiting");
  assertSubsequence(calls.plays, ["sleeping", "waving", "waiting"]);
  machine.dispose();
});

test("走动被主进程拒绝时立即回到站立 idle，且不再上报 walkEnded", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestWalk("right");
  assert.equal(machine.getState().idlePhase, "walking");
  assert.equal(calls.walkStarted, 1);

  // 设置关闭走动：主进程拒绝平移并发回 WalkRejected，渲染层回到站立。
  machine.rejectWalk();
  assert.equal(machine.getState().idlePhase, "standing");
  assert.equal(calls.plays.at(-1), "idle");

  // 原 10s 走动计时已被取消：推进时间不会迟到地上报 walkEnded。
  t.mock.timers.tick(10_000);
  await flushAsync();
  assert.equal(calls.walkEnded, 0);
  assert.equal(machine.getState().idlePhase, "standing");
  machine.dispose();
});

test("重新允许走动后仍可再次请求走动", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestWalk("left");
  machine.rejectWalk();
  assert.equal(machine.getState().idlePhase, "standing");
  assert.equal(calls.walkStarted, 1);

  // 再次开启后空闲计时器重新触发，走动请求照常生效。
  machine.requestWalk("left");
  assert.equal(machine.getState().idlePhase, "walking");
  assert.equal(calls.walkStarted, 2);
  assert.equal(calls.plays.at(-1), "running-left");
  machine.dispose();
});
