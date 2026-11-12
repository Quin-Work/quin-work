import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  PET_ATLAS_CELL_HEIGHT,
  PET_ATLAS_CELL_WIDTH,
  atlasRowForKey,
  type DesktopPetState,
  type PetAtlasRowKey,
} from "@quin/shared";
import { PetAtlasPlayer } from "./PetAtlasPlayer.js";
import { useLookDirection } from "./useLookDirection.js";
import { usePetDrag } from "./usePetDrag.js";
import { createPetStateMachine } from "./usePetStateMachine.js";

/** 宠物在正方形透明窗口内占 62.5%（1 / 1.6）高度，四周留白。 */
const PET_VIEW_RATIO = 1 / 1.6;

/** sleeping 行（图集第 11 行）alpha 包络上沿：源像素 26 / 单元格高 208。 */
const SLEEPING_HEAD_TOP_RATIO = 26 / PET_ATLAS_CELL_HEIGHT;
/** 主进程 setShape 裁剪用的可见包络上沿：源像素 8 / 单元格高 208。 */
const VISIBLE_ENVELOPE_TOP_RATIO = 8 / PET_ATLAS_CELL_HEIGHT;
/** zzz 单枚「z」从头顶浮到可见上沿的一个周期。 */
const ZZZ_RISE_DURATION_MS = 2400;

/** 允许在 style 里写 CSS 自定义属性的类型（用于给关键帧传透明度峰值与浮升距离）。 */
type ZzzGlyphStyle = CSSProperties & {
  "--zzz-peak"?: number;
  "--zzz-rise"?: string;
};

/** 三枚 z 的相对水平位置、字号比例、透明度峰值与动画延迟。 */
const ZZZ_GLYPHS = [
  { left: "4%", scale: 0.58, peak: 0.85, delayRatio: 0 },
  { left: "34%", scale: 0.76, peak: 0.6, delayRatio: 1 / 3 },
  { left: "64%", scale: 0.96, peak: 0.4, delayRatio: 2 / 3 },
] as const;

/**
 * 睡眠提示：在「宠物头顶」与「窗口可见上沿」之间的空白带里渲染三枚上浮的 z。
 *
 * 纯 DOM + CSS，不引入图片资源；水平居中略偏右，模拟从头顶飘出的感觉。
 * 整块 `pointer-events: none`，不遮挡热区与拖拽。
 * 可见上沿由主进程 setShape 按包络裁剪，越界的部分会被直接切掉，
 * 因此容器严格落在这条窄带内（睡眠行头顶 y≈26，包络上沿 y=8，源像素）。
 */
function SleepingZzz({
  cellHeight,
  padding,
  reducedMotion,
}: {
  /** 宠物单元格在窗口内的显示高度（px）。 */
  cellHeight: number;
  /** 正方形窗口上下透明边距（px），单元格垂直居中。 */
  padding: number;
  reducedMotion: boolean;
}) {
  // +1px 内缩：避开 setShape 与渲染层的取整误差，保证最上方不被裁掉。
  const bandTop = padding + cellHeight * VISIBLE_ENVELOPE_TOP_RATIO + 1;
  const headTop = padding + cellHeight * SLEEPING_HEAD_TOP_RATIO;
  // 小窗口/小倍率下这条带可能只有几像素，兜住最小高度避免字号为负。
  const bandHeight = Math.max(6, headTop - bandTop);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        top: bandTop,
        left: "50%",
        // 宽度按单元格高度缩放，跟随用户调整的宠物大小。
        width: cellHeight * 0.34,
        height: bandHeight,
        // 负向平移让整簇略偏右，像从头顶右侧冒出来。
        transform: "translateX(-8%)",
        pointerEvents: "none",
        color: "var(--color-foreground, #3f3f46)",
      }}
    >
      {ZZZ_GLYPHS.map((glyph) => {
        const fontSize = Math.max(5, bandHeight * glyph.scale);
        const style: ZzzGlyphStyle = {
          position: "absolute",
          bottom: 0,
          left: glyph.left,
          fontSize,
          lineHeight: 1,
          fontWeight: 600,
          fontFamily: "system-ui, sans-serif",
          // 浅色墙纸下深色 z 清晰，深色墙纸下靠白色描边保底可见。
          textShadow:
            "0 0 2px rgba(255, 255, 255, 0.9), 0 0 5px rgba(255, 255, 255, 0.5)",
        };
        if (reducedMotion) {
          // 减少动态效果：静态三枚 z，仅保留大小与透明度层次。
          style.opacity = glyph.peak;
        } else {
          style.opacity = 0;
          style["--zzz-peak"] = glyph.peak;
          // 浮到可见带上沿附近淡出；距离按字号扣掉，避免顶部被裁掉。
          style["--zzz-rise"] = `-${Math.max(2, bandHeight - fontSize)}px`;
          style.animation = `quin-pet-zzz-rise ${ZZZ_RISE_DURATION_MS}ms ease-out ${Math.round(
            ZZZ_RISE_DURATION_MS * glyph.delayRatio,
          )}ms infinite`;
        }
        return (
          <span key={glyph.left} style={style}>
            z
          </span>
        );
      })}
      {reducedMotion ? null : (
        <style>{`@keyframes quin-pet-zzz-rise{0%{transform:translateY(0);opacity:0}25%{opacity:var(--zzz-peak,0.8)}70%{opacity:var(--zzz-peak,0.8)}100%{transform:translateY(var(--zzz-rise,-6px));opacity:0}}`}</style>
      )}
    </div>
  );
}

