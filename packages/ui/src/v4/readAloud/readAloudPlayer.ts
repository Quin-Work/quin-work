// 朗读播放器（PRD-Quin-Work.md FR-14.8）：把一条回复分段合成、顺序播出来。
//
// 为什么是**模块级、按会话持有**的播放器而不是每行各一个 hook：
//   · 语音是串行资源——两条消息同时播只会叠在一起，没人听得清；
//   · 消息行是按会话渲染的，播放状态天然属于会话（切会话就该停）；
//   · 状态用订阅发布（`useSyncExternalStore`）暴露给**按钮**组件，而不是塞进行渲染上下文
//     ——否则每换一段都会让整条时间线重渲染一次。
//
// 可测性：`speak` 与 `<audio>` 的构造都由调用方注入，所以"分段顺序、停止后忽略迟到结果、
// 失败分类"这些不依赖浏览器就能钉住（见 `packages/ui/test/readAloudPlayer.test.ts`）。

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { CommandAck } from "@quin/shared/quin-protocol-v4";
import { splitTextForSpeech } from "@quin/shared/quin-protocol-v4";
import { fromBase64 } from "@quin/collab/protocol";
import { logger } from "@/logger.js";

export interface ReadAloudSpeakPayload {
  text: string;
  providerId?: string;
  voice?: string;
  speed?: number;
}

export type ReadAloudSpeak = (payload: ReadAloudSpeakPayload) => Promise<CommandAck>;

/** 播放器需要的最小音频接口——足够窄，测试里给个假实现就行。 */
export interface ReadAloudAudioElement {
  src: string;
  // 事件回调的参数类型放宽到 never（我们从不读它），这样 HTMLAudioElement 本身就满足
  // 这个窄接口，不必包一层适配器；测试里的假实现写 () => {} 也能赋值。
  onended: ((event: never) => void) | null;
  onerror: ((event: never) => void) | null;
  play: () => Promise<void> | void;
  pause: () => void;
}

export interface ReadAloudState {
  status: "idle" | "loading" | "playing";
  /** 正在朗读的那条消息（行 id）。 */
  rowId: string | null;
  /** 当前第几段（1 起）；没有在播时为 0。 */
  chunkIndex: number;
  chunkCount: number;
  /** 失败原因：一句话的键（i18n）或服务端原话。 */
  error: { message?: string; reasonCode?: string } | null;
}

const IDLE_STATE: ReadAloudState = {
  chunkCount: 0,
  chunkIndex: 0,
  error: null,
  rowId: null,
  status: "idle",
};

export interface ReadAloudPlayerOptions {
  speak: ReadAloudSpeak;
  /** 注入点：默认 new Audio()；测试给假实现。 */
  createAudio?: () => ReadAloudAudioElement;
  /** 生成可播放的 URL（默认 Blob URL）；返回 revoke 用来释放。 */
  createSource?: (audio: {
    bytes: Uint8Array;
    mimeType: string;
  }) => { url: string; revoke: () => void };
  /** 把 base64 解成字节（默认实现见 {@link base64ToBytes}）。 */
  decodeAudio?: (base64: string) => Uint8Array;
}

export interface ReadAloudPlayer {
  start(rowId: string, text: string): void;
  stop(): void;
  dispose(): void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): ReadAloudState;
}

/**
 * base64 → 字节。实现只有一个（协同包里的浏览器安全版本）——两处各写一份迟早出现
 * "一边能解、一边解出来是坏的"。保留本名是为了让调用点读起来仍是"音频字节解码"。
 */
export const base64ToBytes = fromBase64;

function defaultCreateAudio(): ReadAloudAudioElement {
  return new Audio();
}

function defaultCreateSource(audio: { bytes: Uint8Array; mimeType: string }) {
  // 复制进一个大小精确的 Uint8Array：byteOffset 可能不为 0（Blob 会把整个 buffer 吃进去）。
  const copy = new Uint8Array(audio.bytes.byteLength);
  copy.set(audio.bytes);
  const url = URL.createObjectURL(new Blob([copy.buffer], { type: audio.mimeType }));
  return { revoke: () => URL.revokeObjectURL(url), url };
}

