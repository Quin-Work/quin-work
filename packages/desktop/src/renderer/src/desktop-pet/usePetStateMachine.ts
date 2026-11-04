/* oxlint-disable max-lines -- intro/task/walk/sleep 序列共享 state/generation/abort 与计时器，集中维护互斥逻辑更安全。 */
import { atlasRowForKey, type PetAtlasRowKey } from "@quin/shared";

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
  /** 需要用户处理的会话数（权限/提问）：大于 0 时循环 waiting，优先级最高。 */
  attentionCount: number;
  /** 错误边沿 token：递增表示又出现一批错误任务，播放一次 failed。 */
  taskErrorToken: number;
  /** 已收到但尚未播放的失败边沿（等待更高优先级的 waiting/intro/睡眠收尾）。 */
  failedPending: boolean;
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
  attentionCount: 0,
  taskErrorToken: 0,
  failedPending: false,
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
  | {
      type: "task-changed";
      runningCount: number;
      completionToken: number;
      /** 兼容旧调用：缺省时沿用当前 attention 计数。 */
      attentionCount?: number;
      /** 兼容旧调用：缺省时沿用当前错误 token。 */
      errorToken?: number;
    }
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
      // 错误边沿同理：只有 token 递增才需要播放失败动画。
      const attentionCountNext = event.attentionCount ?? state.attentionCount;
      const errorTokenNext = event.errorToken ?? state.taskErrorToken;
      const justFailed = errorTokenNext > state.taskErrorToken;
      // 两个边沿各自记账：同一帧内同时完成与失败时不能互相吞掉。
      const counters = {
        taskRunningCount: event.runningCount,
        taskCompletionToken: event.completionToken,
        attentionCount: attentionCountNext,
        taskErrorToken: errorTokenNext,
        failedPending: state.failedPending || justFailed,
        celebratePending: state.celebratePending || justCompleted,
      };
      if (event.runningCount > 0) {
        // 并发任务：A 已完成但 B 仍在运行时，完成边沿必须挂起，
        // 否则 B 收尾时 token 不再增加，礼花会被吞掉。
        if (state.taskPhase === "idle" || state.taskPhase === "end") {
          return {
            ...state,
            ...counters,
            taskPhase: "start",
            loopCompleted: false,
          };
        }
        return { ...state, ...counters };
      }
      if (state.taskPhase === "loop") {
        return {
          ...state,
          ...counters,
          taskEndRequested: true,
        };
      }
      return { ...state, ...counters };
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
  /** 切换到指定图集行；Promise 在素材就绪后 resolve。 */
  onPlay: (row: PetAtlasRowKey) => Promise<void>;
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
  /** 上报走动开始；direction 供主进程平移窗口使用。 */
  walkStarted(generation: number, direction: "left" | "right"): void;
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
  /** 上报任务状态；attention/errorToken 可选以兼容旧调用（缺省视为无等待/无错误边沿）。 */
  notifyTaskState(
    runningCount: number,
    completionToken: number,
    dndActive?: boolean,
    attentionCount?: number,
    errorToken?: number,
  ): void;
  requestWalk(direction: "left" | "right"): void;
  /** 主进程平移触边反向：只切换行走行，不重置走动时长。 */
  updateWalkDirection(direction: "left" | "right"): void;
  /**
   * 主进程拒绝/终止本次走动（设置关闭）：取消在途走动计时并回到站立 idle。
   * 平移定时器已由主进程停止，这里不再回发 walkEnded。
   */
  rejectWalk(): void;
  requestSleep(): void;
  interact(): void;
  dispose(): void;
}

/** 走动总时长（与图集行走行的循环周期无关）。 */
const WALK_DURATION_MS = 10_000;

/** 行的完整播放时长（毫秒）；循环行即一轮周期。 */
const rowDurationMs = (key: PetAtlasRowKey): number =>
  atlasRowForKey(key).durationsMs.reduce((sum, value) => sum + value, 0);

/** 唤醒收尾后的接续目标；waving 一轮播完后按此继续。 */
export type WakeFollowUp = "waiting" | "failed" | "task" | "idle";

/**
 * 唤醒收尾后的接续目标（纯函数，便于单测）：
 * waiting > failed > task > idle，与任务序列的优先级一致。
 */
export function resolveWakeFollowUp(
  state: Pick<
    PetMachineState,
    "attentionCount" | "failedPending" | "taskRunningCount" | "taskPhase"
  >,
): WakeFollowUp {
  if (state.attentionCount > 0) return "waiting";
  if (state.failedPending) return "failed";
  if (
    state.taskRunningCount > 0 &&
    (state.taskPhase === "idle" || state.taskPhase === "start")
  ) {
    return "task";
  }
  return "idle";
}

