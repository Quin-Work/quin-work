import assert from "node:assert/strict";
import test from "node:test";
import {
  createPetStateMachine,
  initialPetMachineState,
  petMachineReducer,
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
  };
}

/** 用注入的 mock bridge 构造已跳过 intro 的状态机，避免依赖 window.desktopPet。 */
function createMachineHarness(): MachineHarness {
  const calls: MachineHarness["calls"] = {
    walkStarted: 0,
    walkEnded: 0,
    sleepPhases: [],
    sleepEnded: 0,
    plays: [],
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
    onIntroComplete: () => {},
    // 与 PetStage 的生产接线一致：睡眠上报经由 bridge。
    onSleepPhase: (generation, phase) => bridge.sleepPhase(generation, phase),
    onSleepEnded: (generation) => bridge.sleepEnded(generation),
  };
  const machine = createPetStateMachine(
    handlers,
    { introCompleted: true, reducedMotion: false },
    bridge,
  );
  return { machine, calls };
}

/** 让已 resolve 的 Promise 链跑完；setImmediate 不在 mock 的 setTimeout 范围内。 */
function flushAsync(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

test("interact 取消走动并上报 walkEnded", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestWalk();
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

test("睡眠 loop 中唤醒在下一周期收尾", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { machine, calls } = createMachineHarness();
  machine.boot();
  await flushAsync();

  machine.requestSleep();
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "start");

  // 播完 sleep-start（5750ms）进入 loop。
  t.mock.timers.tick(5_750);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "loop");
  assert.deepEqual(calls.sleepPhases, ["start", "loop"]);

  // loop 中交互只挂起唤醒，等当前 loop 周期走完再进入 end。
  machine.interact();
  assert.equal(machine.getState().wakePending, true);
  assert.equal(machine.getState().sleepPhase, "loop");

  t.mock.timers.tick(1_667);
  await flushAsync();
  assert.equal(machine.getState().sleepPhase, "end");
  assert.equal(machine.getState().wakePending, false);

  // 播完 sleep-end（3583ms）后彻底醒来。
  t.mock.timers.tick(3_583);
  await flushAsync();
  assert.equal(calls.sleepEnded, 1);
  assert.equal(machine.getState().sleepPhase, "awake");
  assert.deepEqual(calls.sleepPhases, ["start", "loop", "end"]);
  machine.dispose();
});
