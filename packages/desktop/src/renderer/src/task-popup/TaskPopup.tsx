/* eslint-disable max-lines -- 任务气泡的单任务/折叠/展开三形态与主题样式集中在一个组件里，拆分会让共享状态与布局更难跟踪。 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import {
  normalizeDesktopPetTheme,
  type DesktopPetActionResult,
  type DesktopPetTaskPopupState,
  type DesktopPetTheme,
  type DesktopPetThemeSkin,
  type PetTask,
} from "@quin/shared";
import { InteractionCard } from "./InteractionCard.js";

const EMPTY: DesktopPetTaskPopupState = { tasks: [] };
/** 多任务折叠态轮播间隔。 */
const ROTATE_INTERVAL_MS = 5_000;
/** 卡片标题展示上限；完整标题仍保留在主进程数据里。 */
const TITLE_PREVIEW_CHARS = 30;
/** 卡片四周各留 8px 透明槽，供阴影渲染；窗口尺寸 = 卡片尺寸 + 16。 */
const WINDOW_SHADOW_MARGIN = 8;
/** 指向宠物的小尾巴：进深 8px，底边 16px（上下各 8px），颜色与卡片背景一致。 */
const TAIL_DEPTH = 8;
const TAIL_HALF_BASE = 8;
/** 卡片背景色变量；尾巴必须与卡片同色才能无缝衔接。 */
const CARD_BACKGROUND = "var(--color-card, #262626)";

/** 任务列表身份：threadId / 状态 / 交互任一变化都视为“换了一批任务”。 */
function taskListKey(tasks: readonly PetTask[]): string {
  return tasks
    .map((task) => `${task.threadId}:${task.status}:${task.interaction?.interactionId ?? ""}`)
    .join("|");
}

