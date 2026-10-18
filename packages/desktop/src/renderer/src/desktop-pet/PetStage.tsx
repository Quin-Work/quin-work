import { useEffect, useRef, useState } from "react";
import type { DesktopPetState } from "@quin/shared";
import {
  PET_ANIMATIONS,
  imageReady,
  type PetAnimationKey,
  type PetAnimationMeta,
} from "./petAnimations.js";
import { usePetDrag } from "./usePetDrag.js";
import { createPetStateMachine } from "./usePetStateMachine.js";

/** 无交互 10 分钟后请求走动，60 分钟后请求入睡。 */
const WALK_IDLE_MS = 10 * 60_000;
const SLEEP_IDLE_MS = 60 * 60_000;

/** celebrate 素材在窗口中的视觉下移补偿（素材内 14 / 240 px）。 */
const CELEBRATE_TRANSFORM = "translateY(5.83%)";

/** 宠物图片在透明窗口内居中，占窗口 62.5%（1 / 1.6），四周留白。 */
const PET_VIEW_RATIO = 1 / 1.6;
const PET_VIEW_OFFSET = (1 - PET_VIEW_RATIO) / 2;
const PET_VIEW_STYLE = {
  position: "absolute" as const,
  left: `${PET_VIEW_OFFSET * 100}%`,
  top: `${PET_VIEW_OFFSET * 100}%`,
  width: `${PET_VIEW_RATIO * 100}%`,
  height: `${PET_VIEW_RATIO * 100}%`,
  objectFit: "contain" as const,
  pointerEvents: "none" as const,
};

/**
 * 桌宠渲染舞台：把状态机输出的动画键映射到 <img> / canvas，
 * 并把任务状态、reduced-motion 与空闲计时接入状态机。
 */
export function PetStage() {
  const [animation, setAnimation] = useState<PetAnimationKey>("idle-standing");
  const [playToken, setPlayToken] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const machineRef = useRef<ReturnType<typeof createPetStateMachine> | null>(null);
  const walkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 播放请求序号：素材解码是异步的，用它保证只有最新请求能落地。 */
  const playRequestRef = useRef(0);

  // 系统“减少动态效果”偏好变化时同步给状态机。
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      setReducedMotion(media.matches);
      machineRef.current?.setReducedMotion(media.matches);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // 创建状态机：先取引导状态，再订阅任务状态并启动。
  useEffect(() => {
    let active = true;
    let machine: ReturnType<typeof createPetStateMachine> | null = null;
    let offState: (() => void) | null = null;

    const play = async (key: PetAnimationKey) => {
      const request = ++playRequestRef.current;
      try {
        await imageReady(PET_ANIMATIONS[key].src);
      } catch {
        // 素材加载失败只上报，不阻塞状态机计时，避免窗口永久卡住。
        if (active && request === playRequestRef.current) window.desktopPet.assetError();
        return;
      }
      // 解码期间可能已发起更新的播放请求，旧请求完成后不得覆盖最新动画。
      if (!active || request !== playRequestRef.current) return;
      setAnimation(key);
      setPlayToken((token) => token + 1);
      window.desktopPet.hitTestFrame(key, 0);
      // WebP 切帧后透明区域可能残留上一帧的低 alpha 像素，主动请求重绘清除残影。
      window.desktopPet.requestRedraw();
    };

    const start = async () => {
      let bootState: { introCompleted: boolean };
      try {
        bootState = await window.desktopPet.getBootState();
      } catch {
        // 主进程引导通道在后续任务注册；缺失时按“未完成”处理，保证动画仍可播放。
        bootState = { introCompleted: false };
      }
      if (!active) return;
      machine = createPetStateMachine(
        {
          onPlay: play,
          onIntroComplete: (generation, skipped) =>
            window.desktopPet.completeIntro(generation, skipped),
          onSleepPhase: (generation, phase) => window.desktopPet.sleepPhase(generation, phase),
          onSleepEnded: (generation) => window.desktopPet.sleepEnded(generation),
        },
        {
          introCompleted: bootState.introCompleted,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        },
      );
      machineRef.current = machine;
      offState = window.desktopPet.onState((state: DesktopPetState) => {
        machine?.notifyTaskState(state.taskRunningCount, state.taskCompletionToken);
      });
      machine.boot();
    };

    void start();
    return () => {
      active = false;
      offState?.();
      machine?.dispose();
      machineRef.current = null;
    };
  }, []);

  // 空闲计时只负责发出请求，具体能否走动/入睡由状态机按优先级裁决。
  useEffect(() => {
    const resetIdle = () => {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      walkTimerRef.current = setTimeout(() => machineRef.current?.requestWalk(), WALK_IDLE_MS);
      sleepTimerRef.current = setTimeout(() => machineRef.current?.requestSleep(), SLEEP_IDLE_MS);
    };
    resetIdle();
    window.addEventListener("pointerdown", resetIdle);
    return () => {
      window.removeEventListener("pointerdown", resetIdle);
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, []);

  // 按素材真实时长把当前帧号上报给主进程，供 celebrate 等逐帧身体热区使用。
  useEffect(() => {
    if (reducedMotion) {
      window.desktopPet.hitTestFrame(animation, 0);
      return;
    }
    const meta = PET_ANIMATIONS[animation];
    const frameDurationMs = meta.durationMs / meta.frames;
    const startedAt = performance.now();
    let frameIndex = 0;
    let frameHandle = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startedAt;
      let nextFrame = Math.floor(elapsed / frameDurationMs);
      nextFrame = meta.loop
        ? nextFrame % meta.frames
        : Math.min(nextFrame, meta.frames - 1);
      if (nextFrame !== frameIndex) {
        frameIndex = nextFrame;
        window.desktopPet.hitTestFrame(animation, frameIndex);
      }
      if (meta.loop || elapsed < meta.durationMs) {
        frameHandle = requestAnimationFrame(tick);
      }
    };
    frameHandle = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameHandle);
    };
  }, [animation, playToken, reducedMotion]);

  // 拖拽与右键菜单：拖动时窗口跟随指针移动，右键由主进程弹出原生菜单窗口。
  const drag = usePetDrag({
    onInteract: () => machineRef.current?.interact(),
    onOpenMenu: () => window.desktopPet.openMenu(),
  });

  const meta = PET_ANIMATIONS[animation];
  const transform = animation === "celebrate" ? CELEBRATE_TRANSFORM : undefined;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "transparent",
        transform: drag.dragging ? "scale(0.7)" : undefined,
        transformOrigin: "center 55%",
        transition: "transform 120ms ease-out",
      }}
      onPointerDown={drag.onPointerDown}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onLostPointerCapture={drag.onLostPointerCapture}
      onContextMenu={drag.onContextMenu}
    >
      <PetCanvas
        key={`${animation}-${playToken}`}
        meta={meta}
        reducedMotion={reducedMotion}
        transform={transform}
      />
      <style>{`html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}`}</style>
    </div>
  );
}

