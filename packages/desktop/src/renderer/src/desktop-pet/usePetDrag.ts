import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

/** 超过该位移才视为拖拽，避免单击/右键时误触发窗口移动。 */
const DRAG_THRESHOLD_PX = 6;

export interface PetDragOptions {
  /** 用户与宠物发生交互（按下左键）时回调，用于状态机唤醒/打断走动。 */
  onInteract: () => void;
  /** 右键菜单请求；实际菜单由主进程创建。 */
  onOpenMenu: () => void;
}

export interface PetDragHandlers {
  dragging: boolean;
  onPointerDown(event: PointerEvent<HTMLElement>): void;
  onPointerMove(event: PointerEvent<HTMLElement>): void;
  onPointerUp(event: PointerEvent<HTMLElement>): void;
  onPointerCancel(event: PointerEvent<HTMLElement>): void;
  onLostPointerCapture(event: PointerEvent<HTMLElement>): void;
  onContextMenu(event: MouseEvent<HTMLElement>): void;
}

/**
 * 桌宠拖拽与右键交互。
 *
 * 坐标使用事件里的屏幕坐标（screenX/screenY），主进程据此按拖拽起始偏移
 * 移动窗口。移动通过 requestAnimationFrame 节流，每个渲染帧最多发送一次，
 * 避免 pointermove 高频触发 IPC。
 */
export function usePetDrag(options: PetDragOptions): PetDragHandlers {
  const [dragging, setDragging] = useState(false);
  const state = useRef({
    pointerId: -1,
    startX: 0,
    startY: 0,
    dragging: false,
    raf: 0,
    latest: { x: 0, y: 0 },
  });

  const flush = () => {
    const current = state.current;
    current.raf = 0;
    if (current.dragging) {
      window.desktopPet.drag("move", current.latest);
    }
  };

  /** 结束一次指针交互：取消待发送帧，必要时补发 end，并复位本地状态。 */
  const finishDrag = (event: PointerEvent<HTMLElement>) => {
    const current = state.current;
    if (current.pointerId !== event.pointerId) return;
    if (current.raf) cancelAnimationFrame(current.raf);
    current.raf = 0;
    if (current.dragging) {
      window.desktopPet.drag("end", { x: event.screenX, y: event.screenY });
    }
    current.pointerId = -1;
    current.dragging = false;
    setDragging(false);
  };

  return {
    dragging,
    onPointerDown(event) {
      if (event.button !== 0) return;
      // 左键点宠物视为「点到菜单外部」：菜单的失焦关闭会放行指针在宠物上的情况，
      // 所以这里必须显式收起，否则点宠物只会触发互动、菜单赖着不走。
      window.desktopPet.dismissMenu();
      // 指针捕获保证拖出窗口后仍能收到 move/up，不会卡在拖拽态。
      event.currentTarget.setPointerCapture(event.pointerId);
      const current = state.current;
      current.pointerId = event.pointerId;
      current.startX = event.screenX;
      current.startY = event.screenY;
      current.latest = { x: event.screenX, y: event.screenY };
      current.dragging = false;
      options.onInteract();
    },
    onPointerMove(event) {
      const current = state.current;
      if (current.pointerId !== event.pointerId) return;
      const dx = event.screenX - current.startX;
      const dy = event.screenY - current.startY;
      if (!current.dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        current.dragging = true;
        setDragging(true);
        window.desktopPet.drag("start", { x: event.screenX, y: event.screenY });
      }
      if (!current.dragging) return;
      current.latest = { x: event.screenX, y: event.screenY };
      if (!current.raf) current.raf = requestAnimationFrame(flush);
    },
    onPointerUp(event) {
      finishDrag(event);
    },
    onPointerCancel(event) {
      finishDrag(event);
    },
    onLostPointerCapture(event) {
      // 捕获被系统意外释放时同样收尾，避免持续拖拽状态残留。
      finishDrag(event);
    },
    onContextMenu(event) {
      // 右键同样视为用户交互，用于状态机唤醒。
      options.onInteract();
      // 右键不进入浏览器默认菜单，改由主进程弹出常驻自绘菜单。
      event.preventDefault();
      options.onOpenMenu();
    },
  };
}