/** 16×16 状态图标：运行转圈精灵、attention 数字角标、完成对勾、错误感叹号。 */
function StatusIcon({
  status,
  attentionCount,
}: Pick<PetTask, "status" | "attentionCount">) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (status === "attention") {
    // attention 角标至少显示 1，避免上游传入 0 时出现 0 枚待处理操作。
    const count = Math.max(1, attentionCount ?? 1);
    return (
      <span
        aria-label={`${count} 个待处理操作`}
        style={{
          display: "inline-flex",
          flexShrink: 0,
          minWidth: 16,
          height: 16,
          padding: "0 4px",
          boxSizing: "border-box",
          borderRadius: 8,
          background: "var(--color-destructive, #ff5c5c)",
          color: "#fff",
          fontSize: 10,
          lineHeight: "16px",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {count > 99 ? "99+" : count}
      </span>
    );
  }
  if (status === "completed") {
    return <Check size={16} strokeWidth={2.5} color="var(--color-success, #46bf72)" aria-hidden="true" style={{ flexShrink: 0 }} />;
  }
  if (status === "error") {
    return <X size={16} strokeWidth={2.5} color="var(--color-destructive, #ff5c5c)" aria-hidden="true" style={{ flexShrink: 0 }} />;
  }
  return (
    <div
      aria-hidden="true"
      style={{
        flexShrink: 0,
        width: 16,
        height: 16,
        backgroundImage: "url(./desktop-pet/icons/task-loading-sprite.webp)",
        backgroundSize: "16px 240px",
        backgroundRepeat: "no-repeat",
        animation: `pet-spin ${reducedMotion ? 2 : 1}s steps(15) infinite`,
      }}
    />
  );
}

const CARD_STYLE = `
html,body,#root{margin:0;background:transparent;overflow:hidden}
@keyframes pet-spin{from{background-position-y:0}to{background-position-y:-240px}}
.pet-popup-button{line-height:1}
.pet-popup-button:hover{background:var(--color-surface-hover, rgba(255,255,255,0.1))!important;color:var(--color-foreground, #d4d4d4)}
.pet-popup-button:active{background:var(--color-surface-hover, rgba(255,255,255,0.1))!important}
.pet-popup-button:focus-visible{outline:2px solid var(--color-border, rgba(255,255,255,0.1));outline-offset:-2px}
.pet-popup-scroll::-webkit-scrollbar{width:4px;height:4px}
.pet-popup-scroll::-webkit-scrollbar-thumb{background:var(--color-foreground-subtlest, rgba(212,212,212,0.3));border-radius:2px}
.pet-popup-scroll::-webkit-scrollbar-track{background:transparent}
`;

/**
 * 任务气泡三形态：
 * - 单任务：状态图标 + 标题 + 关闭；
 * - 多任务折叠：每 5 秒轮播，右上角展开；
 * - 多任务展开：「任务执行」标题 + 收起 / 打开主窗口 / 关闭全部 + 118px 任务列表。
 *
 * 交互卡只在折叠态显示；提交后等待主进程经 onTaskPopupActionResult 回执。
 */
export function TaskPopup() {
  const [state, setState] = useState<DesktopPetTaskPopupState>(EMPTY);
  const [petTheme, setPetTheme] = useState<DesktopPetThemeSkin>("zai-dark");
  const [expanded, setExpanded] = useState(false);
  const [rotatingIndex, setRotatingIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DesktopPetActionResult | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef("");
  const taskKeyRef = useRef("");
  const currentThreadIdRef = useRef<string | null>(null);
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentIndex = expanded
    ? 0
    : rotatingIndex % Math.max(1, state.tasks.length);
  const current = state.tasks[currentIndex];
  const currentInteractionId = current?.interaction?.interactionId ?? "";
  const currentKey = current ? `${current.threadId}:${currentInteractionId}` : "";
  const hasInteraction = Boolean(current?.interaction);

  // 记录当前展示任务的 threadId，供列表刷新时按身份保持索引。
  useEffect(() => {
    currentThreadIdRef.current = current?.threadId ?? null;
  }, [current?.threadId]);

  // 气泡窗口跟随主应用皮肤；初始值由主进程提供，之后订阅变更。
  useEffect(() => {
    let active = true;
    void window.desktopPet
      .getTheme()
      .then((theme: DesktopPetTheme) => {
        if (active) setPetTheme(normalizeDesktopPetTheme(theme));
      })
      .catch(() => {});
    const off = window.desktopPet.onThemeChanged((theme: DesktopPetTheme) =>
      setPetTheme(normalizeDesktopPetTheme(theme)),
    );
    return () => {
      active = false;
      off();
    };
  }, []);

  // 把皮肤 class 挂到 <html>，让 theme-tokens.css 里的变量在页面内生效。
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("theme-zai-light", petTheme === "zai-light");
    root.classList.toggle("theme-zai-dark", petTheme === "zai-dark");
    root.style.colorScheme = petTheme === "zai-dark" ? "dark" : "light";
  }, [petTheme]);

  // 阴影不是主题色，但暗色下需要更深，避免卡片在深底上“浮不起来”。
  const isDark = petTheme === "zai-dark";
  const cardShadow = isDark
    ? "0 2px 12px rgba(0,0,0,0.5)"
    : "0 2px 12px rgba(0,0,0,0.16)";

  useEffect(() => {
    const offState = window.desktopPet.onTaskPopupState(
      (next: DesktopPetTaskPopupState) => {
        setState(next);
        // 列表构成变化时优先保持当前展示的任务，避免用户正在填写的
        // InteractionCard 被切走并用 key 重建（丢失草稿与在途回执）。
        const key = taskListKey(next.tasks);
        if (key !== taskKeyRef.current) {
          taskKeyRef.current = key;
          const keepThreadId = currentThreadIdRef.current;
          const keepIndex = keepThreadId
            ? next.tasks.findIndex((task) => task.threadId === keepThreadId)
            : -1;
          const keepTask = keepIndex >= 0 ? next.tasks[keepIndex] : undefined;
          const attentionIndex = next.tasks.findIndex(
            (task) => task.status === "attention",
          );
          // 完成态只是短暂的过渡：期间出现新的 attention 任务时立即切走，
          // 其余情况仍保持当前展示任务，避免正在填写的交互卡被切走。
          if (keepTask?.status === "completed" && attentionIndex >= 0) {
            setRotatingIndex(attentionIndex);
          } else {
            setRotatingIndex(keepIndex >= 0 ? keepIndex : 0);
          }
        }
        // 任务不足两条时展开列表没有意义，自动收起。
        if (next.tasks.length <= 1) setExpanded(false);
        setState(next);
      },
    );
    const offResult = window.desktopPet.onTaskPopupActionResult(
      (next: DesktopPetActionResult) => {
        // 只接受当前请求的回执，避免旧请求覆盖新交互的结果。
        if (next.requestId !== requestIdRef.current) return;
        if (pendingTimerRef.current !== null) {
          clearTimeout(pendingTimerRef.current);
          pendingTimerRef.current = null;
        }
        setBusy(false);
        setResult(next);
      },
    );
    return () => {
      offState();
      offResult();
      if (pendingTimerRef.current !== null) {
        clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
    };
  }, []);

  // 多任务折叠态每 5 秒轮播；展开列表、填写/提交交互卡期间暂停，
  // 避免用户输入中途被切走。
  useEffect(() => {
    if (state.tasks.length <= 1 || expanded || busy || hasInteraction) return;
    const timer = setInterval(
      () => setRotatingIndex((index) => index + 1),
      ROTATE_INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [expanded, state.tasks.length, busy, hasInteraction]);

  // 任务出现后才存在卡片根节点；用 hasTasks 作为依赖重新挂载观察器。
  const hasTasks = state.tasks.length > 0;
  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const report = () => {
      window.desktopPet.taskPopupResize(
        element.clientWidth + WINDOW_SHADOW_MARGIN * 2,
        element.clientHeight + WINDOW_SHADOW_MARGIN * 2,
      );
    };
    const observer = new ResizeObserver(report);
    observer.observe(element);
    // 观察器首次回调前先主动上报一次，避免窗口停在默认尺寸。
    report();
    return () => observer.disconnect();
  }, [hasTasks]);

  // Esc 关闭整个气泡（等价于展开态的“关闭全部”）。
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      window.desktopPet.taskPopupDismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // 切换到另一条任务或另一张交互卡时清掉上一张卡的回执与忙碌态，
  // 并作废仍在途的 requestId，旧回执到达时直接丢弃。
  useEffect(() => {
    requestIdRef.current = "";
    if (!currentKey) return;
    if (pendingTimerRef.current !== null) {
      clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    setBusy(false);
    setResult(null);
  }, [currentKey]);

  const title = useMemo(() => {
    if (!current) return "";
    return current.title.length > TITLE_PREVIEW_CHARS
      ? `${current.title.slice(0, TITLE_PREVIEW_CHARS)}…`
      : current.title;
  }, [current]);

  if (!current) return null;

  // 尾巴由主进程按「气泡相对宠物的方位 + 宠物可见区域中心」计算：
  // left 表示尾巴在卡片左侧（气泡在宠物右侧），right 反之；
  // offset 是尾巴尖端中心距窗口顶部的距离，已经钳制在卡片上下 16px 内。
  const tail = state.tail;
  const tailStyle =
    tail && tail.side !== "none"
      ? ({
          position: "absolute",
          top: tail.offset,
          transform: "translateY(-50%)",
          width: 0,
          height: 0,
          pointerEvents: "none",
          ...(tail.side === "left"
            ? {
                left: 0,
                borderTop: `${TAIL_HALF_BASE}px solid transparent`,
                borderBottom: `${TAIL_HALF_BASE}px solid transparent`,
                borderRight: `${TAIL_DEPTH}px solid ${CARD_BACKGROUND}`,
              }
            : {
                right: 0,
                borderTop: `${TAIL_HALF_BASE}px solid transparent`,
                borderBottom: `${TAIL_HALF_BASE}px solid transparent`,
                borderLeft: `${TAIL_DEPTH}px solid ${CARD_BACKGROUND}`,
              }),
        } as const)
      : null;

  const submit = (answer: Record<string, unknown>) => {
    const interaction = current.interaction;
    if (!interaction) return;
    // 用标准 UUID（36 字符），远低于主进程 256 字符的 requestId 上限。
    const requestId = crypto.randomUUID();
    requestIdRef.current = requestId;
    setBusy(true);
    setResult(null);
    if (pendingTimerRef.current !== null) clearTimeout(pendingTimerRef.current);
    // 主窗口/主进程异常时不能永远停在“提交中”，超时给出可操作的降级提示。
    pendingTimerRef.current = setTimeout(() => {
      pendingTimerRef.current = null;
      setBusy(false);
      setResult({
        requestId,
        status: "failed",
        message: "处理超时，请打开主窗口重试",
      });
    }, 15_000);
    window.desktopPet.taskPopupAction({
      requestId,
      threadId: current.threadId,
      interactionId: interaction.interactionId,
      kind: interaction.kind,
      answer,
    });
  };

  const iconButtonStyle = {
    border: 0,
    background: "transparent",
    color: "var(--color-foreground-subtle, rgba(212,212,212,0.6))",
    width: 22,
    height: 22,
    borderRadius: 6,
    padding: 0,
    fontSize: 13,
    cursor: "pointer",
  } as const;

  return (
    <div
      style={{
        position: "relative",
        boxSizing: "border-box",
        // 透明槽由外层容器承担；卡片不再使用 margin，避免外边距折叠导致尾巴坐标偏移。
        padding: WINDOW_SHADOW_MARGIN,
      }}
    >
      <div
        ref={rootRef}
        className="pet-popup-scroll"
        style={{
          boxSizing: "border-box",
          width: 340,
          maxHeight: 720,
          overflowY: "auto",
          borderRadius: 16,
          background: CARD_BACKGROUND,
          boxShadow: cardShadow,
          padding: 10,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          color: "var(--color-foreground, #d4d4d4)",
          colorScheme: isDark ? "dark" : "light",
        }}
      >
      {expanded ? (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-foreground, #d4d4d4)" }}>任务执行</span>
            <div style={{ display: "flex", gap: 2 }}>
              <button
                type="button"
                className="pet-popup-button"
                title="收起任务列表"
                aria-label="收起任务列表"
                onClick={() => setExpanded(false)}
                style={iconButtonStyle}
              >
                ⌃
              </button>
              <button
                type="button"
                className="pet-popup-button"
                title="打开主窗口"
                aria-label="打开主窗口"
                onClick={() => window.desktopPet.taskPopupOpenMain()}
                style={iconButtonStyle}
              >
                ▣
              </button>
              <button
                type="button"
                className="pet-popup-button"
                title="关闭全部任务气泡"
                aria-label="关闭全部任务气泡"
                onClick={() => window.desktopPet.taskPopupDismiss()}
                style={iconButtonStyle}
              >
                <X size={14} strokeWidth={2} />
              </button>
            </div>
          </div>
          <div
            className="pet-popup-scroll"
            style={{ maxHeight: 118, overflowY: "auto" }}
          >
            {state.tasks.map((task) => (
              <div
                key={task.threadId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  height: 24,
                  boxSizing: "border-box",
                  borderRadius: 6,
                  marginBottom: 2,
                  padding: "0 6px",
                  background: "var(--color-surface, rgba(255,255,255,0.04))",
                }}
              >
                <StatusIcon status={task.status} attentionCount={task.attentionCount} />
                <span
                  style={{
                    flex: 1,
                    fontSize: 12,
                    color: "var(--color-foreground, #d4d4d4)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {task.title}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StatusIcon status={current.status} attentionCount={current.attentionCount} />
            <span
              style={{
                flex: 1,
                fontSize: 13,
                color: "var(--color-foreground, #d4d4d4)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </span>
            {state.tasks.length > 1 ? (
              <button
                type="button"
                className="pet-popup-button"
                title="展开任务列表"
                aria-label="展开任务列表"
                onClick={() => setExpanded(true)}
                style={iconButtonStyle}
              >
                ⌄
              </button>
            ) : null}
            <button
              type="button"
              className="pet-popup-button"
              title="关闭此任务气泡"
              aria-label="关闭此任务气泡"
              onClick={() => window.desktopPet.taskPopupDismiss(current.threadId)}
              style={iconButtonStyle}
            >
              <X size={14} strokeWidth={2} />
            </button>
          </div>
          {current.interaction ? (
            <InteractionCard
              // 交互 ID 变化时重建组件，清掉上一张卡片的草稿与反馈。
              key={`${current.threadId}:${current.interaction.interactionId}`}
              interaction={current.interaction}
              busy={busy}
              result={busy ? null : result}
              onSubmit={submit}
            />
          ) : current.status === "attention" ? (
            <div style={{ borderTop: "1px solid var(--color-border, rgba(255,255,255,0.1))", marginTop: 8, paddingTop: 8 }}>
              <div style={{ fontSize: 12, color: "var(--color-foreground-subtle, rgba(212,212,212,0.6))", marginBottom: 6 }}>
                有新操作需要你确认
              </div>
              <button
                type="button"
                onClick={() => window.desktopPet.taskPopupOpenMain()}
                style={{
                  height: 28,
                  padding: "0 12px",
                  borderRadius: 8,
                  border: 0,
                  background: "var(--color-primary, #ffffff)",
                  color: "var(--color-primary-foreground, #000000)",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                打开主窗口处理
              </button>
            </div>
          ) : null}
        </>
      )}
      <style>{CARD_STYLE}</style>
      </div>
      {tailStyle ? <div aria-hidden="true" style={tailStyle} /> : null}
    </div>
  );
}
