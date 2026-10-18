/* oxlint-disable max-lines -- intro/task/walk/sleep 序列共享 state/generation/abort 与计时器，集中维护互斥逻辑更安全。 */
import { PET_ANIMATIONS, type PetAnimationKey } from "./petAnimations.js";

export type BaseMode = "loading" | "intro" | "idle";
export type IdlePhase = "standing" | "loading-walk" | "walking" | "transition" | "paused";
export type TaskPhase = "idle" | "start" | "loop" | "end";
export type SleepPhase = "awake" | "start" | "loop" | "end";

export interface PetMachineState {
  baseMode: BaseMode;
  idlePhase: IdlePhase;
  taskPhase: TaskPhase;
  sleepPhase: SleepPhase;
  taskRunningCount: number;
  taskCompletionToken: number;
  loopCompleted: boolean;
  wakePending: boolean;
  taskEndRequested: boolean;
  celebratePending: boolean;
  reducedMotion: boolean;
  introCompleted: boolean;
}

export const initialPetMachineState: PetMachineState = {
  baseMode: "loading",
  idlePhase: "standing",
  taskPhase: "idle",
  sleepPhase: "awake",
  taskRunningCount: 0,
  taskCompletionToken: 0,
  loopCompleted: false,
  wakePending: false,
  taskEndRequested: false,
  celebratePending: false,
  reducedMotion: false,
  introCompleted: false,
};

export type PetMachineEvent =
  | { type: "boot" }
  | { type: "intro-complete" }
  | { type: "task-changed"; runningCount: number; completionToken: number }
  | { type: "task-start-done" }
  | { type: "loop-completed" }
  | { type: "task-end-done" }
  | { type: "walk-started" }
  | { type: "walk-ended" }
  | { type: "sleep-requested" }
  | { type: "wake-requested" }
  | { type: "sleep-start-done" }
  | { type: "sleep-end-done" }
  | { type: "reduced-motion"; value: boolean };

/**
 * 纯 reducer：只描述状态迁移，不触碰计时器、IPC 与 DOM，便于在 Node 中直接测试。
 * 优先级约定：intro > task > idle（walk/sleep 仅在 idle 且无任务时启动）。
 */
export function petMachineReducer(
  state: PetMachineState,
  event: PetMachineEvent,
): PetMachineState {
  switch (event.type) {
    case "boot":
      if (state.introCompleted || state.reducedMotion) {
        return { ...state, baseMode: "idle" };
      }
      return { ...state, baseMode: "intro" };
    case "intro-complete":
      return { ...state, introCompleted: true, baseMode: "idle" };
    case "task-changed": {
      // 完成庆祝只由主进程的完成边沿 token 驱动：error 切换不增加 token；
      // attention→completed 会递增；重复/陈旧快照 token 不变，不会重复庆祝。
      const justCompleted = event.completionToken > state.taskCompletionToken;
      if (event.runningCount > 0) {
        // 并发任务：A 已完成但 B 仍在运行时，完成边沿必须挂起，
        // 否则 B 收尾时 token 不再增加，礼花会被吞掉。
        const celebratePending = state.celebratePending || justCompleted;
        if (state.taskPhase === "idle" || state.taskPhase === "end") {
          return {
            ...state,
            taskRunningCount: event.runningCount,
            taskCompletionToken: event.completionToken,
            taskPhase: "start",
            loopCompleted: false,
            celebratePending,
          };
        }
        return {
          ...state,
          taskRunningCount: event.runningCount,
          taskCompletionToken: event.completionToken,
          celebratePending,
        };
      }
      if (state.taskPhase === "loop") {
        return {
          ...state,
          taskRunningCount: 0,
          taskCompletionToken: event.completionToken,
          taskEndRequested: true,
          celebratePending: state.celebratePending || justCompleted,
        };
      }
      return {
        ...state,
        taskRunningCount: 0,
        taskCompletionToken: event.completionToken,
        celebratePending: state.celebratePending || justCompleted,
      };
    }
    case "task-start-done":
      return { ...state, taskPhase: "loop", loopCompleted: false };
    case "loop-completed":
      if (state.sleepPhase === "loop" && state.wakePending) {
        return { ...state, sleepPhase: "end", wakePending: false };
      }
      return state;
    case "task-end-done":
      return { ...state, taskPhase: state.taskRunningCount > 0 ? "start" : "idle" };
    case "walk-started":
      return state.baseMode === "idle" && state.taskPhase === "idle" && state.sleepPhase === "awake"
        ? { ...state, idlePhase: "walking" }
        : state;
    case "walk-ended":
      return { ...state, idlePhase: "standing" };
    case "sleep-requested":
      return state.taskPhase === "idle" && state.idlePhase !== "walking"
        ? { ...state, sleepPhase: "start" }
        : state;
    case "wake-requested":
      // start 阶段也要保持挂起：由睡眠序列在 sleep-start 播完后统一转入 end。
      if (state.sleepPhase === "loop" || state.sleepPhase === "start") {
        return { ...state, wakePending: true };
      }
      return state;
    case "sleep-start-done":
      return state.wakePending
        ? { ...state, sleepPhase: "end" }
        : { ...state, sleepPhase: "loop" };
    case "sleep-end-done":
      return { ...state, sleepPhase: "awake", wakePending: false, idlePhase: "standing" };
    case "reduced-motion":
      return { ...state, reducedMotion: event.value };
    default:
      return state;
  }
}

