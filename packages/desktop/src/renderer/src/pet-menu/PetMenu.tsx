import { useEffect, useRef, useState } from "react";
import {
  normalizeDesktopPetTheme,
  type DesktopPetMenuAction,
  type DesktopPetMenuOpenedPayload,
  type DesktopPetTheme,
  type DesktopPetThemeSkin,
} from "@quin/shared";

/** 卡片四周的透明槽：窗口尺寸 = 卡片尺寸 + 24，供阴影渲染。 */
const SHADOW_MARGIN = 12;
/** 卡片固定宽度；窗口宽度 = 300 + 24。 */
const CARD_WIDTH = 300;

type MenuEntry =
  | { kind: "item"; id: DesktopPetMenuAction; label: string }
  | { kind: "separator" };

/**
 * 三组六项：窗口操作 / 勿扰与设置 / 生命周期。
 * 勿扰项文案随当前状态切换，其余固定。
 */
function buildEntries(dndActive: boolean): MenuEntry[] {
  return [
    { kind: "item", id: "open", label: "打开 Quin Work 窗口" },
    { kind: "item", id: "hide", label: "隐藏宠物直到下次重启 Quin Work" },
    { kind: "item", id: "reset-position", label: "回到默认位置" },
    { kind: "separator" },
    { kind: "item", id: "dnd", label: dndActive ? "结束勿扰" : "勿扰 1 小时" },
    { kind: "item", id: "settings", label: "设置…" },
    { kind: "separator" },
    { kind: "item", id: "disable", label: "停用宠物" },
  ];
}

const MENU_STYLE = `
html,body,#root{margin:0;background:transparent;overflow:hidden}
.pet-menu-item{background:transparent;transition:background 120ms ease}
.pet-menu-item:hover{background:var(--color-surface-hover, rgba(255,255,255,0.08))}
.pet-menu-item:active{background:var(--color-surface-hover, rgba(255,255,255,0.08))}
.pet-menu-item:focus-visible{outline:2px solid var(--color-border, rgba(255,255,255,0.1));outline-offset:-2px}
`;

/**
 * 桌宠右键菜单卡片。
 *
 * 窗口常驻可见并由主进程用 opacity 控制显隐，因此本组件永不卸载：
 * 挂载时的 ResizeObserver 只需测量一次内容高度，后续打开只刷新勿扰文案与主题。
 */
export function PetMenu() {
  const [dndActive, setDndActive] = useState(false);
  const [petTheme, setPetTheme] = useState<DesktopPetThemeSkin>("zai-dark");
  const cardRef = useRef<HTMLDivElement | null>(null);

  // 菜单跟随主应用皮肤；常驻页面每次打开都会收到 ThemeChanged。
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

  // 把皮肤 class 挂到 <html>，让 theme-tokens.css 的变量在菜单页生效。
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("theme-zai-light", petTheme === "zai-light");
    root.classList.toggle("theme-zai-dark", petTheme === "zai-dark");
    root.style.colorScheme = petTheme === "zai-dark" ? "dark" : "light";
  }, [petTheme]);

  // 每次打开刷新勿扰文案：常驻页面不会重新挂载，必须由主进程通知。
  useEffect(() => {
    const off = window.desktopPet.onMenuOpened((payload: DesktopPetMenuOpenedPayload) => {
      setDndActive(payload.dndActive === true);
    });
    return off;
  }, []);

  // Esc 关闭菜单；点击外部由主进程的 blur + 指针核对处理。
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      window.desktopPet.dismissMenu();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // 测量卡片实际尺寸并上报（含 12px 透明槽）；高度变化时主进程会重排窗口。
  useEffect(() => {
    const element = cardRef.current;
    if (!element) return;
    const report = () => {
      window.desktopPet.menuResize(
        element.offsetWidth + SHADOW_MARGIN * 2,
        element.offsetHeight + SHADOW_MARGIN * 2,
      );
    };
    const observer = new ResizeObserver(report);
    observer.observe(element);
    // 观察器首次回调前先主动上报一次，避免窗口停在初始高度。
    report();
    return () => observer.disconnect();
  }, []);

  // 阴影不是主题色，但暗色下需要更深，避免卡片在深底上“浮不起来”。
  const isDark = petTheme === "zai-dark";
  const cardShadow = isDark
    ? "0 2px 12px rgba(0,0,0,0.5)"
    : "0 2px 12px rgba(0,0,0,0.16)";
  const entries = buildEntries(dndActive);

  return (
    <div
      ref={cardRef}
      role="menu"
      aria-label="桌宠菜单"
      onContextMenu={(event) => event.preventDefault()}
      style={{
        boxSizing: "border-box",
        width: CARD_WIDTH,
        margin: SHADOW_MARGIN,
        borderRadius: 16,
        background: "var(--color-card, #262626)",
        boxShadow: cardShadow,
        padding: 12,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        color: "var(--color-foreground, #d4d4d4)",
        colorScheme: isDark ? "dark" : "light",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
    >
      {entries.map((entry, index) =>
        entry.kind === "separator" ? (
          <div
            key={`sep-${index}`}
            role="separator"
            aria-hidden="true"
            style={{ height: 1, flexShrink: 0, background: "var(--color-border, rgba(255,255,255,0.1))" }}
          />
        ) : (
          <button
            key={entry.id}
            type="button"
            role="menuitem"
            className="pet-menu-item"
            onClick={() => window.desktopPet.menuAction(entry.id)}
            style={{
              display: "block",
              boxSizing: "border-box",
              width: "100%",
              height: 36,
              flexShrink: 0,
              border: 0,
              borderRadius: 8,
              // 背景交给样式表的 .pet-menu-item / :hover 控制。
              // 这里若写内联 background，优先级高于样式表，会把 hover 高亮整条盖掉。
              textAlign: "left",
              padding: "0 10px",
              font: "inherit",
              fontSize: 14,
              color: "inherit",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {entry.label}
          </button>
        ),
      )}
      <style>{MENU_STYLE}</style>
    </div>
  );
}