export function createReadAloudPlayer(options: ReadAloudPlayerOptions): ReadAloudPlayer {
  const createAudio = options.createAudio ?? defaultCreateAudio;
  const createSource = options.createSource ?? defaultCreateSource;
  const decodeAudio = options.decodeAudio ?? base64ToBytes;
  let state: ReadAloudState = IDLE_STATE;
  const listeners = new Set<() => void>();
  // 每次 start/stop 递增；迟到的合成结果靠比对代号丢弃（请求本身没法撤回）。
  let generation = 0;
  let audio: ReadAloudAudioElement | null = null;
  let revokeCurrent: (() => void) | null = null;
  let disposed = false;

  const emit = () => {
    for (const listener of listeners) listener();
  };
  const setState = (next: ReadAloudState) => {
    state = next;
    emit();
  };

  const releaseAudio = () => {
    audio?.pause();
    audio = null;
    revokeCurrent?.();
    revokeCurrent = null;
  };

  const stopInternal = () => {
    generation += 1;
    releaseAudio();
    if (state.status !== "idle") setState(IDLE_STATE);
  };

  const start = (rowId: string, text: string) => {
    if (disposed) return;
    const chunks = splitTextForSpeech(text);
    generation += 1;
    const run = generation;
    releaseAudio();
    if (chunks.length === 0) {
      setState(IDLE_STATE);
      return;
    }
    setState({ chunkCount: chunks.length, chunkIndex: 0, error: null, rowId, status: "loading" });

    // 每一段只请求一次：播放前发起，播放中预取下一段。缓存随这一次 run 一起作废。
    const requests = new Map<number, Promise<CommandAck>>();
    const requestChunk = (index: number): Promise<CommandAck> => {
      const cached = requests.get(index);
      if (cached) return cached;
      const chunk = chunks[index];
      const promise =
        chunk === undefined
          ? Promise.reject(new Error("read-aloud chunk out of range"))
          : options.speak({ text: chunk });
      requests.set(index, promise);
      // 预取失败不该产生未处理的 rejection——真正轮到它时会再取回同一个 promise。
      promise.catch(() => {});
      return promise;
    };
    /**
     * 预取下一段：段与段之间不再等一次网络往返，否则长回复每段前都会停顿一次。
     * 代价是**最多多一次合成请求**（用户中途停止时那一段已经付过费）——停顿是每次都会遇到的，
     * 浪费只发生在听到一半就停，这个取舍值得。没有下一段就不发（别白花一次合成）。
     */
    const prefetch = (index: number) => {
      if (index >= chunks.length) return;
      requestChunk(index);
    };

    const playChunk = async (index: number): Promise<void> => {
      if (run !== generation) return;
      const chunk = chunks[index];
      if (chunk === undefined) {
        setState(IDLE_STATE);
        return;
      }
      setState({ ...state, chunkIndex: index + 1, error: null, rowId, status: "loading" });
      let ack: CommandAck;
      try {
        ack = await requestChunk(index);
      } catch (error) {
        logger.warn("[read-aloud] 朗读请求失败", error);
        if (run === generation) {
          setState({ ...IDLE_STATE, error: { reasonCode: "transport_failed" }, rowId });
        }
        return;
      }
      if (run !== generation) return;
      const result = ack.result;
      if (result?.type !== "speakText") {
        setState({
          ...IDLE_STATE,
          error: {
            ...(ack.message ? { message: ack.message } : {}),
            ...(ack.reasonCode ? { reasonCode: ack.reasonCode } : {}),
          },
          rowId,
        });
        return;
      }
      const element = createAudio();
      audio = element;
      const source = createSource({
        bytes: decodeAudio(result.audioBase64),
        mimeType: result.mimeType,
      });
      revokeCurrent = source.revoke;
      element.src = source.url;
      element.onerror = () => {
        if (run !== generation) return;
        releaseAudio();
        setState({ ...IDLE_STATE, error: { reasonCode: "playback_failed" }, rowId });
      };
      element.onended = () => {
        if (run !== generation) return;
        revokeCurrent?.();
        revokeCurrent = null;
        audio = null;
        void playChunk(index + 1);
      };
      setState({ ...state, chunkIndex: index + 1, error: null, rowId, status: "playing" });
      // 已经开始播这一段，下一段现在就可以合成——用户听到句末之前它多半就绪了。
      prefetch(index + 1);
      try {
        await element.play();
      } catch (error) {
        // 自动播放策略或设备问题：报错而不是静默留着"正在播放"的状态。
        if (run !== generation) return;
        logger.warn("[read-aloud] 播放失败", error);
        releaseAudio();
        setState({ ...IDLE_STATE, error: { reasonCode: "playback_failed" }, rowId });
      }
    };

    void playChunk(0);
  };

  return {
    dispose: () => {
      disposed = true;
      stopInternal();
      listeners.clear();
    },
    getSnapshot: () => state,
    start,
    stop: stopInternal,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const playersBySession = new Map<string, ReadAloudPlayer>();

/**
 * 取（或建）某个会话的播放器。
 *
 * 不做引用计数：语音是串行资源，**一个会话只该有一个播放器**（同一会话开两个窗同时播
 * 只会叠在一起）。所以缓存按 sessionId 持有，会话面板卸载时显式 `disposeReadAloudPlayer`。
 */
export function acquireReadAloudPlayer(
  sessionId: string,
  options: ReadAloudPlayerOptions,
): ReadAloudPlayer {
  const existing = playersBySession.get(sessionId);
  if (existing) return existing;
  const player = createReadAloudPlayer(options);
  playersBySession.set(sessionId, player);
  return player;
}

/** 幂等：销毁并移出缓存（会话关闭/面板卸载时调用）。 */
export function disposeReadAloudPlayer(sessionId: string): void {
  const player = playersBySession.get(sessionId);
  if (!player) return;
  player.dispose();
  playersBySession.delete(sessionId);
}

/** 组件侧入口：订阅当前会话的播放器状态。 */
export function useReadAloudPlayer(
  sessionId: string | null,
  speak: ReadAloudSpeak | null,
): { state: ReadAloudState; start: (rowId: string, text: string) => void; stop: () => void } {
  // 播放器只在会话或命令通路的**有无**变化时重建：`speak` 换一份实现（重连、draft 提升）
  // 不该把正在播的语音打断，所以实现经 ref 转发、不进程依赖。
  const speakRef = useRef<ReadAloudSpeak | null>(speak);
  speakRef.current = speak;
  const hasSpeak = speak !== null;
  const player = useMemo(() => {
    if (!sessionId || !hasSpeak) return null;
    return acquireReadAloudPlayer(sessionId, {
      speak: (payload) => {
        const current = speakRef.current;
        if (!current) return Promise.reject(new Error("read-aloud speak unavailable"));
        return current(payload);
      },
    });
  }, [hasSpeak, sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    return () => disposeReadAloudPlayer(sessionId);
  }, [sessionId]);

  const subscribe = useCallback(
    (listener: () => void) => (player ? player.subscribe(listener) : () => {}),
    [player],
  );
  const getSnapshot = useCallback(() => player?.getSnapshot() ?? IDLE_STATE, [player]);
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const start = useCallback(
    (rowId: string, text: string) => {
      player?.start(rowId, text);
    },
    [player],
  );
  const stop = useCallback(() => {
    player?.stop();
  }, [player]);

  return { start, state, stop };
}
