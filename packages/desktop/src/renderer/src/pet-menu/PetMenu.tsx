import { useEffect, useState, type CSSProperties } from "react";

/** 菜单项动作；与 preload 的 menuAction 参数保持一致。 */
type PetMenuAction = "open" | "hide" | "disable";

const items = [
  { id: "open", label: "打开 Quin Work 窗口" },
  { id: "hide", label: "隐藏宠物直到下次重启 Quin Work" },
  { id: "disable", label: "停用宠物" },
] as const satisfies ReadonlyArray<{ id: PetMenuAction; label: string }>;

/**
 * 桌宠右键菜单。
 *
 * 卡片宽 300、圆角 16、内边距 12，三个 36px 菜单项加 1px 分隔线，
 * 卡片总高 145；加上窗口四周 12px 透明边距正好是 169 的设计高度。
 */
export function PetMenu() {
  const [petTheme, setPetTheme] = useState<"light" | "dark">("dark");

  // 菜单窗口跟随主应用主题。
  useEffect(() => {
    let active = true;
    void window.desktopPet
      .getTheme()
      .then((theme: "light" | "dark") => {
        if (active) setPetTheme(theme);
      })
      .catch(() => {});
    const off = window.desktopPet.onThemeChanged((theme: "light" | "dark") =>
      setPetTheme(theme),
    );
    return () => {
      active = false;
      off();
    };
  }, []);

  const themeVars =
    petTheme === "dark"
      ? ({
          "--pet-card": "#1f2023",
          "--pet-text": "#e8eaed",
          "--pet-border": "#3c4043",
          "--pet-hover": "#303134",
          "--pet-shadow": "0 2px 12px rgba(0,0,0,0.5)",
        } as CSSProperties)
      : ({
          "--pet-card": "#fff",
          "--pet-text": "#202124",
          "--pet-border": "#f0f0f0",
          "--pet-hover": "#f5f5f5",
          "--pet-shadow": "0 2px 12px rgba(0,0,0,0.16)",
        } as CSSProperties);

  // Esc 与点击空白处（主进程 blur 处理）都应关闭菜单。
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        window.desktopPet.menuAction("dismiss");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      role="menu"
      aria-label="桌宠菜单"
      style={{
        boxSizing: "border-box",
        width: 300,
        height: 145,
        margin: 12,
        borderRadius: 16,
        background: "var(--pet-card)",
        boxShadow: "var(--pet-shadow)",
        padding: 12,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        userSelect: "none",
        WebkitUserSelect: "none",
        colorScheme: petTheme,
        ...themeVars,
      }}
    >
      {items.map((item, index) => (
        <div key={item.id}>
          {index === 1 ? (
            <div aria-hidden="true" style={{ height: 1, background: "var(--pet-border)", margin: "6px 0" }} />
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="pet-menu-item"
            onClick={() => window.desktopPet.menuAction(item.id)}
            style={{
              display: "block",
              boxSizing: "border-box",
              width: "100%",
              height: 36,
              border: 0,
              borderRadius: 8,
              textAlign: "left",
              padding: "0 10px",
              fontSize: 14,
              color: "var(--pet-text)",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {item.label}
          </button>
        </div>
      ))}
      <style>{`html,body,#root{margin:0;background:transparent;overflow:hidden}.pet-menu-item{background:transparent}.pet-menu-item:hover{background:var(--pet-hover)}.pet-menu-item:active{background:var(--pet-hover)}.pet-menu-item:focus-visible{outline:2px solid var(--pet-border);outline-offset:-2px}`}</style>
    </div>
  );
}