export interface PetStateMachineHandlers {
  /** 切换到指定动画；Promise 在素材就绪后 resolve。 */
  onPlay: (animation: PetAnimationKey) => Promise<void>;
  /** 引导结束（skipped 表示因 reduced-motion 跳过）。 */
  onIntroComplete: (generation: number, skipped: boolean) => void;
  /** 睡眠阶段上报；返回 false 表示本次 generation 已过期。 */
  onSleepPhase: (generation: number, phase: "start" | "loop" | "end") => Promise<boolean>;
  /** 睡眠彻底结束上报。 */
  onSleepEnded: (generation: number) => Promise<boolean>;
}

/** 状态机直接调用的主进程通道；测试可注入 mock，避免依赖 window。 */
export interface PetBridge {
  introStarted(generation: number): void;
  completeIntro(generation: number, skipped: boolean): void;
  walkStarted(generation: number): void;
  walkEnded(generation: number): void;
  sleepPhase(generation: number, phase: "start" | "loop" | "end"): Promise<boolean>;
  sleepEnded(generation: number): Promise<boolean>;
}

export interface PetStateMachine {
  getState(): PetMachineState;
  subscribe(listener: () => void): () => void;
  /** 启动渲染状态机（简报中 plan 里也称作 start）。 */
  boot(): void;
  start(): void;
  setReducedMotion(value: boolean): void;
  notifyTaskState(runningCount: number, completionToken: number): void;
  requestWalk(): void;
  requestSleep(): void;
  interact(): void;
  dispose(): void;
}

/** 走动总时长（与 idle-walking 的循环周期无关）。 */
const WALK_DURATION_MS = 10_000;

/**
 * 渲染层状态机：负责 intro / 任务 / 走动 / 睡眠的顺序与 generation 互斥。
 * 所有动画时长均取自 PET_ANIMATIONS，避免手写毫秒与素材不同步。
 */