interface DecodedFrame {
  image: CanvasImageSource & { close(): void };
}

interface ImageDecoderLike {
  tracks: {
    ready: Promise<void>;
    selectedTrack: { frameCount: number } | null;
  };
  decode(options: { frameIndex: number }): Promise<DecodedFrame>;
  close(): void;
}

type ImageDecoderConstructor = new (init: { data: ArrayBuffer; type: string }) => ImageDecoderLike;

/**
 * 用 canvas 逐帧播放 WebP 动画。
 *
 * 透明窗口里直接播放 <img> 动图时，WebP 帧切换可能让上一帧的低 alpha 像素
 * 残留在 DWM 合成层，形成宠物旁边的小暗块。canvas 每帧显式 clearRect 后
 * 再 drawImage，透明区域由我们自己清空；同时逐帧上报热区，命中更精确。
 */
function PetCanvas({
  meta,
  reducedMotion,
  transform,
}: {
  meta: PetAnimationMeta;
  reducedMotion: boolean;
  transform?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;
    const Decoder = (
      window as unknown as { ImageDecoder?: ImageDecoderConstructor }
    ).ImageDecoder;
    if (!Decoder) {
      // 旧运行时没有 WebCodecs 时回退到静态首帧，避免整只宠物消失。
      setFallbackSrc(meta.src);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let decoder: ImageDecoderLike | null = null;

    const run = async () => {
      try {
        const response = await fetch(meta.src);
        if (!response.ok) throw new Error(`pet asset fetch failed: ${meta.src}`);
        const data = await response.arrayBuffer();
        decoder = new Decoder({ data, type: "image/webp" });
        await decoder.tracks.ready;
        const frameCount = Math.max(1, decoder.tracks.selectedTrack?.frameCount ?? 1);
        let frame = 0;

        const draw = async () => {
          if (cancelled || !decoder) return;
          try {
            const decoded = await decoder.decode({ frameIndex: frame });
            if (cancelled) {
              decoded.image.close();
              return;
            }
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.drawImage(decoded.image, 0, 0, canvas.width, canvas.height);
            decoded.image.close();
            window.desktopPet.hitTestFrame(meta.key, frame);
            window.desktopPet.requestRedraw();
          } catch {
            return;
          }
          if (reducedMotion) return;
          frame += 1;
          if (!meta.loop && frame >= frameCount) return;
          frame %= frameCount;
          timer = setTimeout(() => {
            void draw();
          }, 1000 / 24);
        };

        void draw();
      } catch {
        if (!cancelled) window.desktopPet.assetError();
      }
    };

    void run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      decoder?.close();
    };
  }, [meta, reducedMotion]);

  if (fallbackSrc) {
    return (
      <img
        src={fallbackSrc}
        alt=""
        draggable={false}
        onError={() => window.desktopPet.assetError()}
        style={{ ...PET_VIEW_STYLE, transform }}
      />
    );
  }

  return (
    <canvas
      ref={ref}
      width={240}
      height={240}
      style={{
        ...PET_VIEW_STYLE,
        transform,
      }}
    />
  );
}