/**
 * 桌宠渲染舞台：把状态机输出的图集行键交给 <PetAtlasPlayer>，
 * 并把任务状态、reduced-motion 与空闲计时接入状态机。
 */
export function PetStage() {
  const [rowKey, setRowKey] = useState<PetAtlasRowKey>("idle");
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const machineRef = useRef<ReturnType<typeof createPetStateMachine> | null>(
    null,
  );
  // 舞台根节点引用：观察器以它的实际宽度为准重算宠物显示尺寸。
  const stageRef = useRef<HTMLDivElement | null>(null);
  // 舞台宽度：主进程 setBounds 改窗口尺寸时不会触发 React 更新，
  // 必须把宽度放进 state 才能驱动重渲染（否则只有鼠标交互偶然触发重算才刷新）。
  const [stageWidth, setStageWidth] = useState(() => window.innerWidth);

  // 图集加载失败统一走主进程的 assetError 通道；保持引用稳定，避免播放器重复预加载。
  const handleAssetError = useCallback(() => {
    window.desktopPet.assetError();
  }, []);

  // 把播放器当前图集单元上报给主进程，用于按「行+列」查热区。
  const handleFrameChange = useCallback((row: number, col: number) => {
    window.desktopPet.hitTestCell(row, col);
  }, []);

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

  // 跟随窗口尺寸：拖动设置页滑块时主进程只调 setBounds，不触发 React 状态变化，
  // 因此用 ResizeObserver 观察根节点宽度并写入 state，尺寸一变立即重算显示尺寸。
  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const sync = () => {
      // clientWidth 在极端首帧可能为 0，此时回落到窗口宽度，避免算出 0 尺寸。
      setStageWidth(element.clientWidth || window.innerWidth);
    };
    const observer = new ResizeObserver(sync);
    observer.observe(element);
    // 观察器首次回调前先同步一次，保证挂载后立刻与窗口尺寸对齐。
    sync();
    return () => observer.disconnect();
  }, []);

  // 创建状态机：先取引导状态，再订阅任务状态并启动。
  useEffect(() => {
    let active = true;
    let machine: ReturnType<typeof createPetStateMachine> | null = null;
    let offState: (() => void) | null = null;
    let offWalkDirection: (() => void) | null = null;
    let offWalkRejected: (() => void) | null = null;
    let offIdleTrigger: (() => void) | null = null;

    const play = async (key: PetAtlasRowKey) => {
      // 图集是单张静态图，切换行不再需要解码等待；保留函数签名让状态机顺序不变。
      if (!active) return;
      setRowKey(key);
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
          onSleepPhase: (generation, phase) =>
            window.desktopPet.sleepPhase(generation, phase),
          onSleepEnded: (generation) =>
            window.desktopPet.sleepEnded(generation),
        },
        {
          introCompleted: bootState.introCompleted,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches,
        },
      );
      machineRef.current = machine;
      offState = window.desktopPet.onState((state: DesktopPetState) => {
        machine?.notifyTaskState(
          state.taskRunningCount,
          state.taskCompletionToken,
          state.dndActive,
          state.attentionCount ?? 0,
          state.taskErrorToken ?? 0,
        );
      });
      // 主进程平移碰到工作区边界时反向：只切换行走行，不重置走动时长。
      offWalkDirection = window.desktopPet.onWalkDirectionChanged((payload) => {
        machine?.updateWalkDirection(payload.direction);
      });
      // 设置关闭走动：主进程拒绝/终止平移后通知渲染层，立即回到站立 idle。
      offWalkRejected = window.desktopPet.onWalkRejected(() => {
        machine?.rejectWalk();
      });
      // 系统级空闲由主进程判定后下发：渲染层只负责把请求交给状态机裁决。
      offIdleTrigger = window.desktopPet.onIdleTrigger((trigger) => {
        if (trigger.action === "walk") {
          machine?.requestWalk(trigger.direction ?? "right");
          return;
        }
        machine?.requestSleep();
      });
      machine.boot();
    };

    void start();
    return () => {
      active = false;
      offState?.();
      offWalkDirection?.();
      offWalkRejected?.();
      offIdleTrigger?.();
      machine?.dispose();
      machineRef.current = null;
    };
  }, []);

  // 本地不再维护走动/睡眠计时器：系统级空闲由主进程 16ms 轮询统一判定，
  // 避免「系统判定 + 本地计时」双重触发。这里只把宠物上的点击上报为一次活动。
  useEffect(() => {
    const reportActivity = () => window.desktopPet.reportActivity();
    window.addEventListener("pointerdown", reportActivity);
    return () => window.removeEventListener("pointerdown", reportActivity);
  }, []);

  // 拖拽与右键菜单：拖动时窗口跟随指针移动，右键由主进程弹出原生菜单窗口。
  const drag = usePetDrag({
    onInteract: () => machineRef.current?.interact(),
    onOpenMenu: () => window.desktopPet.openMenu(),
  });

  // 视线只在 idle 生效：视线行（9/10）的身体与 idle 首帧逐像素一致，
  // 若在 waiting/sleeping 期间也启用，鼠标一动宠物姿态就会从「等审批/睡眠」
  // 跳回 idle 站姿，与当前状态语义冲突。动作行同理保持各自姿态。
  const lookActive = rowKey === "idle";
  const lookCell = useLookDirection(lookActive);
  const baseSpec = atlasRowForKey(rowKey);
  // 视线行 9/10 的身体与 idle 首帧一致、只移动瞳孔；有方向时整格切到视线行。
  const lookSpec = lookCell
    ? atlasRowForKey(lookCell.row === 10 ? "look-180" : "look-000")
    : null;
  const spec = lookSpec ?? baseSpec;
  // 播放器只在静态行（视线行）使用该列；null 表示回落到正面。
  const lookCol = lookSpec ? lookCell?.col ?? null : null;
  // 窗口为正方形；单元格按 192:208 等比换算，使高度占窗口 62.5%。
  const displayWidth = Math.round(
    (stageWidth * PET_VIEW_RATIO * PET_ATLAS_CELL_WIDTH) / PET_ATLAS_CELL_HEIGHT,
  );

  return (
    <div
      ref={stageRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        // 窗口只保留宠物轮廓可命中（main 侧 setShape），所以整个舞台就代表宠物本体。
        // 用抓手光标告诉用户这里可以拖动；拖动中切成抓取态，与缩放反馈保持一致。
        cursor: drag.dragging ? "grabbing" : "grab",
        transform: drag.dragging ? "scale(0.7)" : undefined,
        transition: "transform 120ms ease-out",
      }}
      onPointerDown={drag.onPointerDown}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onLostPointerCapture={drag.onLostPointerCapture}
      onContextMenu={drag.onContextMenu}
    >
      <PetAtlasPlayer
        row={spec}
        lookCol={lookCol}
        displayWidth={displayWidth}
        reducedMotion={reducedMotion}
        onAssetError={handleAssetError}
        onFrameChange={handleFrameChange}
      />
      {/* 睡眠提示只在 sleeping 行挂载，醒来即卸载，避免残留。 */}
      {rowKey === "sleeping" ? (
        <SleepingZzz
          cellHeight={stageWidth * PET_VIEW_RATIO}
          padding={(stageWidth * (1 - PET_VIEW_RATIO)) / 2}
          reducedMotion={reducedMotion}
        />
      ) : null}
      <style>{`html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}`}</style>
    </div>
  );
}
