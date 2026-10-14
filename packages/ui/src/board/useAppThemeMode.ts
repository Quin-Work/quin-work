import { useEffect, useState } from "react";

/**
 * 应用当前的明暗（`light` / `dark`），给"颜色来自 JS 调色板"的画布用。
 *
 * 为什么不复用 `useTheme()`：那是每个组件各自的 `useState`，别处（设置页）改主题不会让这里的
 * 状态跟着变——只有 CSS 变量会跟着 `<html>` 上的 class 变。画板的颜色是用 canvas 2D 画上去的，
 * 必须知道真实值，所以直接盯 `<html>` 上的 `dark` class（`applyTheme` 唯一的落点）并用
 * MutationObserver 跟住它。
 */
export function useAppThemeMode(): "light" | "dark" {
  const [mode, setMode] = useState<"light" | "dark">(readMode);
  useEffect(() => {
    if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
    const observer = new MutationObserver(() => setMode(readMode()));
    observer.observe(document.documentElement, { attributeFilter: ["class"], attributes: true });
    return () => observer.disconnect();
  }, []);
  return mode;
}

function readMode(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