/**
 * 渲染层状态机：负责 intro / 任务 / 走动 / 睡眠的顺序与 generation 互斥。
 * 所有动画时长均取自图集行节奏，避免手写毫秒与素材不同步。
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
  let waitingFlowActive = false;
  let failedFlowActive = false;
  let booted = false;
  let disposed = false;
  // 勿扰状态：与任务状态同一条 State 广播下发，仅在入口处门控走动/睡眠。
  let dndActive = false;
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
  const playAndWait = async (key: PetAtlasRowKey, gen: number): Promise<boolean> => {
    if (generation !== gen) return false;
    await handlers.onPlay(key);
    if (generation !== gen) return false;
    return wait(rowDurationMs(key), gen);
  };
  /** 不需要等待结果的播放调用：吞掉异常，避免渲染层未捕获拒绝。 */
  const firePlay = (key: PetAtlasRowKey) => {
    void handlers.onPlay(key).catch(() => undefined);
  };

  // 先声明，供多个序列互相引用（函数声明会被提升）。
  let startTaskFlow: () => void;
  let startWaitingFlow: () => void;
  let startFailedFlow: () => void;

  const runIntro = async () => {
    const gen = bump();
    bridge.introStarted(gen);
    // 引导首帧体积较大，先等素材解码并真正开始播放，再计最短播放时长；
    // 否则解码耗时会把播放窗口截短。素材失败由渲染层上报 assetError，
    // 这里只停止引导推进，避免在素材缺失时继续跑完引导。
    try {
      await handlers.onPlay("jumping");
    } catch {
      return;
    }
    if (generation !== gen || disposed) return;
    if (!(await wait(rowDurationMs("jumping"), gen))) return;
    // 整段引导（jumping → waving）播完才落盘完成标记：
    // 中途退出（关窗/崩溃/reduced-motion 切换）时下次启动仍会完整重播。
    if (!(await playAndWait("waving", gen))) return;
    if (generation !== gen || disposed) return;
    setState(petMachineReducer(state, { type: "intro-complete" }));
    handlers.onIntroComplete(gen, false);
    // intro 全部播完后才让位给已排队的 waiting / 失败 / 任务。
    if (state.attentionCount > 0) {
      startWaitingFlow();
      return;
    }
    if (state.failedPending) {
      startFailedFlow();
      return;
    }
    if (state.taskRunningCount > 0) {
      startTaskFlow();
      return;
    }
    await handlers.onPlay("idle");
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
      if (!(await playAndWait("review", gen))) return;
      setState({ ...state, taskPhase: "loop", loopCompleted: false });
      await handlers.onPlay("running");
      if (generation !== gen || disposed) return;
      while (generation === gen && state.taskRunningCount > 0) {
        if (!(await wait(rowDurationMs("running"), gen))) return;
      }
      if (generation !== gen || disposed) return;
      // 任务已结束：再等满一个 loop 周期，保证不会在循环中途切走。
      if (!(await wait(rowDurationMs("running"), gen))) return;
      setState({ ...state, taskPhase: "end", taskEndRequested: false });
      if (!(await playAndWait("review", gen))) return;
      if (state.taskRunningCount > 0) continue;
      if (state.celebratePending) {
        setState({ ...state, celebratePending: false });
        if (!(await playAndWait("jumping", gen))) return;
      }
      setState({ ...state, taskPhase: "idle" });
      await handlers.onPlay("idle");
      return;
    }
  };

  startTaskFlow = () => {
    if (disposed || taskFlowActive) return;
    // 引导与睡眠期间只记录任务状态，等它们收尾后再补播任务动画。
    if (state.baseMode !== "idle" || state.sleepPhase !== "awake") return;
    // 优先级：waiting > failed > running。等待审批或失败动画未播完时不抢跑任务序列。
    if (state.attentionCount > 0 || state.failedPending) return;
    if (state.taskRunningCount <= 0) return;
    taskFlowActive = true;
    void runTaskSequence().finally(() => {
      taskFlowActive = false;
      // 序列收尾瞬间若又有新任务，继续接续，避免停在 idle。
      if (
        !disposed &&
        state.taskRunningCount > 0 &&
        state.attentionCount === 0 &&
        !state.failedPending
      ) {
        startTaskFlow();
      }
    });
  };

  /**
   * waiting 循环：attention 大于 0 时持续播放图集 waiting 行。
   * 进入时打断走动与任务序列，但保留任务计数；attention 清零后按优先级恢复。
   */
  const runWaitingSequence = async (): Promise<void> => {
    const gen = bump();
    // 打断走动并上报收口，避免 idlePhase 永久停在 walking。
    if (state.idlePhase === "walking") {
      setState({ ...state, idlePhase: "standing" });
      bridge.walkEnded(gen);
    }
    // 任务序列已被打断；把 taskPhase 归位，避免 waiting 结束后阻塞 walk/sleep。
    setState({ ...state, taskPhase: "idle", taskEndRequested: false });
    try {
      await handlers.onPlay("waiting");
    } catch {
      return;
    }
    if (generation !== gen || disposed) return;
    // waiting 行自身循环；这里只按周期等待，避免重复触发同一行重播。
    while (generation === gen && state.attentionCount > 0) {
      if (!(await wait(rowDurationMs("waiting"), gen))) return;
    }
    if (generation !== gen || disposed) return;
    // 先恢复更高优先级的待播状态，再回到 idle。
    if (state.failedPending) {
      startFailedFlow();
      return;
    }
    if (state.taskRunningCount > 0) {
      startTaskFlow();
      return;
    }
    firePlay("idle");
  };

  startWaitingFlow = () => {
    if (disposed || waitingFlowActive) return;
    if (state.baseMode !== "idle" || state.sleepPhase !== "awake") return;
    if (state.attentionCount <= 0) return;
    waitingFlowActive = true;
    void runWaitingSequence().finally(() => {
      waitingFlowActive = false;
      // attention 在收尾间隙再次出现时重新进入等待。
      if (!disposed && state.attentionCount > 0) startWaitingFlow();
    });
  };

  /**
   * failed 只播放一次：consumed 失败边沿后等整行播完，再回到 waiting / running / 庆祝 / idle。
   * 与 completionToken 各自记账，同一帧内同时出现完成与失败时两者都会播放。
   */
  const runFailedSequence = async (): Promise<void> => {
    const gen = bump();
    if (state.idlePhase === "walking") {
      setState({ ...state, idlePhase: "standing" });
      bridge.walkEnded(gen);
    }
    setState({
      ...state,
      taskPhase: "idle",
      taskEndRequested: false,
      failedPending: false,
    });
    try {
      await handlers.onPlay("failed");
    } catch {
      return;
    }
    if (generation !== gen || disposed) return;
    if (!(await wait(rowDurationMs("failed"), gen))) return;
    if (generation !== gen || disposed) return;
    // 优先级恢复：waiting > 新的失败边沿 > running > 完成庆祝 > idle。
    if (state.attentionCount > 0) {
      startWaitingFlow();
      return;
    }
    if (state.failedPending) {
      startFailedFlow();
      return;
    }
    if (state.taskRunningCount > 0) {
      startTaskFlow();
      return;
    }
    if (state.celebratePending) {
      setState({ ...state, celebratePending: false });
      if (!(await playAndWait("jumping", gen))) return;
      if (generation !== gen || disposed) return;
    }
    firePlay("idle");
  };

  startFailedFlow = () => {
    if (disposed || failedFlowActive) return;
    if (state.baseMode !== "idle" || state.sleepPhase !== "awake") return;
    // waiting 优先级更高：attention 未清零时保留 failedPending，等等待结束后再播。
    if (state.attentionCount > 0 || !state.failedPending) return;
    failedFlowActive = true;
    void runFailedSequence().finally(() => {
      failedFlowActive = false;
      // 播放期间又出现错误边沿时补播一次。
      if (
        !disposed &&
        state.failedPending &&
        state.attentionCount === 0 &&
        state.baseMode === "idle" &&
        state.sleepPhase === "awake"
      ) {
        startFailedFlow();
      }
    });
  };

  /**
   * 睡眠收尾的统一出口（正常结束、唤醒或通道异常）：解除睡眠态、清掉挂起唤醒，
   * 再按优先级决定接续 waiting / 失败 / 任务还是回到站立。
   */
  const settleAfterSleep = () => {
    setState({ ...state, sleepPhase: "awake", wakePending: false });
    const followUp = resolveWakeFollowUp(state);
    if (followUp === "waiting") {
      startWaitingFlow();
      return;
    }
    if (followUp === "failed") {
      startFailedFlow();
      return;
    }
    if (followUp === "task") {
      void startTaskFlow();
      return;
    }
    if (state.taskRunningCount === 0 && state.taskPhase !== "idle") {
      // 任务在睡眠期间开始并已结束：丢弃迟到的收尾状态，避免永久阻塞 walk/sleep。
      setState({ ...state, taskPhase: "idle", celebratePending: false, wakePending: false });
    }
    firePlay("idle");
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
    if (!(await playAndWait("sleeping", gen))) return;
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
      await handlers.onPlay("sleeping");
      if (generation !== gen || disposed) return;
      while (generation === gen && !state.wakePending) {
        if (!(await wait(rowDurationMs("sleeping"), gen))) return;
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
    // 醒来先播一轮 waving（挥手）再回到 idle/waiting/running，符合壁纸宠物的唤醒观感。
    if (!(await playAndWait("waving", gen))) return;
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
    firePlay("idle");
    if (state.attentionCount > 0) {
      startWaitingFlow();
      return;
    }
    if (state.failedPending) {
      startFailedFlow();
      return;
    }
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
      firePlay("idle");
      if (state.attentionCount > 0) {
        startWaitingFlow();
        return;
      }
      if (state.failedPending) {
        startFailedFlow();
        return;
      }
      startTaskFlow();
    },
    notifyTaskState(
      runningCount,
      completionToken,
      dndActiveNext = false,
      attentionCountNext = 0,
      errorTokenNext = 0,
    ) {
      if (disposed) return;
      dndActive = dndActiveNext;
      const previousErrorToken = state.taskErrorToken;
      setState(
        petMachineReducer(state, {
          type: "task-changed",
          runningCount,
          completionToken,
          attentionCount: attentionCountNext,
          errorToken: errorTokenNext,
        }),
      );
      const failedEdge = errorTokenNext > previousErrorToken;
      // 睡眠中来了 attention / 失败边沿 / 新任务：先挂起唤醒，等睡眠收尾后再切换。
      if (
        (state.attentionCount > 0 || failedEdge || state.taskRunningCount > 0) &&
        (state.sleepPhase === "start" || state.sleepPhase === "loop")
      ) {
        setState({ ...state, wakePending: true });
      }
      // 引导与睡眠期间由各自序列收尾后再按优先级接管。
      if (state.baseMode !== "idle" || state.sleepPhase !== "awake") return;
      // waiting 循环自行感知 attention 清零并收尾，这里不抢跑。
      if (waitingFlowActive) return;
      // 优先级：waiting > failed > running。
      if (state.attentionCount > 0) {
        startWaitingFlow();
        return;
      }
      if (state.failedPending) {
        startFailedFlow();
        return;
      }
      startTaskFlow();
    },
    requestWalk(direction) {
      if (disposed) return;
      // 勿扰期间不触发走动；状态机其余优先级判断保持不变。
      if (dndActive) return;
      // waiting/failed 优先级高于走动；动画播放期间也不打断。
      if (
        state.attentionCount > 0 ||
        state.failedPending ||
        waitingFlowActive ||
        failedFlowActive
      ) {
        return;
      }
      if (state.baseMode !== "idle" || state.taskPhase !== "idle" || state.sleepPhase !== "awake") {
        return;
      }
      if (state.idlePhase === "walking") return;
      const gen = bump();
      setState({ ...state, idlePhase: "walking" });
      bridge.walkStarted(gen, direction);
      firePlay(direction === "left" ? "running-left" : "running-right");
      void wait(WALK_DURATION_MS, gen).then((ok) => {
        if (!ok || disposed) return;
        setState({ ...state, idlePhase: "standing" });
        bridge.walkEnded(gen);
        firePlay("idle");
      });
    },
    updateWalkDirection(direction) {
      if (disposed || state.idlePhase !== "walking") return;
      // 只替换行走行，不动 generation 与 10s 计时，走动总时长保持一致。
      firePlay(direction === "left" ? "running-left" : "running-right");
    },
    rejectWalk() {
      if (disposed || state.idlePhase !== "walking") return;
      // 主进程已停表：bump 取消渲染层 10s 计时，避免迟到回调再次上报 walkEnded。
      bump();
      setState({ ...state, idlePhase: "standing" });
      firePlay("idle");
    },
    requestSleep() {
      if (disposed) return;
      // 勿扰期间不进入睡眠。
      if (dndActive) return;
      // 有待处理审批或失败边沿时不允许入睡。
      if (state.attentionCount > 0 || state.failedPending) return;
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
        firePlay("idle");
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