export function createPetStateMachine(
  handlers: PetStateMachineHandlers,
  options: { introCompleted: boolean; reducedMotion: boolean },
  bridge: PetBridge = window.desktopPet,
): PetStateMachine {
  let state: PetMachineState = {
    ...initialPetMachineState,
    introCompleted: options.introCompleted,
    reducedMotion: options.reducedMotion,
  };
  let generation = 0;
  let taskFlowActive = false;
  let booted = false;
  let disposed = false;
  let abortController = new AbortController();
  const listeners = new Set<() => void>();
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const emit = () => {
    for (const listener of listeners) listener();
  };
  const clearTimers = () => {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  };
  const setState = (next: PetMachineState) => {
    if (disposed) return;
    state = next;
    emit();
  };
  /** 递增 generation 并取消所有在途等待，保证旧序列无法再写状态。 */
  const bump = () => {
    generation += 1;
    abortController.abort();
    abortController = new AbortController();
    clearTimers();
    return generation;
  };
  const wait = (ms: number, gen: number): Promise<boolean> =>
    new Promise((resolve) => {
      if (generation !== gen || disposed) {
        resolve(false);
        return;
      }
      const signal = abortController.signal;
      // 具名回调才能在正常到期时移除：否则同一 signal 上会累积每次等待的 abort 监听器。
      const onAbort = () => {
        clearTimeout(timer);
        timers.delete(timer);
        resolve(false);
      };
      const timer = setTimeout(() => {
        timers.delete(timer);
        signal.removeEventListener("abort", onAbort);
        resolve(generation === gen && !disposed);
      }, ms);
      timers.add(timer);
      signal.addEventListener("abort", onAbort, { once: true });
    });
  const playAndWait = async (key: PetAnimationKey, gen: number): Promise<boolean> => {
    if (generation !== gen) return false;
    await handlers.onPlay(key);
    if (generation !== gen) return false;
    return wait(PET_ANIMATIONS[key].durationMs, gen);
  };
  /** 不需要等待结果的播放调用：吞掉异常，避免渲染层未捕获拒绝。 */
  const firePlay = (key: PetAnimationKey) => {
    void handlers.onPlay(key).catch(() => undefined);
  };

  // 先声明，供多个序列互相引用（函数声明会被提升）。
  let startTaskFlow: () => void;

  const runIntro = async () => {
    const gen = bump();
    bridge.introStarted(gen);
    // gift-intro 体积较大，先等素材解码并真正开始播放，再计最短播放时长；
    // 否则解码耗时会把 10.875s 的播放窗口截短。素材失败由渲染层上报 assetError，
    // 这里只停止引导推进，避免在素材缺失时继续跑完引导。
    try {
      await handlers.onPlay("gift-intro");
    } catch {
      return;
    }
    if (generation !== gen || disposed) return;
    if (!(await wait(PET_ANIMATIONS["gift-intro"].durationMs, gen))) return;
    setState(petMachineReducer(state, { type: "intro-complete" }));
    handlers.onIntroComplete(gen, false);
    if (!(await playAndWait("idle-intro", gen))) return;
    // intro 全部播完后才让位给已排队的任务。
    if (state.taskRunningCount > 0) {
      startTaskFlow();
      return;
    }
    await handlers.onPlay("idle-standing");
  };

  const runTaskSequence = async (): Promise<void> => {
    while (!disposed) {
      const gen = bump();
      // 任务优先级高于走动：打断走动并上报收口，避免 idlePhase 永久停在 walking。
      if (state.idlePhase === "walking") {
        setState({ ...state, idlePhase: "standing" });
        bridge.walkEnded(gen);
      }
      setState({ ...state, taskPhase: "start", taskEndRequested: false });
      if (!(await playAndWait("task-start", gen))) return;
      setState({ ...state, taskPhase: "loop", loopCompleted: false });
      await handlers.onPlay("task-loop");
      if (generation !== gen || disposed) return;
      while (generation === gen && state.taskRunningCount > 0) {
        if (!(await wait(PET_ANIMATIONS["task-loop"].durationMs, gen))) return;
      }
      if (generation !== gen || disposed) return;
      // 任务已结束：再等满一个 loop 周期，保证不会在循环中途切走。
      if (!(await wait(PET_ANIMATIONS["task-loop"].durationMs, gen))) return;
      setState({ ...state, taskPhase: "end", taskEndRequested: false });
      if (!(await playAndWait("task-end", gen))) return;
      if (state.taskRunningCount > 0) continue;
      if (state.celebratePending) {
        setState({ ...state, celebratePending: false });
        if (!(await playAndWait("celebrate", gen))) return;
      }
      setState({ ...state, taskPhase: "idle" });
      await handlers.onPlay("idle-standing");
      return;
    }
  };

  startTaskFlow = () => {
    if (disposed || taskFlowActive) return;
    // 引导与睡眠期间只记录任务状态，等它们收尾后再补播任务动画。
    if (state.baseMode !== "idle" || state.sleepPhase !== "awake") return;
    if (state.taskRunningCount <= 0) return;
    taskFlowActive = true;
    void runTaskSequence().finally(() => {
      taskFlowActive = false;
      // 序列收尾瞬间若又有新任务，继续接续，避免停在 idle-standing。
      if (!disposed && state.taskRunningCount > 0) startTaskFlow();
    });
  };

  /**
   * 睡眠收尾的统一出口（正常结束、唤醒或通道异常）：解除睡眠态、清掉挂起唤醒，
   * 再按待播任务状态决定接续任务还是回到站立。
   */
  const settleAfterSleep = () => {
    setState({ ...state, sleepPhase: "awake", wakePending: false });
    if (state.taskRunningCount > 0 && (state.taskPhase === "idle" || state.taskPhase === "start")) {
      void startTaskFlow();
      return;
    }
    if (state.taskRunningCount === 0 && state.taskPhase !== "idle") {
      // 任务在睡眠期间开始并已结束：丢弃迟到的收尾状态，避免永久阻塞 walk/sleep。
      setState({ ...state, taskPhase: "idle", celebratePending: false, wakePending: false });
    }
    firePlay("idle-standing");
  };

  /**
   * 睡眠通道异常（窗口销毁、IPC 重启等）时静默恢复。这类异常属于生命周期噪声，
   * 不走 assetError 上报；睡眠态清理、任务接续与站立动画统一交给 settleAfterSleep。
   */
  const recoverSleep = () => {
    settleAfterSleep();
  };

  /** 上报睡眠阶段；异常返回 null，与 generation 过期的 false 区分。 */
  const reportSleepPhase = async (
    gen: number,
    phase: "start" | "loop" | "end",
  ): Promise<boolean | null> => {
    try {
      return await handlers.onSleepPhase(gen, phase);
    } catch {
      return null;
    }
  };

  const runSleepSequence = async () => {
    const gen = bump();
    setState({ ...state, sleepPhase: "start" });
    const startReported = await reportSleepPhase(gen, "start");
    if (startReported === null) {
      recoverSleep();
      return;
    }
    if (!startReported) return;
    if (!(await playAndWait("sleep-start", gen))) return;
    if (state.wakePending) {
      setState({ ...state, sleepPhase: "end" });
    } else {
      setState({ ...state, sleepPhase: "loop" });
      const loopReported = await reportSleepPhase(gen, "loop");
      if (loopReported === null) {
        recoverSleep();
        return;
      }
      if (!loopReported) return;
      await handlers.onPlay("sleep-loop");
      if (generation !== gen || disposed) return;
      while (generation === gen && !state.wakePending) {
        if (!(await wait(PET_ANIMATIONS["sleep-loop"].durationMs, gen))) return;
      }
      if (generation !== gen || disposed) return;
      setState({ ...state, sleepPhase: "end", wakePending: false });
    }
    const endReported = await reportSleepPhase(gen, "end");
    if (endReported === null) {
      recoverSleep();
      return;
    }
    if (!endReported) return;
    if (!(await playAndWait("sleep-end", gen))) return;
    try {
      await handlers.onSleepEnded(gen);
    } catch {
      recoverSleep();
      return;
    }
    if (generation !== gen || disposed) return;
    // 正常收尾与异常恢复走同一出口：接续待播任务或回到站立。
    settleAfterSleep();
  };

  const boot = () => {
    if (disposed || booted) return;
    booted = true;
    setState(petMachineReducer(state, { type: "boot" }));
    if (state.baseMode === "intro") {
      void runIntro();
      return;
    }
    // reduced-motion 跳过引导时也标记完成，避免以后关闭该偏好后重复播放。
    if (!state.introCompleted) {
      setState(petMachineReducer(state, { type: "intro-complete" }));
      handlers.onIntroComplete(generation, true);
    }
    firePlay("idle-standing");
    startTaskFlow();
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    boot,
    start: boot,
    setReducedMotion(value) {
      if (disposed) return;
      setState(petMachineReducer(state, { type: "reduced-motion", value }));
      if (!value || state.baseMode !== "intro") return;
      // 取消在途的 intro 计时，并立即以 skipped 结束引导。
      const gen = bump();
      setState(petMachineReducer(state, { type: "intro-complete" }));
      handlers.onIntroComplete(gen, true);
      firePlay("idle-standing");
      startTaskFlow();
    },
    notifyTaskState(runningCount, completionToken) {
      if (disposed) return;
      setState(
        petMachineReducer(state, { type: "task-changed", runningCount, completionToken }),
      );
      // 睡眠中来了新任务：先挂起唤醒，等睡眠收尾后再播任务。
      if (
        state.taskRunningCount > 0 &&
        (state.sleepPhase === "start" || state.sleepPhase === "loop")
      ) {
        setState({ ...state, wakePending: true });
      }
      startTaskFlow();
    },
    requestWalk() {
      if (disposed) return;
      if (state.baseMode !== "idle" || state.taskPhase !== "idle" || state.sleepPhase !== "awake") {
        return;
      }
      if (state.idlePhase === "walking") return;
      const gen = bump();
      setState({ ...state, idlePhase: "walking" });
      bridge.walkStarted(gen);
      firePlay("idle-walking");
      void wait(WALK_DURATION_MS, gen).then((ok) => {
        if (!ok || disposed) return;
        setState({ ...state, idlePhase: "standing" });
        bridge.walkEnded(gen);
        firePlay("idle-standing");
      });
    },
    requestSleep() {
      if (disposed) return;
      if (state.baseMode !== "idle" || state.taskPhase !== "idle" || state.sleepPhase !== "awake") {
        return;
      }
      if (state.idlePhase === "walking") return;
      // 睡眠序列自身的通道异常已在内部恢复；这里是最后兜底，防止任何漏网异常
      // 让状态机永久停在 sleepPhase，静默回到站立即可。
      void runSleepSequence().catch(() => {
        settleAfterSleep();
      });
    },
    interact() {
      if (disposed) return;
      if (state.sleepPhase === "start" || state.sleepPhase === "loop") {
        setState({ ...state, wakePending: true });
        return;
      }
      if (state.idlePhase === "walking") {
        const gen = bump();
        setState({ ...state, idlePhase: "standing" });
        bridge.walkEnded(gen);
        firePlay("idle-standing");
      }
    },
    dispose() {
      disposed = true;
      generation += 1;
      abortController.abort();
      clearTimers();
      listeners.clear();
    },
  };
}
